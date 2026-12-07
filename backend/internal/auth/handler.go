package auth

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"net/mail"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
)

type Handler struct {
	Pool                  *pgxpool.Pool
	Secret                []byte
	AccessTTL, RefreshTTL time.Duration
	SecureCookie          bool
	Origin                string
}

type user struct {
	ID          int64  `json:"id"`
	Email       string `json:"email"`
	Username    string `json:"username"`
	DisplayName string `json:"displayName"`
	Avatar      string `json:"avatar"`
	Bio         string `json:"bio"`
}

const userColumns = `id, email, username, display_name, COALESCE(avatar_url,''), bio`

func scanUser(row pgx.Row) (user, error) {
	var u user
	err := row.Scan(&u.ID, &u.Email, &u.Username, &u.DisplayName, &u.Avatar, &u.Bio)
	return u, err
}

func (h *Handler) Routes(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/auth/register", h.originGuard(h.register))
	mux.HandleFunc("POST /api/auth/login", h.originGuard(h.login))
	mux.HandleFunc("POST /api/auth/refresh", h.originGuard(h.refresh))
	mux.HandleFunc("POST /api/auth/logout", h.originGuard(h.logout))
	mux.HandleFunc("GET /api/users/me", h.me)
}

func (h *Handler) originGuard(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if origin := r.Header.Get("Origin"); origin != "" && origin != h.Origin {
			fail(w, 403, "Недопустимый источник запроса")
			return
		}
		next(w, r)
	}
}

func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
	d := json.NewDecoder(r.Body)
	d.DisallowUnknownFields()
	if d.Decode(v) != nil || d.Decode(new(any)) != io.EOF {
		fail(w, 400, "Некорректный JSON")
		return false
	}
	return true
}
func respond(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}
func fail(w http.ResponseWriter, status int, message string) {
	respond(w, status, map[string]string{"message": message})
}
func serverError(w http.ResponseWriter, err error) {
	log.Printf("auth: %v", err)
	fail(w, 500, "Внутренняя ошибка сервера")
}

type registration struct {
	Phone           string `json:"phone"`
	Email           string `json:"email"`
	Username        string `json:"username"`
	DisplayName     string `json:"displayName"`
	BirthDate       string `json:"birthDate"`
	Password        string `json:"password"`
	PasswordConfirm string `json:"passwordConfirm"`
}

var usernamePattern = regexp.MustCompile(`^[a-zA-Z0-9_]{3,30}$`)
var phonePattern = regexp.MustCompile(`^\+?[0-9]{10,15}$`)

func (v *registration) validate() bool {
	v.Email = strings.TrimSpace(v.Email)
	v.Username = strings.TrimSpace(v.Username)
	v.DisplayName = strings.TrimSpace(v.DisplayName)
	address, err := mail.ParseAddress(v.Email)
	birth, birthErr := time.Parse("2006-01-02", v.BirthDate)
	return err == nil && address.Address == v.Email && len(v.Email) <= 254 && usernamePattern.MatchString(v.Username) && phonePattern.MatchString(v.Phone) && utf8.RuneCountInString(v.DisplayName) > 0 && utf8.RuneCountInString(v.DisplayName) <= 120 && birthErr == nil && !birth.After(time.Now()) && birth.Year() >= 1900 && utf8.RuneCountInString(v.Password) >= 8 && len(v.Password) <= 72 && v.Password == v.PasswordConfirm
}

func (h *Handler) register(w http.ResponseWriter, r *http.Request) {
	var v registration
	if !decode(w, r, &v) {
		return
	}
	if !v.validate() {
		fail(w, 400, "Проверьте поля регистрации: пароль 8–72 байта, username 3–30 символов, телефон и дата рождения обязательны")
		return
	}
	hash, err := bcrypt.GenerateFromPassword([]byte(v.Password), bcrypt.DefaultCost)
	if err != nil {
		serverError(w, err)
		return
	}
	tx, err := h.Pool.Begin(r.Context())
	if err != nil {
		serverError(w, err)
		return
	}
	defer tx.Rollback(r.Context())
	u, err := scanUser(tx.QueryRow(r.Context(), `INSERT INTO users(phone,email,username,display_name,birth_date,password_hash) VALUES($1,$2,$3,$4,$5,$6) RETURNING `+userColumns, v.Phone, v.Email, v.Username, v.DisplayName, v.BirthDate, string(hash)))
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			fail(w, 409, "Email, username или телефон уже используются")
			return
		}
		serverError(w, err)
		return
	}
	token, hashToken, err := newRefresh()
	if err != nil {
		serverError(w, err)
		return
	}
	_, err = tx.Exec(r.Context(), `INSERT INTO refresh_tokens(user_id,token_hash,expires_at) VALUES($1,$2,$3)`, u.ID, hashToken, time.Now().Add(h.RefreshTTL))
	if err == nil {
		err = tx.Commit(r.Context())
	}
	if err != nil {
		serverError(w, err)
		return
	}
	h.session(w, u, token, http.StatusCreated)
}

