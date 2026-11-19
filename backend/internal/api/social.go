package api

import "net/http"

const profile = `SELECT u.id,u.username,u.display_name AS "displayName",COALESCE(u.avatar_url,'') AS avatar,u.bio,(SELECT count(*) FROM follows WHERE following_id=u.id) AS followers,(SELECT count(*) FROM follows WHERE follower_id=u.id) AS following FROM users u`

func (a *API) social(m *http.ServeMux) {
	a.route(m, "GET /api/users/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		a.one(w, r, 200, `SELECT row_to_json(t) FROM (SELECT p.*,EXISTS(SELECT 1 FROM follows WHERE follower_id=$2 AND following_id=p.id) AS "isFollowing" FROM (`+profile+` WHERE u.id=$1) p) t`, id, uid(r))
	})
	a.route(m, "PATCH /api/users/me", func(w http.ResponseWriter, r *http.Request) {
		var v struct {
			DisplayName *string `json:"displayName"`
			Bio         *string `json:"bio"`
			Avatar      *string `json:"avatar"`
		}
		if !body(w, r, &v) {
			return
		}
		if (v.DisplayName != nil && !validText(*v.DisplayName, 120)) || (v.Bio != nil && len([]rune(*v.Bio)) > 2000) || (v.Avatar != nil && *v.Avatar != "" && !localFile(*v.Avatar)) {
			problem(w, 400, "Некорректное имя, описание или аватар")
			return
		}
		a.one(w, r, 200, `WITH changed AS (UPDATE users SET display_name=COALESCE($2,display_name),bio=COALESCE($3,bio),avatar_url=COALESCE($4,avatar_url),updated_at=NOW() WHERE id=$1 RETURNING id,username,display_name AS "displayName",bio,avatar_url AS avatar) SELECT row_to_json(changed) FROM changed`, uid(r), v.DisplayName, v.Bio, v.Avatar)
	})
	for _, kind := range []string{"followers", "following"} {
		kind := kind
		a.route(m, "GET /api/users/{id}/"+kind, func(w http.ResponseWriter, r *http.Request) {
			id, ok := pathID(w, r, "id")
			if !ok {
				return
			}
			l, o := paging(r)
			condition := `u.id IN (SELECT follower_id FROM follows WHERE following_id=$1)`
			if kind == "following" {
				condition = `u.id IN (SELECT following_id FROM follows WHERE follower_id=$1)`
			}
			a.list(w, r, `SELECT row_to_json(t) FROM (`+profile+` WHERE `+condition+` ORDER BY u.id LIMIT $2 OFFSET $3) t`, id, l, o)
		})
	}
	a.route(m, "POST /api/users/{id}/follow", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		if id == uid(r) {
			problem(w, 400, "Нельзя подписаться на себя")
			return
		}
		a.exec(w, r, `WITH f AS (INSERT INTO follows(follower_id,following_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING following_id), n AS (INSERT INTO notifications(user_id,actor_id,type,entity_id) SELECT following_id,$1,'follow',$1 FROM f) SELECT count(*) FROM f`, uid(r), id)
	})
	a.route(m, "DELETE /api/users/{id}/follow", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `DELETE FROM follows WHERE follower_id=$1 AND following_id=$2`, uid(r), id)
		}
	})
	a.route(m, "GET /api/posts", a.posts)
	a.route(m, "GET /api/posts/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		a.one(w, r, 200, `SELECT row_to_json(t) FROM (SELECT p.*,u.username,u.display_name AS "displayName",u.avatar_url AS avatar,(SELECT count(*) FROM post_likes WHERE post_id=p.id) AS likes,(SELECT count(*) FROM post_comments WHERE post_id=p.id) AS comments FROM posts p JOIN users u ON u.id=p.author_id WHERE p.id=$1) t`, id)
	})
	a.route(m, "POST /api/posts", func(w http.ResponseWriter, r *http.Request) {
		var v struct {
			Content  string `json:"content"`
			ImageURL string `json:"imageUrl"`
			VideoURL string `json:"videoUrl"`
			LinkURL  string `json:"linkUrl"`
		}
		if !body(w, r, &v) {
			return
		}
		if len([]rune(v.Content)) > 10000 || (!validText(v.Content, 10000) && v.ImageURL == "" && v.VideoURL == "" && v.LinkURL == "") || (v.ImageURL != "" && !localFile(v.ImageURL)) || (v.VideoURL != "" && !localFile(v.VideoURL)) || (v.LinkURL != "" && !webURL(v.LinkURL)) {
			problem(w, 400, "Некорректное содержимое поста")
			return
		}
		a.one(w, r, 201, `WITH p AS (INSERT INTO posts(author_id,content,image_url,video_url,link_url) VALUES($1,$2,NULLIF($3,''),NULLIF($4,''),NULLIF($5,'')) RETURNING *) SELECT row_to_json(p) FROM p`, uid(r), v.Content, v.ImageURL, v.VideoURL, v.LinkURL)
	})
	a.route(m, "DELETE /api/posts/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `DELETE FROM posts WHERE id=$1 AND author_id=$2`, id, uid(r))
		}
	})
	a.interactions(m, "posts", "post_likes", "post_comments", "post_id")
	a.route(m, "GET /api/notifications", func(w http.ResponseWriter, r *http.Request) {
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT * FROM notifications WHERE user_id=$1 ORDER BY id DESC LIMIT $2 OFFSET $3) t`, uid(r), l, o)
	})
	a.route(m, "PATCH /api/notifications/{id}/read", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `UPDATE notifications SET is_read=TRUE WHERE id=$1 AND user_id=$2`, id, uid(r))
		}
	})
}
func (a *API) posts(w http.ResponseWriter, r *http.Request) {
	l, o := paging(r)
	author := r.URL.Query().Get("authorId")
	a.list(w, r, `SELECT row_to_json(t) FROM (SELECT p.*,u.username,u.display_name AS "displayName",u.avatar_url AS avatar,(SELECT count(*) FROM post_likes WHERE post_id=p.id) AS likes,(SELECT count(*) FROM post_comments WHERE post_id=p.id) AS comments,EXISTS(SELECT 1 FROM post_likes WHERE post_id=p.id AND user_id=$1) AS liked FROM posts p JOIN users u ON u.id=p.author_id WHERE ($4='' OR p.author_id::text=$4) AND ($5<>'following' OR p.author_id=$1 OR p.author_id IN (SELECT following_id FROM follows WHERE follower_id=$1)) ORDER BY p.id DESC LIMIT $2 OFFSET $3) t`, uid(r), l, o, author, r.URL.Query().Get("feed"))
}

// Table identifiers are fixed constants supplied by route registration, never user input.
func (a *API) interactions(m *http.ServeMux, resource, likes, comments, fk string) {
	a.route(m, "POST /api/"+resource+"/{id}/like", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		a.exec(w, r, `WITH liked AS (INSERT INTO `+likes+` (`+fk+`,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING `+fk+`), n AS (INSERT INTO notifications(user_id,actor_id,type,entity_id) SELECT p.author_id,$2,'`+resource+`.like',$1 FROM liked JOIN `+resource+` p ON p.id=liked.`+fk+` WHERE p.author_id<>$2) SELECT count(*) FROM liked`, id, uid(r))
	})
	a.route(m, "DELETE /api/"+resource+"/{id}/like", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if ok {
			a.exec(w, r, `DELETE FROM `+likes+` WHERE `+fk+`=$1 AND user_id=$2`, id, uid(r))
		}
	})
	if comments == "" {
		return
	}
	a.route(m, "GET /api/"+resource+"/{id}/comments", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		l, o := paging(r)
		a.list(w, r, `SELECT row_to_json(t) FROM (SELECT c.*,u.username,u.display_name AS "displayName",u.avatar_url AS avatar FROM `+comments+` c JOIN users u ON u.id=c.user_id WHERE c.`+fk+`=$1 ORDER BY c.id LIMIT $2 OFFSET $3) t`, id, l, o)
	})
	a.route(m, "POST /api/"+resource+"/{id}/comments", func(w http.ResponseWriter, r *http.Request) {
		id, ok := pathID(w, r, "id")
		if !ok {
			return
		}
		var v struct {
			Content string `json:"content"`
		}
		if !body(w, r, &v) {
			return
		}
		if !validText(v.Content, 4000) {
			problem(w, 400, "Комментарий должен содержать 1–4000 символов")
			return
		}
		a.one(w, r, 201, `WITH c AS (INSERT INTO `+comments+` (`+fk+`,user_id,content) VALUES($1,$2,$3) RETURNING *), n AS (INSERT INTO notifications(user_id,actor_id,type,entity_id) SELECT author_id,$2,'comment',$1 FROM `+resource+` WHERE id=$1 AND author_id<>$2) SELECT row_to_json(c) FROM c`, id, uid(r), v.Content)
	})
}
