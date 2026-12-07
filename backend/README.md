# MultiApp backend

Go HTTP API и PostgreSQL. Реализованы health checks и авторизация.

Реализованы также профили и подписки, лента и взаимодействия, диалоги с WebSocket, музыка и плейлисты, видео, изображения и доски, новости, поиск, уведомления и загрузка файлов. Полный актуальный порядок запуска и контракт маршрутов: [API.md](API.md). Для новой базы используйте `go run ./cmd/migrate`.

## Запуск

Короткий запуск в PowerShell: заполните `.env` по образцу `.env.example`, затем выполните `./run.ps1` из папки backend. Скрипт сам прочитает настройки; таблицы и данные он не изменяет. Проверка настроек без запуска: `./run.ps1 -Check`.

Создайте пустую базу multiapp в PostgreSQL. Из каталога backend примените миграции:

```powershell
$env:DATABASE_URL='postgres://postgres:postgres@localhost:5432/multiapp?sslmode=disable'
$env:JWT_SECRET='local-development-secret-at-least-32-bytes'
go run ./cmd/migrate
go run ./cmd/server
```

Сервер читает окружение процесса. Файл .env автоматически не загружается. Остальные параметры указаны в .env.example. При HTTPS включите COOKIE_SECURE=true. Для публичного размещения нужны HTTPS и ограничение частоты запросов авторизации на reverse proxy.

## API

- POST /api/auth/register — phone, email, username, displayName, birthDate (YYYY-MM-DD), password, passwordConfirm.
- POST /api/auth/login — login (email или username), password.
- POST /api/auth/refresh — refresh_token из HttpOnly cookie; ротирует токен.
- POST /api/auth/logout — отзывает refresh token текущей сессии.
- GET /api/users/me — заголовок Authorization: Bearer ACCESS_TOKEN.

Регистрация, вход и refresh возвращают user и accessToken. User содержит id, email, username, displayName, avatar, bio. Ошибки возвращают JSON с полем message. Access JWT по умолчанию живёт 15 минут, в том числе после выхода.

Пароли хешируются bcrypt. Refresh token содержит случайные 32 байта, в БД сохраняется его SHA-256. Регистрация и refresh выполняются в транзакциях. Frontend подключён к API с восстановлением сессии и обновлением токена.

## Проверка

```powershell
go test ./...
go vet ./...
```

Unit-тесты проверяют JWT, refresh token и валидацию регистрации. При заданном TEST_DATABASE_URL также выполняется интеграционный тест на PostgreSQL; инструкции в API.md.
