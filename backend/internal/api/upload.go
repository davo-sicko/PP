package api

import (
	"crypto/rand"
	"encoding/hex"
	"io"
	"net/http"
	"os"
	"path/filepath"
)

func (a *API) upload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 100<<20)
	if err := r.ParseMultipartForm(1 << 20); err != nil {
		problem(w, 400, "Файл превышает лимит 100 MiB или повреждён")
		return
	}
	defer r.MultipartForm.RemoveAll()
	f, _, err := r.FormFile("file")
	if err != nil {
		problem(w, 400, "Нужно поле file")
		return
	}
	defer f.Close()
	prefix := make([]byte, 512)
	n, err := f.Read(prefix)
	if err != nil && err != io.EOF {
		problem(w, 400, "Ошибка чтения")
		return
	}
	mime := http.DetectContentType(prefix[:n])
	extensions := map[string]string{"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif", "video/mp4": ".mp4", "video/webm": ".webm", "audio/mpeg": ".mp3", "audio/wave": ".wav", "audio/ogg": ".ogg", "application/ogg": ".ogg"}
	ext, ok := extensions[mime]
	if !ok {
		problem(w, 400, "Поддерживаются JPEG, PNG, WebP, GIF, MP4, WebM, MP3, WAV, OGG")
		return
	}
	b := make([]byte, 16)
	if _, err = rand.Read(b); err != nil {
		dbError(w, err)
		return
	}
	name := hex.EncodeToString(b) + ext
	if err = os.MkdirAll(a.UploadDir, 0700); err != nil {
		dbError(w, err)
		return
	}
	path := filepath.Join(a.UploadDir, name)
	out, err := os.OpenFile(path, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if err != nil {
		dbError(w, err)
		return
	}
	success := false
	defer func() {
		out.Close()
		if !success {
			os.Remove(path)
		}
	}()
	if _, err = out.Write(prefix[:n]); err == nil {
		_, err = io.Copy(out, f)
	}
	if err != nil {
		dbError(w, err)
		return
	}
	if err = out.Close(); err != nil {
		dbError(w, err)
		return
	}
	success = true
	write(w, 201, map[string]string{"url": "/uploads/" + name, "mimeType": mime})
}
