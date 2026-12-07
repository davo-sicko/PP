package migrations

import "embed"

// Files contains versioned SQL migrations shipped with the application.
//
//go:embed *.sql
var Files embed.FS
