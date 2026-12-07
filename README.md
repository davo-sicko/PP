# MultiApp 🚀

MultiApp is a full-stack social media learning project with a Go backend, PostgreSQL database, WebSocket real-time communication, and a React frontend.

## Technology Stack 🛠️

### Backend

- Go
- Standard `net/http`
- PostgreSQL
- `pgx/v5` and `pgxpool`
- `gorilla/websocket`

### Frontend

- React
- Vite
- Tailwind CSS
- React Router
- Zustand

## Features ✨

- REST API built with Go
- PostgreSQL database and SQL migrations
- User profiles and social interactions
- Posts, comments and likes
- Tracks and playlists
- Real-time messaging with WebSocket
- File uploads

## Installation and Start ▶️

### Backend

```powershell
cd backend
.\run.ps1
```

Backend: `http://localhost:8080`

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

### Tests: `go -C backend test ./...`