func (h *Handler) login(w http.ResponseWriter, r *http.Request) {
	var v struct {
		Login    string `json:"login"`
		Password string `json:"password"`
	}
	if !decode(w, r, &v) {
		return
	}
	if len(v.Login) > 254 || len(v.Password) > 72 || v.Password == "" {
		fail(w, 401, "Неверный логин или пароль")
		return
	}
	var id int64
	var passwordHash string
	err := h.Pool.QueryRow(r.Context(), `SELECT id,password_hash FROM users WHERE email=$1 OR username=$1`, strings.TrimSpace(v.Login)).Scan(&id, &passwordHash)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		serverError(w, err)
		return
	}
	// Always run bcrypt, including unknown users, to reduce account enumeration via timing.
	if errors.Is(err, pgx.ErrNoRows) {
		passwordHash = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy"
	}
	compareErr := bcrypt.CompareHashAndPassword([]byte(passwordHash), []byte(v.Password))
	if err != nil || compareErr != nil {
		fail(w, 401, "Неверный логин или пароль")
		return
	}
	u, err := scanUser(h.Pool.QueryRow(r.Context(), `SELECT `+userColumns+` FROM users WHERE id=$1`, id))
	if err != nil {
		serverError(w, err)
		return
	}
	token, hash, err := newRefresh()
	if err != nil {
		serverError(w, err)
		return
	}
	_, err = h.Pool.Exec(r.Context(), `INSERT INTO refresh_tokens(user_id,token_hash,expires_at) VALUES($1,$2,$3)`, id, hash, time.Now().Add(h.RefreshTTL))
	if err != nil {
		serverError(w, err)
		return
	}
	h.session(w, u, token, 200)
}

func newRefresh() (string, string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", "", err
	}
	token := hex.EncodeToString(b)
	return token, refreshHash(token), nil
}
func refreshHash(token string) string {
	hash := sha256.Sum256([]byte(token))
	return hex.EncodeToString(hash[:])
}
func (h *Handler) cookie(w http.ResponseWriter, token string, maxAge int) {
	http.SetCookie(w, &http.Cookie{Name: "refresh_token", Value: token, Path: "/api/auth", HttpOnly: true, Secure: h.SecureCookie, SameSite: http.SameSiteLaxMode, MaxAge: maxAge})
}
func (h *Handler) session(w http.ResponseWriter, u user, token string, status int) {
	h.cookie(w, token, int(h.RefreshTTL.Seconds()))
	respond(w, status, map[string]any{"user": u, "accessToken": signToken(h.Secret, u.ID, h.AccessTTL)})
}

func (h *Handler) refresh(w http.ResponseWriter, r *http.Request) {
	c, err := r.Cookie("refresh_token")
	if err != nil || len(c.Value) != 64 {
		fail(w, 401, "Сессия истекла")
		return
	}
	tx, err := h.Pool.Begin(r.Context())
	if err != nil {
		serverError(w, err)
		return
	}
	defer tx.Rollback(r.Context())
	var id int64
	err = tx.QueryRow(r.Context(), `UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=$1 AND revoked_at IS NULL AND expires_at>NOW() RETURNING user_id`, refreshHash(c.Value)).Scan(&id)
	if errors.Is(err, pgx.ErrNoRows) {
		h.cookie(w, "", -1)
		fail(w, 401, "Сессия истекла")
		return
	}
	if err != nil {
		serverError(w, err)
		return
	}
	u, err := scanUser(tx.QueryRow(r.Context(), `SELECT `+userColumns+` FROM users WHERE id=$1`, id))
	if err != nil {
		serverError(w, err)
		return
	}
	token, hash, err := newRefresh()
	if err != nil {
		serverError(w, err)
		return
	}
	_, err = tx.Exec(r.Context(), `INSERT INTO refresh_tokens(user_id,token_hash,expires_at) VALUES($1,$2,$3)`, id, hash, time.Now().Add(h.RefreshTTL))
	if err == nil {
		err = tx.Commit(r.Context())
	}
	if err != nil {
		serverError(w, err)
		return
	}
	h.session(w, u, token, 200)
}

func (h *Handler) logout(w http.ResponseWriter, r *http.Request) {
	if c, err := r.Cookie("refresh_token"); err == nil {
		if _, err = h.Pool.Exec(r.Context(), `UPDATE refresh_tokens SET revoked_at=NOW() WHERE token_hash=$1 AND revoked_at IS NULL`, refreshHash(c.Value)); err != nil {
			serverError(w, err)
			return
		}
	}
	h.cookie(w, "", -1)
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) me(w http.ResponseWriter, r *http.Request) {
	authorization := r.Header.Get("Authorization")
	if !strings.HasPrefix(authorization, "Bearer ") {
		fail(w, 401, "Требуется авторизация")
		return
	}
	id, err := verifyToken(h.Secret, strings.TrimPrefix(authorization, "Bearer "))
	if err != nil {
		fail(w, 401, "Недействительный access token")
		return
	}
	u, err := scanUser(h.Pool.QueryRow(r.Context(), `SELECT `+userColumns+` FROM users WHERE id=$1`, id))
	if errors.Is(err, pgx.ErrNoRows) {
		fail(w, 401, "Пользователь не найден")
		return
	}
	if err != nil {
		serverError(w, err)
		return
	}
	respond(w, 200, u)
}
