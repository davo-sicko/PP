package main

import (
	"context"
	"log"
	"multiapp/backend/internal/api"
	"multiapp/backend/internal/auth"
	"net/http"
	"os"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	secret := os.Getenv("JWT_SECRET")
	if len(secret) < 32 {
		log.Fatal("JWT_SECRET must contain at least 32 bytes")
	}
	accessTTL, err := time.ParseDuration(getenv("ACCESS_TOKEN_TTL", "15m"))
	if err != nil || accessTTL <= 0 {
		log.Fatal("invalid ACCESS_TOKEN_TTL")
	}
	refreshTTL, err := time.ParseDuration(getenv("REFRESH_TOKEN_TTL", "168h"))
	if err != nil || refreshTTL <= 0 {
		log.Fatal("invalid REFRESH_TOKEN_TTL")
	}
	port := getenv("APP_PORT", "8080")
	databaseURL := getenv("DATABASE_URL", "postgres://postgres:postgres@localhost:5432/multiapp?sslmode=disable")

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	pool, err := pgxpool.New(ctx, databaseURL)
	if err != nil {
		log.Fatalf("create database pool: %v", err)
	}
	defer pool.Close()
	if err := pool.Ping(ctx); err != nil {
		log.Printf("database is unavailable: %v", err)
	}

	mux := http.NewServeMux()
	authHandler := &auth.Handler{Pool: pool, Secret: []byte(secret), AccessTTL: accessTTL, RefreshTTL: refreshTTL, SecureCookie: getenv("COOKIE_SECURE", "false") == "true", Origin: getenv("FRONTEND_ORIGIN", "http://localhost:5173")}
	authHandler.Routes(mux)
	application := &api.API{DB: pool, Auth: authHandler, UploadDir: getenv("UPLOAD_DIR", "uploads"), Origin: getenv("FRONTEND_ORIGIN", "http://localhost:5173")}
	application.Routes(mux)
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte(`{"status":"ok","service":"multiapp-backend"}`))
	})
	mux.HandleFunc("GET /api/health/db", func(w http.ResponseWriter, r *http.Request) {
		if err := pool.Ping(r.Context()); err != nil {
			http.Error(w, `{"status":"error","message":"database unavailable"}`, http.StatusServiceUnavailable)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"status":"ok","database":"postgresql"}`))
	})

	server := &http.Server{Addr: ":" + port, Handler: cors(mux), ReadHeaderTimeout: 5 * time.Second}
	log.Printf("MultiApp backend listening on http://localhost:%s", port)
	log.Fatal(server.ListenAndServe())
}

func getenv(key, fallback string) string {
	if value := os.Getenv(key); value != "" {
		return value
	}
	return fallback
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", getenv("FRONTEND_ORIGIN", "http://localhost:5173"))
		w.Header().Set("Access-Control-Allow-Credentials", "true")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
