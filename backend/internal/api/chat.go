package api

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"github.com/gorilla/websocket"
	"github.com/jackc/pgx/v5"
	"net/http"
	"sync"
	"time"
)

type ticket struct {
	id      int64
	expires time.Time
}
type hub struct {
	mu      sync.Mutex
	clients map[int64]map[chan []byte]bool
	tickets map[string]ticket
}

func newHub() *hub {
	return &hub{clients: make(map[int64]map[chan []byte]bool), tickets: make(map[string]ticket)}
}
func (h *hub) add(id int64) chan []byte {
	h.mu.Lock()
	defer h.mu.Unlock()
	c := make(chan []byte, 64)
	if h.clients[id] == nil {
		h.clients[id] = make(map[chan []byte]bool)
	}
	h.clients[id][c] = true
	return c
}
func (h *hub) remove(id int64, c chan []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	delete(h.clients[id], c)
	if len(h.clients[id]) == 0 {
		delete(h.clients, id)
	}
}
func (h *hub) send(ids []int64, v any) {
	b, _ := json.Marshal(v)
	h.mu.Lock()
	defer h.mu.Unlock()
	for _, id := range ids {
		for c := range h.clients[id] {
			select {
			case c <- b:
			default:
			}
		}
	}
}
func (a *API) member(r *http.Request, id int64) bool {
	var ok bool
	err := a.DB.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM chat_members WHERE chat_id=$1 AND user_id=$2)`, id, uid(r)).Scan(&ok)
	return err == nil && ok
}
func (a *API) chatRoutes(m *http.ServeMux) {
	a.route(m, "GET /api/chats", func(w http.ResponseWriter, r *http.Request) {
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT c.id,c.updated_at,(SELECT json_build_object('id',u.id,'displayName',u.display_name,'username',u.username,'avatar',u.avatar_url) FROM chat_members cm JOIN users u ON u.id=cm.user_id WHERE cm.chat_id=c.id AND cm.user_id<>$1 LIMIT 1) AS peer,(SELECT row_to_json(x) FROM (SELECT id,content,sender_id,created_at FROM messages WHERE chat_id=c.id ORDER BY id DESC LIMIT 1) x) AS "lastMessage",(SELECT count(*) FROM messages msg WHERE msg.chat_id=c.id AND msg.sender_id<>$1 AND (mine.last_read_at IS NULL OR msg.created_at>mine.last_read_at)) AS unread FROM chats c JOIN chat_members mine ON mine.chat_id=c.id AND mine.user_id=$1 ORDER BY c.updated_at DESC LIMIT $2 OFFSET $3) t`, uid(r), l, o)
	})
	a.route(m, "POST /api/chats", a.createChat)
	a.route(m, "GET /api/chats/{id}/messages", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		if !a.member(r, id) {
			problem(w, 404, "Чат не найден")
			return
		}
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT * FROM messages WHERE chat_id=$1 ORDER BY id DESC LIMIT $2 OFFSET $3) t`, id, l, o)
	})
	a.route(m, "POST /api/chats/{id}/messages", a.sendMessage)
	a.route(m, "POST /api/chats/{id}/read", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `UPDATE chat_members SET last_read_at=NOW() WHERE chat_id=$1 AND user_id=$2`, id, uid(r))
		}
	})
	a.route(m, "POST /api/ws-ticket", func(w http.ResponseWriter, r *http.Request) {
		b := make([]byte, 32)
		if _, err := rand.Read(b); err != nil {
			dbError(w, err)
			return
		}
		key := hex.EncodeToString(b)
		a.hub.mu.Lock()
		for k, t := range a.hub.tickets {
			if time.Now().After(t.expires) {
				delete(a.hub.tickets, k)
			}
		}
		a.hub.tickets[key] = ticket{uid(r), time.Now().Add(30 * time.Second)}
		a.hub.mu.Unlock()
		write(w, 201, map[string]string{"ticket": key})
	})
	m.HandleFunc("GET /api/ws", a.socket)
}
func (a *API) createChat(w http.ResponseWriter, r *http.Request) {
	var v struct {
		UserID int64 `json:"userId"`
	}
	if !body(w, r, &v) {
		return
	}
	if v.UserID <= 0 || v.UserID == uid(r) {
		problem(w, 400, "Выберите другого пользователя")
		return
	}
	tx, err := a.DB.Begin(r.Context())
	if err != nil {
		dbError(w, err)
		return
	}
	defer tx.Rollback(r.Context())
	// Serialize direct-chat creation to avoid duplicate pairs across concurrent requests.
	_, err = tx.Exec(r.Context(), `SELECT pg_advisory_xact_lock(724761)`)
	if err != nil {
		dbError(w, err)
		return
	}
	var id int64
	err = tx.QueryRow(r.Context(), `SELECT c.id FROM chats c WHERE EXISTS(SELECT 1 FROM chat_members WHERE chat_id=c.id AND user_id=$1) AND EXISTS(SELECT 1 FROM chat_members WHERE chat_id=c.id AND user_id=$2) AND (SELECT count(*) FROM chat_members WHERE chat_id=c.id)=2 LIMIT 1`, uid(r), v.UserID).Scan(&id)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		dbError(w, err)
		return
	}
	if errors.Is(err, pgx.ErrNoRows) {
		err = nil
	}
	if id == 0 {
		if err = tx.QueryRow(r.Context(), `INSERT INTO chats DEFAULT VALUES RETURNING id`).Scan(&id); err == nil {
			_, err = tx.Exec(r.Context(), `INSERT INTO chat_members(chat_id,user_id) VALUES($1,$2),($1,$3)`, id, uid(r), v.UserID)
		}
	}
	if err == nil {
		err = tx.Commit(r.Context())
	}
	if err != nil {
		dbError(w, err)
		return
	}
	write(w, 201, map[string]int64{"id": id})
}
func (a *API) sendMessage(w http.ResponseWriter, r *http.Request) {
	id, ok := pathID(w, r, "id")
	if !ok {
		return
	}
	if !a.member(r, id) {
		problem(w, 404, "Чат не найден")
		return
	}
	var v struct {
		Content string `json:"content"`
	}
	if !body(w, r, &v) {
		return
	}
	if !validText(v.Content, 8000) {
		problem(w, 400, "Сообщение должно содержать 1–8000 символов")
		return
	}
	var message []byte
	err := a.DB.QueryRow(r.Context(), `WITH msg AS (INSERT INTO messages(chat_id,sender_id,content) VALUES($1,$2,$3) RETURNING *), changed AS (UPDATE chats SET updated_at=NOW() WHERE id=$1) SELECT row_to_json(msg) FROM msg`, id, uid(r), v.Content).Scan(&message)
	if err != nil {
		dbError(w, err)
		return
	}
	rows, err := a.DB.Query(r.Context(), `SELECT user_id FROM chat_members WHERE chat_id=$1`, id)
	if err == nil {
		ids := []int64{}
		for rows.Next() {
			var member int64
			if rows.Scan(&member) == nil {
				ids = append(ids, member)
			}
		}
		rows.Close()
		a.hub.send(ids, map[string]any{"type": "message", "data": json.RawMessage(message)})
	}
	write(w, 201, json.RawMessage(message))
}
func (a *API) socket(w http.ResponseWriter, r *http.Request) {
	if origin := r.Header.Get("Origin"); origin != "" && origin != a.Origin {
		problem(w, 403, "Недопустимый источник")
		return
	}
	key := r.URL.Query().Get("ticket")
	a.hub.mu.Lock()
	t, ok := a.hub.tickets[key]
	delete(a.hub.tickets, key)
	a.hub.mu.Unlock()
	if !ok || time.Now().After(t.expires) {
		problem(w, 401, "Нужен одноразовый WebSocket ticket")
		return
	}
	upgrader := websocket.Upgrader{CheckOrigin: func(r *http.Request) bool { return r.Header.Get("Origin") == a.Origin || r.Header.Get("Origin") == "" }}
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		return
	}
	defer conn.Close()
	events := a.hub.add(t.id)
	defer a.hub.remove(t.id, events)
	conn.SetReadLimit(4096)
	conn.SetReadDeadline(time.Now().Add(75 * time.Second))
	conn.SetPongHandler(func(string) error { return conn.SetReadDeadline(time.Now().Add(75 * time.Second)) })
	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			if _, _, err := conn.ReadMessage(); err != nil {
				return
			}
		}
	}()
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	lifetime := time.NewTimer(a.Auth.AccessTTL)
	defer lifetime.Stop()
	for {
		select {
		case <-lifetime.C:
			return
		case <-done:
			return
		case <-r.Context().Done():
			return
		case event := <-events:
			conn.SetWriteDeadline(time.Now().Add(5 * time.Second))
			if conn.WriteMessage(websocket.TextMessage, event) != nil {
				return
			}
		case <-ticker.C:
			if conn.WriteControl(websocket.PingMessage, nil, time.Now().Add(5*time.Second)) != nil {
				return
			}
		}
	}
}
