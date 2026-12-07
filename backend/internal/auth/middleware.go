package auth

import (
	"context"
	"net/http"
	"strings"
)

type identityKey struct{}

func UserID(r *http.Request) int64 { id, _ := r.Context().Value(identityKey{}).(int64); return id }
func (h *Handler) Require(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !strings.HasPrefix(r.Header.Get("Authorization"), "Bearer ") {
			fail(w, 401, "Требуется авторизация")
			return
		}
		id, err := verifyToken(h.Secret, strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer "))
		if err != nil {
			fail(w, 401, "Требуется авторизация")
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), identityKey{}, id)))
	})
}
