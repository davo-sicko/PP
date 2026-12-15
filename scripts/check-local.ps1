$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$pgBin = 'C:\Program Files\PostgreSQL\18\bin'
$cluster = Join-Path $repo '.test-postgres'
$output = Join-Path $repo '.local-check'
New-Item -ItemType Directory -Force $output | Out-Null
$apiProcess = $null
$uiProcess = $null
$started = $false
$testDatabase = 'multiapp_ui_' + [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
Push-Location $repo
try {
  if (!(Test-Path $cluster)) { & "$pgBin\initdb.exe" -D $cluster -U multiapp_test -A trust --encoding=UTF8 --locale=C; if ($LASTEXITCODE) { throw 'initdb failed' } }
  & "$pgBin\pg_ctl.exe" -D $cluster -l (Join-Path $repo '.test-postgres.log') -o '-p 55432 -h 127.0.0.1' -w start
  if ($LASTEXITCODE) { throw 'Could not start isolated PostgreSQL' }
  $started = $true
  & "$pgBin\createdb.exe" -h 127.0.0.1 -p 55432 -U multiapp_test $testDatabase
  if ($LASTEXITCODE) { throw 'test database creation failed' }
  $env:DATABASE_URL = "postgres://multiapp_test@127.0.0.1:55432/${testDatabase}?sslmode=disable"
  $env:JWT_SECRET = 'isolated-local-check-secret-at-least-32-bytes'
  $env:DEMO_PASSWORD = 'IntegrationDemo123!'
  $env:APP_PORT = '18080'
  $env:FRONTEND_ORIGIN = 'http://localhost:15173'
  $env:VITE_API_URL = 'http://localhost:18080/api'
  $env:UPLOAD_DIR = Join-Path $output 'uploads'
  Push-Location (Join-Path $repo 'backend')
  try {
    go run ./cmd/migrate; if ($LASTEXITCODE) { throw 'migrate failed' }
    go run ./cmd/seed; if ($LASTEXITCODE) { throw 'seed failed' }
    go build -o (Join-Path $output 'backend.exe') ./cmd/server; if ($LASTEXITCODE) { throw 'backend build failed' }
  } finally { Pop-Location }
  $apiProcess = Start-Process -FilePath (Join-Path $output 'backend.exe') -WorkingDirectory $repo -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $output 'api.log') -RedirectStandardError (Join-Path $output 'api-error.log')
  $vite = Join-Path $repo 'frontend\node_modules\vite\bin\vite.js'
  $uiProcess = Start-Process -FilePath (Get-Command node).Source -ArgumentList @("`"$vite`"",'--host','localhost','--port','15173','--strictPort') -WorkingDirectory (Join-Path $repo 'frontend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $output 'ui.log') -RedirectStandardError (Join-Path $output 'ui-error.log')
  foreach ($url in @('http://localhost:18080/api/health','http://localhost:15173')) {
    $ready = $false
    for ($i=0; $i -lt 30; $i++) { try { Invoke-WebRequest $url -TimeoutSec 2 | Out-Null; $ready=$true; break } catch { Start-Sleep -Milliseconds 500 } }
    if (!$ready) { throw "Not ready: $url" }
  }
  node (Join-Path $repo 'frontend\scripts\smoke.cjs'); if ($LASTEXITCODE) { throw 'UI smoke test failed' }
} finally {
  if ($uiProcess -and !$uiProcess.HasExited) { Stop-Process -Id $uiProcess.Id }
  if ($apiProcess -and !$apiProcess.HasExited) { Stop-Process -Id $apiProcess.Id }
  if ($started) { & "$pgBin\dropdb.exe" -h 127.0.0.1 -p 55432 -U multiapp_test --if-exists --force $testDatabase; & "$pgBin\pg_ctl.exe" -D $cluster -m fast -w stop }
  Pop-Location
}
