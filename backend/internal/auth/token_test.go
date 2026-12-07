package auth

import (
	"strings"
	"testing"
	"time"
)

func TestTokenValidation(t *testing.T) {
	secret := []byte("a-secret-with-at-least-32-characters")
	valid := signToken(secret, 42, time.Minute)
	if id, err := verifyToken(secret, valid); err != nil || id != 42 {
		t.Fatal("valid token rejected", id, err)
	}
	for _, token := range []string{"", "a.b.c", signToken(secret, 42, -time.Minute), valid + "x", strings.Replace(valid, ".", "", 1), signToken([]byte("different-secret"), 42, time.Minute)} {
		if _, err := verifyToken(secret, token); err == nil {
			t.Fatalf("invalid token accepted: %s", token)
		}
	}
}

func TestRegistrationValidation(t *testing.T) {
	valid := registration{Phone: "+79991234567", Email: "test@example.com", Username: "test_user", DisplayName: "Тест", BirthDate: "2000-01-01", Password: "password123", PasswordConfirm: "password123"}
	if !valid.validate() {
		t.Fatal("valid registration rejected")
	}
	cases := []registration{valid, valid, valid, valid, valid}
	cases[0].PasswordConfirm = "other"
	cases[1].BirthDate = "2099-01-01"
	cases[2].Email = "User <test@example.com>"
	cases[3].Username = "bad name"
	cases[4].Password = strings.Repeat("a", 73)
	cases[4].PasswordConfirm = cases[4].Password
	for i, v := range cases {
		if v.validate() {
			t.Fatalf("invalid registration %d accepted", i)
		}
	}
}

func TestRefreshTokens(t *testing.T) {
	a, hash, err := newRefresh()
	if err != nil {
		t.Fatal(err)
	}
	b, _, err := newRefresh()
	if err != nil {
		t.Fatal(err)
	}
	if a == b || a == hash || len(a) != 64 || hash != refreshHash(a) {
		t.Fatal("refresh token generation failed")
	}
}
