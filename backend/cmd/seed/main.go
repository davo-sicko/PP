package main

import (
	"context"
	"encoding/binary"
	"errors"
	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/crypto/bcrypt"
	"log"
	"os"
	"path/filepath"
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
	directory := os.Getenv("UPLOAD_DIR")
	if directory == "" {
		directory = "uploads"
	}
	if err = os.MkdirAll(directory, 0700); err != nil {
		log.Fatal(err)
	}
	f, err := os.OpenFile(filepath.Join(directory, "demo.wav"), os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err == nil {
		data := make([]byte, 44+16000)
		copy(data, "RIFF")
		binary.LittleEndian.PutUint32(data[4:], uint32(len(data)-8))
		copy(data[8:], "WAVEfmt ")
		binary.LittleEndian.PutUint32(data[16:], 16)
		binary.LittleEndian.PutUint16(data[20:], 1)
		binary.LittleEndian.PutUint16(data[22:], 1)
		binary.LittleEndian.PutUint32(data[24:], 8000)
		binary.LittleEndian.PutUint32(data[28:], 16000)
		binary.LittleEndian.PutUint16(data[32:], 2)
		binary.LittleEndian.PutUint16(data[34:], 16)
		copy(data[36:], "data")
		binary.LittleEndian.PutUint32(data[40:], 16000)
		for i := 0; i < 8000; i++ {
			sample := int16(2000)
			if i%40 >= 20 {
				sample = -2000
			}
			binary.LittleEndian.PutUint16(data[44+2*i:], uint16(sample))
		}
		_, err = f.Write(data)
		f.Close()
		if err != nil {
			log.Fatal(err)
		}
	} else if !errors.Is(err, os.ErrExist) {
		log.Fatal(err)
	}
	_, err = tx.Exec(ctx, `INSERT INTO tracks(title,artist,audio_url,duration_seconds) SELECT 'Демо-трек','MultiApp','/uploads/demo.wav',1 WHERE NOT EXISTS(SELECT 1 FROM tracks WHERE title='Демо-трек' AND artist='MultiApp')`)
	if err != nil {
		log.Fatal(err)
	}
	if err = tx.Commit(ctx); err != nil {
		log.Fatal(err)
	}
	log.Print("Demo users, news and one-second audio tone created.")
}
