param([switch]$Check)

$ErrorActionPreference = 'Stop'
$settingsPath = Join-Path $PSScriptRoot '.env'
if (!(Test-Path -LiteralPath $settingsPath)) {
    throw 'Create backend/.env using .env.example and set DATABASE_URL and JWT_SECRET.'
}

# Parse plain KEY=value settings without executing their contents.
$settings = @{}
foreach ($line in Get-Content -LiteralPath $settingsPath -Encoding UTF8) {
    $trimmed = $line.Trim()
    if (!$trimmed -or $trimmed.StartsWith('#')) { continue }
    if ($trimmed -notmatch '^([A-Z_][A-Z0-9_]*)\s*=(.*)$') {
        throw 'Invalid .env entry. Expected KEY=value.'
    }
    $key = $Matches[1]
    $value = $Matches[2].Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    $settings[$key] = $value
}
if (!$settings['DATABASE_URL']) { throw 'Set DATABASE_URL in backend/.env.' }
if ([System.Text.Encoding]::UTF8.GetByteCount([string]$settings['JWT_SECRET']) -lt 32) {
    throw 'JWT_SECRET in backend/.env must contain at least 32 bytes.'
}
if ($Check) { Write-Output 'Backend settings are valid.'; return }

$previous = @{}
Push-Location $PSScriptRoot
try {
    foreach ($key in $settings.Keys) {
        $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $settings[$key], 'Process')
    }
    go run ./cmd/server
    if ($LASTEXITCODE -ne 0) { throw 'Backend exited with an error. See the output above.' }
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
    }
    Pop-Location
}
