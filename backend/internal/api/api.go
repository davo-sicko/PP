package api

import (
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"strconv"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"multiapp/backend/internal/auth"
)

type API struct {
	DB        *pgxpool.Pool
	Auth      *auth.Handler
	UploadDir string
	Origin    string
	hub       *hub
}

func (a *API) Routes(m *http.ServeMux) {
	a.hub = newHub()
	a.social(m)
	a.content(m)
	a.chatRoutes(m)
	a.route(m, "POST /api/uploads", a.upload)
	m.Handle("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(http.Dir(a.UploadDir))))
}
func (a *API) route(m *http.ServeMux, pattern string, h http.HandlerFunc) {
	m.Handle(pattern, a.Auth.Require(h))
}
func uid(r *http.Request) int64 { return auth.UserID(r) }
func write(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
func problem(w http.ResponseWriter, status int, s string) {
	write(w, status, map[string]string{"message": s})
}
func dbError(w http.ResponseWriter, err error) {
	if errors.Is(err, pgx.ErrNoRows) {
		problem(w, 404, "Не найдено или нет доступа")
		return
	}
	var p *pgconn.PgError
	if errors.As(err, &p) {
		switch p.Code {
		case "23503", "23514", "22001", "22P02":
			problem(w, 400, "Некорректные данные или ссылка на отсутствующую запись")
			return
		case "23505":
			problem(w, 409, "Запись уже существует")
			return
		}
	}
	log.Printf("api: %v", err)
	problem(w, 500, "Ошибка сервера")
}
func body(w http.ResponseWriter, r *http.Request, v any) bool {
	d := json.NewDecoder(http.MaxBytesReader(w, r.Body, 64<<10))
	d.DisallowUnknownFields()
	if d.Decode(v) != nil || d.Decode(new(any)) != io.EOF {
		problem(w, 400, "Некорректный JSON")
		return false
	}
	return true
}
func pathID(w http.ResponseWriter, r *http.Request, name string) (int64, bool) {
	id, err := strconv.ParseInt(r.PathValue(name), 10, 64)
	if err != nil || id < 1 {
		problem(w, 400, "Некорректный id")
		return 0, false
	}
	return id, true
}
func paging(r *http.Request) (int, int) {
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	offset, _ := strconv.Atoi(r.URL.Query().Get("offset"))
	if limit < 1 || limit > 100 {
		limit = 20
	}
	if offset < 0 {
		offset = 0
	}
	return limit, offset
}
func (a *API) list(w http.ResponseWriter, r *http.Request, q string, args ...any) {
	rows, err := a.DB.Query(r.Context(), q, args...)
	if err != nil {
		dbError(w, err)
		return
	}
	defer rows.Close()
	result := make([]json.RawMessage, 0)
	for rows.Next() {
		var b []byte
		if err = rows.Scan(&b); err != nil {
			dbError(w, err)
			return
		}
		result = append(result, json.RawMessage(b))
	}
	if rows.Err() != nil {
		dbError(w, rows.Err())
		return
	}
	write(w, 200, result)
}
func (a *API) one(w http.ResponseWriter, r *http.Request, status int, q string, args ...any) {
	var b []byte
	if err := a.DB.QueryRow(r.Context(), q, args...).Scan(&b); err != nil {
		dbError(w, err)
		return
	}
	write(w, status, json.RawMessage(b))
}
func (a *API) exec(w http.ResponseWriter, r *http.Request, q string, args ...any) {
	tag, err := a.DB.Exec(r.Context(), q, args...)
	if err != nil {
		dbError(w, err)
		return
	}
	if tag.RowsAffected() == 0 {
		problem(w, 404, "Не найдено или нет доступа")
		return
	}
	w.WriteHeader(204)
}
func validText(s string, max int) bool { return strings.TrimSpace(s) != "" && len([]rune(s)) <= max }
func localFile(s string) bool {
	return strings.HasPrefix(s, "/uploads/") && !strings.Contains(s, "..") && !strings.Contains(s, "\\")
}
