package api

import (
	"net/http"
	"net/url"
)

func webURL(s string) bool {
	u, e := url.Parse(s)
	return e == nil && (u.Scheme == "https" || u.Scheme == "http") && u.Host != ""
}
func (a *API) content(m *http.ServeMux) {
	for _, resource := range []string{"videos", "images"} {
		resource := resource
		a.route(m, "DELETE /api/"+resource+"/{id}", func(w http.ResponseWriter, r *http.Request) {
			id, ok := pathID(w, r, "id")
			if ok {
				a.exec(w, r, `DELETE FROM `+resource+` WHERE id=$1 AND author_id=$2`, id, uid(r))
			}
		})
	}
	a.route(m, "DELETE /api/tracks/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `DELETE FROM tracks WHERE id=$1 AND owner_id=$2`, id, uid(r))
		}
	})
	a.route(m, "GET /api/tracks/unclaimed", func(w http.ResponseWriter, r *http.Request) {
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT * FROM tracks WHERE owner_id IS NULL ORDER BY id DESC LIMIT $1 OFFSET $2) t`, l, o)
	})
	a.route(m, "POST /api/tracks/{id}/claim", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `UPDATE tracks SET owner_id=$2 WHERE id=$1 AND owner_id IS NULL`, id, uid(r))
		}
	})
	a.route(m, "POST /api/tracks", func(w http.ResponseWriter, r *http.Request) {
		var v struct {
			Title    string `json:"title"`
			Artist   string `json:"artist"`
			AudioURL string `json:"audioUrl"`
			CoverURL string `json:"coverUrl"`
			Duration int    `json:"durationSeconds"`
		}
		if !body(w, r, &v) {
			return
		}
		if !validText(v.Title, 200) || !validText(v.Artist, 200) || !localFile(v.AudioURL) || (v.CoverURL != "" && !localFile(v.CoverURL)) || v.Duration < 0 {
			problem(w, 400, "Некорректные данные трека")
			return
		}
		a.one(w, r, 201, `WITH t AS (INSERT INTO tracks(owner_id,title,artist,audio_url,cover_url,duration_seconds) VALUES($1,$2,$3,$4,$5,$6) RETURNING *) SELECT row_to_json(t) FROM t`, uid(r), v.Title, v.Artist, v.AudioURL, v.CoverURL, v.Duration)
	})
	for _, resource := range []string{"tracks", "videos", "images", "news"} {
		resource := resource
		a.route(m, "GET /api/"+resource, func(w http.ResponseWriter, r *http.Request) {
			l, o := paging(r)
			extra := ""
			join := ""
			if resource == "videos" || resource == "images" {
				join = " JOIN users u ON u.id=x.author_id"
				extra += `,u.username,u.display_name AS "displayName"`
			}
			if resource == "videos" {
				extra += `,(SELECT count(*) FROM video_likes WHERE video_id=x.id) AS likes`
			}
			if resource == "images" {
				extra += `,(SELECT count(*) FROM image_likes WHERE image_id=x.id) AS likes`
			}
			if resource == "news" {
				a.list(w, r, `SELECT row_to_json(t) FROM (SELECT * FROM news WHERE ($3='' OR category=$3) ORDER BY published_at DESC,id DESC LIMIT $1 OFFSET $2) t`, l, o, r.URL.Query().Get("category"))
				return
			}
			if resource == "tracks" {
				a.list(w, r, `SELECT row_to_json(t) FROM (SELECT x.* FROM tracks x WHERE x.owner_id=$1 ORDER BY x.id DESC LIMIT $2 OFFSET $3) t`, uid(r), l, o)
				return
			}
			a.list(w, r, `SELECT row_to_json(t) FROM (SELECT x.*`+extra+` FROM `+resource+` x`+join+` ORDER BY x.id DESC LIMIT $1 OFFSET $2) t`, l, o)
		})
	}
	a.route(m, "GET /api/news/categories", func(w http.ResponseWriter, r *http.Request) {
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT DISTINCT category FROM news ORDER BY category) t`)
	})
	a.route(m, "GET /api/videos/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		a.one(w, r, 200, `SELECT row_to_json(t) FROM (SELECT v.*,u.username,u.display_name AS "displayName",(SELECT count(*) FROM video_likes WHERE video_id=v.id) AS likes FROM videos v JOIN users u ON u.id=v.author_id WHERE v.id=$1) t`, id)
	})
	a.route(m, "POST /api/videos/{id}/view", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `UPDATE videos SET views_count=views_count+1 WHERE id=$1`, id)
		}
	})
	a.route(m, "GET /api/videos/{id}/recommendations", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.list(w, r, `SELECT row_to_json(t) FROM (SELECT * FROM videos WHERE id<>$1 ORDER BY views_count DESC,id DESC LIMIT 10) t`, id)
		}
	})
	a.route(m, "GET /api/images/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.one(w, r, 200, `SELECT row_to_json(t) FROM (SELECT i.*,u.username,u.display_name AS "displayName" FROM images i JOIN users u ON u.id=i.author_id WHERE i.id=$1) t`, id)
		}
	})
	a.route(m, "POST /api/videos", func(w http.ResponseWriter, r *http.Request) {
		var v struct {
			Title        string `json:"title"`
			Description  string `json:"description"`
			VideoURL     string `json:"videoUrl"`
			ThumbnailURL string `json:"thumbnailUrl"`
		}
		if !body(w, r, &v) {
			return
		}
		if !validText(v.Title, 255) || len([]rune(v.Description)) > 10000 || !localFile(v.VideoURL) || (v.ThumbnailURL != "" && !localFile(v.ThumbnailURL)) {
			problem(w, 400, "Некорректные данные видео")
			return
		}
		a.one(w, r, 201, `WITH v AS (INSERT INTO videos(author_id,title,description,video_url,thumbnail_url) VALUES($1,$2,$3,$4,$5) RETURNING *) SELECT row_to_json(v) FROM v`, uid(r), v.Title, v.Description, v.VideoURL, v.ThumbnailURL)
	})
	a.route(m, "POST /api/images", func(w http.ResponseWriter, r *http.Request) {
		var v struct {
			Title    string `json:"title"`
			ImageURL string `json:"imageUrl"`
		}
		if !body(w, r, &v) {
			return
		}
		if !validText(v.Title, 255) || !localFile(v.ImageURL) {
			problem(w, 400, "Некорректное изображение")
			return
		}
		a.one(w, r, 201, `WITH i AS (INSERT INTO images(author_id,title,image_url) VALUES($1,$2,$3) RETURNING *) SELECT row_to_json(i) FROM i`, uid(r), v.Title, v.ImageURL)
	})
	a.interactions(m, "videos", "video_likes", "video_comments", "video_id")
	a.interactions(m, "images", "image_likes", "", "image_id")
	a.collections(m, "playlists", "playlist_tracks", "track_id", "tracks")
	a.collections(m, "boards", "board_images", "image_id", "images")
	a.route(m, "GET /api/search", func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query().Get("q")
		if !validText(q, 100) {
			problem(w, 400, "Запрос должен содержать 1–100 символов")
			return
		}
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT 'people' AS type,id,display_name AS title,username AS description FROM users WHERE display_name ILIKE $1 OR username ILIKE $1 UNION ALL SELECT 'posts',id,content,'' FROM posts WHERE content ILIKE $1 UNION ALL SELECT 'videos',id,title,description FROM videos WHERE title ILIKE $1 OR description ILIKE $1 UNION ALL SELECT 'music',id,title,artist FROM tracks WHERE (title ILIKE $1 OR artist ILIKE $1) AND owner_id=$5 UNION ALL SELECT 'images',id,title,'' FROM images WHERE title ILIKE $1) t WHERE ($2='' OR type=$2) ORDER BY type,id DESC LIMIT $3 OFFSET $4`, "%"+q+"%", r.URL.Query().Get("type"), l, o, uid(r))
	})
}
func (a *API) collections(m *http.ServeMux, table, join, fk, target string) {
	a.route(m, "GET /api/"+table, func(w http.ResponseWriter, r *http.Request) {
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT * FROM `+table+` WHERE user_id=$1 ORDER BY id DESC LIMIT $2 OFFSET $3) t`, uid(r), l, o)
	})
	a.route(m, "POST /api/"+table, func(w http.ResponseWriter, r *http.Request) {
		var v struct {
			Name string `json:"name"`
		}
		if !body(w, r, &v) {
			return
		}
		if !validText(v.Name, 120) {
			problem(w, 400, "Название должно содержать 1–120 символов")
			return
		}
		a.one(w, r, 201, `WITH c AS (INSERT INTO `+table+`(user_id,name) VALUES($1,$2) RETURNING *) SELECT row_to_json(c) FROM c`, uid(r), v.Name)
	})
	a.route(m, "PATCH /api/"+table+"/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		var v struct {
			Name string `json:"name"`
		}
		if !body(w, r, &v) {
			return
		}
		if !validText(v.Name, 120) {
			problem(w, 400, "Некорректное название")
			return
		}
		a.exec(w, r, `UPDATE `+table+` SET name=$3,updated_at=NOW() WHERE id=$1 AND user_id=$2`, id, uid(r), v.Name)
	})
	collectionFK := "playlist_id"
	if table == "boards" {
		collectionFK = "board_id"
	}
	a.route(m, "GET /api/"+table+"/{id}/items", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		var exists bool
		err := a.DB.QueryRow(r.Context(), `SELECT EXISTS(SELECT 1 FROM `+table+` WHERE id=$1 AND user_id=$2)`, id, uid(r)).Scan(&exists)
		if err != nil {
			dbError(w, err)
			return
		}
		if !exists {
			problem(w, 404, "Не найдено или нет доступа")
			return
		}
		l, o := paging(r)
		query := `SELECT row_to_json(t) FROM (SELECT x.* FROM `+target+` x JOIN `+join+` j ON j.`+fk+`=x.id WHERE j.`+collectionFK+`=$1`
		if table == "boards" {
			a.list(w, r, query+` ORDER BY x.id LIMIT $2 OFFSET $3) t`, id, l, o)
		} else {
			a.list(w, r, query+` AND x.owner_id=$2 ORDER BY x.id LIMIT $3 OFFSET $4) t`, id, uid(r), l, o)
		}
	})
	a.route(m, "PUT /api/"+table+"/{id}/items/{itemId}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		item, ok := pathID(w, r, "itemId")
		if ok {
			ownerCheck := ""
			if table == "playlists" {
				ownerCheck = " AND x.owner_id=$2"
			}
			a.exec(w, r, `INSERT INTO `+join+` (`+collectionFK+`,`+fk+`) SELECT c.id,x.id FROM `+table+` c JOIN `+target+` x ON x.id=$3`+ownerCheck+` WHERE c.id=$1 AND c.user_id=$2 ON CONFLICT (`+collectionFK+`,`+fk+`) DO UPDATE SET `+fk+`=EXCLUDED.`+fk, id, uid(r), item)
		}
	})
	a.route(m, "DELETE /api/"+table+"/{id}/items/{itemId}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		item, ok := pathID(w, r, "itemId")
		if ok {
			a.exec(w, r, `DELETE FROM `+join+` WHERE `+collectionFK+`=$1 AND `+fk+`=$3 AND EXISTS(SELECT 1 FROM `+table+` WHERE id=$1 AND user_id=$2)`, id, uid(r), item)
		}
	})
}
