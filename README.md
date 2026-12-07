```markdown
# MultiApp

MultiApp is a full-stack social media learning project with a Go backend, PostgreSQL database, WebSocket real-time communication, and a React frontend.

## Technology Stack

### Backend

- Go
- Standard `net/http`
- PostgreSQL
- `pgx/v5` and `pgxpool`
- `gorilla/websocket`
- SQL migrations with Go `embed`

### Frontend

- React
- Vite
- Tailwind CSS
- React Router
- Zustand
- Axios
- Lucide React

## Features

- REST API built with Go
- PostgreSQL database and SQL migrations
- User profiles and social interactions
- Posts, comments and likes
- News and media content
- Tracks and playlists
- Video and image sections
- Chat history and unread messages
- Real-time messaging with WebSocket
- File uploads
- Backend and WebSocket tests

## Project Structure

```text
.
├── backend/
│   ├── cmd/
│   │   ├── migrate/       # Database migration runner
│   │   ├── seed/          # Demo data loader
│   │   └── server/        # Backend entry point
│   ├── internal/
│   │   ├── api/            # REST API and WebSocket handlers
│   │   └── auth/           # Authentication logic
│   ├── migrations/         # PostgreSQL migrations
│   ├── run.ps1             # Backend launcher
│   └── README.md
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── vite.config.*
│
└── README.md
```

## Requirements

- Go 1.27 or newer
- Node.js and npm
- PostgreSQL
- Git

## Database Setup

Create an empty PostgreSQL database, for example:

```text
SocialMedia
```

From the `backend` directory, configure the database connection:

```powershell
$env:DATABASE_URL="postgres://postgres:YOUR_PASSWORD@localhost:5432/SocialMedia?sslmode=disable"
$env:DEMO_PASSWORD="DemoPassword123!"
```

Apply the database migrations:

```powershell
go run ./cmd/migrate
```

Load demo data:

```powershell
go run ./cmd/seed
```

Do not commit `.env` files, passwords, JWT secrets or uploaded media files.

## Running the Backend

From the `backend` directory:

```powershell
.\run.ps1 -Check
.\run.ps1
```

The backend will be available at:

```text
http://localhost:8080
```

Health checks:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
Invoke-RestMethod http://localhost:8080/api/health/db
```

## Running the Frontend

From the `frontend` directory:

```powershell
npm install
npm run dev
```

The Vite development server will display the local URL in the terminal.

To create a production build:

```powershell
npm run build
```

## Testing

Run backend tests from the repository root:

```powershell
go -C backend test ./...
```

The test suite includes:

- authentication unit tests;
- API integration tests;
- PostgreSQL-related operations;
- WebSocket chat behavior.

## Git Workflow

The repository uses the following branches:

- `main` — stable project version;
- `develop` — integration branch;
- `feature/*` — separate feature development.

Feature branches are merged into `develop`. After testing the complete project, `develop` is merged into `main`.

## Security Notes

This project is configured for local development.

Before deployment:

- use HTTPS;
- configure a strong PostgreSQL password;
- use a secure JWT secret;
- keep secrets outside the repository;
- configure CORS carefully;
- add rate limiting;
- use external storage for large media files.

## License

This project was created for educational and practical training purposes.
```
