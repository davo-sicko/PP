package main

import (
	"context"
	"github.com/jackc/pgx/v5/pgxpool"
	"log"
	"multiapp/backend/migrations"
	"os"
	"time"
)

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), time.Minute)
	defer cancel()
	db, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	tx, err := db.Begin(ctx)
	if err != nil {
		log.Fatal(err)
	}
	defer tx.Rollback(ctx)
	if _, err = tx.Exec(ctx, `SELECT pg_advisory_xact_lock(724762)`); err != nil {
		log.Fatal(err)
	}
	if _, err = tx.Exec(ctx, `CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`); err != nil {
		log.Fatal(err)
	}
	files, err := migrations.Files.ReadDir(".")
	if err != nil {
		log.Fatal(err)
	}
	for _, f := range files {
		var exists bool
		if err = tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE name=$1)`, f.Name()).Scan(&exists); err != nil {
			log.Fatal(err)
		}
		if exists {
			continue
		}
		if f.Name() == "001_init.sql" {
			var complete bool
			if err = tx.QueryRow(ctx, `SELECT to_regclass('users') IS NOT NULL AND to_regclass('posts') IS NOT NULL AND to_regclass('chats') IS NOT NULL AND to_regclass('messages') IS NOT NULL AND to_regclass('tracks') IS NOT NULL AND to_regclass('playlists') IS NOT NULL AND to_regclass('videos') IS NOT NULL AND to_regclass('images') IS NOT NULL AND to_regclass('news') IS NOT NULL AND to_regclass('notifications') IS NOT NULL AND to_regclass('boards') IS NOT NULL`).Scan(&complete); err != nil {
				log.Fatal(err)
			}
			if complete {
				if _, err = tx.Exec(ctx, `INSERT INTO schema_migrations(name) VALUES($1)`, f.Name()); err != nil {
					log.Fatal(err)
				}
				log.Print("recorded existing database schema as baseline")
				continue
			}
		}
		sql, err := migrations.Files.ReadFile(f.Name())
		if err != nil {
			log.Fatal(err)
		}
		if _, err = tx.Exec(ctx, string(sql)); err != nil {
			log.Fatalf("%s: %v", f.Name(), err)
		}
		if _, err = tx.Exec(ctx, `INSERT INTO schema_migrations(name) VALUES($1)`, f.Name()); err != nil {
			log.Fatal(err)
		}
		log.Printf("applied %s", f.Name())
	}
	if err = tx.Commit(ctx); err != nil {
		log.Fatal(err)
	}
}
