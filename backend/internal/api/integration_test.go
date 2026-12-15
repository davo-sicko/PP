package api

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"github.com/gorilla/websocket"
	"github.com/jackc/pgx/v5/pgxpool"
	"io"
	"mime/multipart"
	"multiapp/backend/internal/auth"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

// Set TEST_DATABASE_URL to an expendable database. Every run uses its own schema.
func TestIntegration(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	defer pool.Close()
	schema := fmt.Sprintf("test_%d", time.Now().UnixNano())
	if _, err = pool.Exec(ctx, "CREATE SCHEMA "+schema); err != nil {
		t.Fatal(err)
	}
	defer pool.Exec(ctx, "DROP SCHEMA "+schema+" CASCADE")
	config, err := pgxpool.ParseConfig(url)
	if err != nil {
		t.Fatal(err)
	}
	config.ConnConfig.RuntimeParams["search_path"] = schema + ",public"
	db, err := pgxpool.NewWithConfig(ctx, config)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	sql, err := os.ReadFile("../../migrations/001_init.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(ctx, string(sql)); err != nil {
		t.Fatal(err)
	}
	sql, err = os.ReadFile("../../migrations/002_indexes.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(ctx, string(sql)); err != nil {
		t.Fatal(err)
	}
	sql, err = os.ReadFile("../../migrations/003_track_owners.sql")
	if err != nil {
		t.Fatal(err)
	}
	if _, err = db.Exec(ctx, string(sql)); err != nil {
		t.Fatal(err)
	}
	h := &auth.Handler{Pool: db, Secret: []byte(strings.Repeat("s", 32)), AccessTTL: time.Minute, RefreshTTL: time.Hour, Origin: "http://localhost:5173"}
	m := http.NewServeMux()
	h.Routes(m)
	a := &API{DB: db, Auth: h, UploadDir: t.TempDir(), Origin: h.Origin}
	a.Routes(m)
	server := httptest.NewServer(m)
	defer server.Close()
	call := func(method, path, token string, data any, status int) (map[string]any, []*http.Cookie) {
		t.Helper()
		var input io.Reader
		if data != nil {
			b, _ := json.Marshal(data)
			input = bytes.NewReader(b)
		}
		req, _ := http.NewRequest(method, server.URL+path, input)
		if token != "" {
			req.Header.Set("Authorization", "Bearer "+token)
		}
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		b, _ := io.ReadAll(res.Body)
		if res.StatusCode != status {
			t.Fatalf("%s %s: got %d want %d: %s", method, path, res.StatusCode, status, b)
		}
		out := map[string]any{}
		_ = json.Unmarshal(b, &out)
		return out, res.Cookies()
	}
	reg := func(name, phone string) (string, int64, []*http.Cookie) {
		data := map[string]any{"phone": phone, "email": name + "@example.com", "username": name, "displayName": name, "birthDate": "2000-01-01", "password": "password123", "passwordConfirm": "password123"}
		v, c := call("POST", "/api/auth/register", "", data, 201)
		return v["accessToken"].(string), int64(v["user"].(map[string]any)["id"].(float64)), c
	}
	token, id, cookies := reg("alice", "+79991112233")
	other, otherID, _ := reg("bob", "+79991112244")
	call("GET", "/api/users/me", token, nil, 200)
	// Upload a small PNG and verify static byte-range access (used by media players).
	var upload bytes.Buffer
	form := multipart.NewWriter(&upload)
	part, err := form.CreateFormFile("file", "test.png")
	if err != nil {
		t.Fatal(err)
	}
	part.Write([]byte{137, 80, 78, 71, 13, 10, 26, 10})
	form.Close()
	uploadReq, _ := http.NewRequest("POST", server.URL+"/api/uploads", &upload)
	uploadReq.Header.Set("Content-Type", form.FormDataContentType())
	uploadReq.Header.Set("Authorization", "Bearer "+token)
	uploadResponse, err := http.DefaultClient.Do(uploadReq)
	if err != nil {
		t.Fatal(err)
	}
	var uploaded map[string]string
	json.NewDecoder(uploadResponse.Body).Decode(&uploaded)
	uploadResponse.Body.Close()
	if uploadResponse.StatusCode != 201 {
		t.Fatalf("upload %d", uploadResponse.StatusCode)
	}
	fileReq, _ := http.NewRequest("GET", server.URL+uploaded["url"], nil)
	fileReq.Header.Set("Range", "bytes=0-3")
	fileRes, err := http.DefaultClient.Do(fileReq)
	if err != nil {
		t.Fatal(err)
	}
	fileRes.Body.Close()
	if fileRes.StatusCode != 206 {
		t.Fatal("range requests failed")
	}
	call("PATCH", "/api/users/me", token, map[string]string{"avatar": uploaded["url"]}, 200)
	call("GET", "/api/users/me", "invalid", nil, 401)
	call("POST", "/api/auth/login", "", map[string]string{"login": "alice", "password": "password123"}, 200)
	call("POST", "/api/auth/login", "", map[string]string{"login": "alice", "password": "wrong"}, 401)
	req, _ := http.NewRequest("POST", server.URL+"/api/auth/refresh", nil)
	req.AddCookie(cookies[0])
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	if res.StatusCode != 200 {
		b, _ := io.ReadAll(res.Body)
		t.Fatalf("refresh: %d %s", res.StatusCode, b)
	}
	rotated := res.Cookies()
	res.Body.Close()
	res, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != 401 {
		t.Fatal("old refresh token reused")
	}
	req, _ = http.NewRequest("POST", server.URL+"/api/auth/logout", nil)
	req.AddCookie(rotated[0])
	res, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != 204 {
		t.Fatal("logout failed")
	}
	req, _ = http.NewRequest("POST", server.URL+"/api/auth/refresh", nil)
	req.AddCookie(rotated[0])
	res, err = http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != 401 {
		t.Fatal("logout did not revoke session")
	}
	call("PATCH", "/api/users/me", token, map[string]string{"displayName": "Alice", "bio": "hello", "avatar": ""}, 200)
	call("POST", fmt.Sprintf("/api/users/%d/follow", otherID), token, nil, 204)
	call("GET", fmt.Sprintf("/api/users/%d/followers", otherID), token, nil, 200)
	post, _ := call("POST", "/api/posts", token, map[string]string{"content": "hello world"}, 201)
	postID := int64(post["id"].(float64))
	call("DELETE", fmt.Sprintf("/api/posts/%d", postID), other, nil, 404)
	call("POST", fmt.Sprintf("/api/posts/%d/like", postID), other, nil, 204)
	call("POST", fmt.Sprintf("/api/posts/%d/like", postID), other, nil, 204)
	call("POST", fmt.Sprintf("/api/posts/%d/like", postID), token, nil, 204)
	call("POST", fmt.Sprintf("/api/posts/%d/comments", postID), other, map[string]string{"content": "hello"}, 201)
	call("GET", "/api/posts", token, nil, 200)
	call("GET", "/api/notifications", token, nil, 200)
	video, _ := call("POST", "/api/videos", token, map[string]string{"title": "Test", "description": "demo", "videoUrl": "/uploads/demo.mp4", "thumbnailUrl": ""}, 201)
	vid := int64(video["id"].(float64))
	call("GET", fmt.Sprintf("/api/videos/%d", vid), token, nil, 200)
	call("POST", fmt.Sprintf("/api/videos/%d/view", vid), token, nil, 204)
	image, _ := call("POST", "/api/images", token, map[string]string{"title": "Image", "imageUrl": "/uploads/demo.png"}, 201)
	board, _ := call("POST", "/api/boards", token, map[string]string{"name": "My board"}, 201)
	bid := int64(board["id"].(float64))
	iid := int64(image["id"].(float64))
	call("PUT", fmt.Sprintf("/api/boards/%d/items/%d", bid, iid), other, nil, 404)
	call("PUT", fmt.Sprintf("/api/boards/%d/items/%d", bid, iid), token, nil, 204)
	call("GET", fmt.Sprintf("/api/boards/%d/items", bid), token, nil, 200)
	var trackID int64
	if err = db.QueryRow(ctx, `INSERT INTO tracks(owner_id,title,artist,audio_url) VALUES($1,'Demo','Artist','/uploads/demo.mp3') RETURNING id`, id).Scan(&trackID); err != nil {
		t.Fatal(err)
	}
	playlist, _ := call("POST", "/api/playlists", token, map[string]string{"name": "Music"}, 201)
	pid := int64(playlist["id"].(float64))
	call("PUT", fmt.Sprintf("/api/playlists/%d/items/%d", pid, trackID), token, nil, 204)
	bobPlaylist, _ := call("POST", "/api/playlists", other, map[string]string{"name": "Bob music"}, 201)
	bobPlaylistID := int64(bobPlaylist["id"].(float64))
	call("PUT", fmt.Sprintf("/api/playlists/%d/items/%d", bobPlaylistID, trackID), other, nil, 404)
	call("POST", fmt.Sprintf("/api/tracks/%d/claim", trackID), other, nil, 404)
	call("GET", "/api/tracks/unclaimed", token, nil, 200)
	call("GET", "/api/tracks", token, nil, 200)
	call("GET", "/api/news", token, nil, 200)
	call("GET", "/api/news/categories", token, nil, 200)
	call("GET", "/api/videos", token, nil, 200)
	call("GET", "/api/images", token, nil, 200)
	call("GET", fmt.Sprintf("/api/videos/%d/recommendations", vid), token, nil, 200)
	call("GET", fmt.Sprintf("/api/images/%d", iid), token, nil, 200)
	call("GET", fmt.Sprintf("/api/posts/%d", postID), token, nil, 200)
	call("GET", fmt.Sprintf("/api/users/%d", otherID), token, nil, 200)
	call("GET", "/api/search?q=hello", token, nil, 200)
	chat, _ := call("POST", "/api/chats", token, map[string]int64{"userId": otherID}, 201)
	cid := int64(chat["id"].(float64))
	call("GET", "/api/chats", token, nil, 200)
	again, _ := call("POST", "/api/chats", other, map[string]int64{"userId": id}, 201)
	if again["id"] != chat["id"] {
		t.Fatal("duplicate direct chat")
	}
	ticket, _ := call("POST", "/api/ws-ticket", other, nil, 201)
	ws, _, err := websocket.DefaultDialer.Dial("ws"+strings.TrimPrefix(server.URL, "http")+"/api/ws?ticket="+ticket["ticket"].(string), nil)
	if err != nil {
		t.Fatal(err)
	}
	defer ws.Close()
	call("POST", fmt.Sprintf("/api/chats/%d/messages", cid), token, map[string]string{"content": "real-time hello"}, 201)
	ws.SetReadDeadline(time.Now().Add(3 * time.Second))
	_, message, err := ws.ReadMessage()
	if err != nil || !strings.Contains(string(message), "real-time hello") {
		t.Fatal("WebSocket delivery", err, string(message))
	}
	call("GET", fmt.Sprintf("/api/chats/%d/messages", cid), other, nil, 200)
	call("POST", fmt.Sprintf("/api/chats/%d/read", cid), other, nil, 204)
	third, _, _ := reg("carol", "+79991112255")
	call("GET", fmt.Sprintf("/api/chats/%d/messages", cid), third, nil, 404)
	call("DELETE", fmt.Sprintf("/api/posts/%d", postID), token, nil, 204)
}
