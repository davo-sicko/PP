package main

import (
	"context"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
	"log"
	"os"
	"time"
)

func main() {
	password := os.Getenv("DEMO_PASSWORD")
	if len(password) < 8 || len(password) > 72 {
		log.Fatal("set DEMO_PASSWORD (8–72 bytes)")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	db, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()
	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		log.Fatal(err)
	}
	tx, err := db.Begin(ctx)
	if err != nil {
		log.Fatal(err)
	}
	defer tx.Rollback(ctx)
	for _, name := range []string{"demo_alice", "demo_bob"} {
		_, err = tx.Exec(ctx, `INSERT INTO users(email,username,display_name,birth_date,password_hash) VALUES($1,$2::text,$2::text,'2000-01-01',$3) ON CONFLICT DO NOTHING`, name+"@example.com", name, string(hash))
		if err != nil {
			log.Fatal(err)
		}
	}
	_, err = tx.Exec(ctx, `INSERT INTO news(title,description,category,source_name) SELECT 'Добро пожаловать в MultiApp','Демонстрационная новость для локальной проверки','Технологии','MultiApp' WHERE NOT EXISTS(SELECT 1 FROM news WHERE title='Добро пожаловать в MultiApp')`)
	if err != nil {
		log.Fatal(err)
	}
	if err = tx.Commit(ctx); err != nil {
		log.Fatal(err)
	}
	log.Print("Demo users and welcome news created.")
}
