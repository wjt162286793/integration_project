[CmdletBinding()]
param([switch]$NoBuild, [switch]$InitOnly, [switch]$LocalAssets)
$ErrorActionPreference = 'Stop'
$originalMode = $env:FRONTEND_ASSETS
Push-Location $PSScriptRoot
try {
    docker info --format '{{.ServerVersion}}' | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Start Docker Desktop with Linux containers first.' }
    if (-not (Test-Path -LiteralPath '.env')) {
        $existing = docker volume ls --quiet --filter 'label=com.docker.compose.project=integration-platform'
        if ($LASTEXITCODE -ne 0 -or $existing) { throw 'Existing volumes detected. Restore the original .env before starting.' }
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $secrets = foreach ($name in 'DB_ROOT_SECRET','DB_APP_SECRET','CACHE_SECRET','LEGACY_SECRET','JWT_SECRET') {
                $bytes = New-Object byte[] 32
                $rng.GetBytes($bytes)
                "$name=$([BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant())"
            }
            Set-Content -LiteralPath '.env' -Value $secrets -Encoding Ascii
        } finally { $rng.Dispose() }
    }
    docker compose config --quiet
    if ($LASTEXITCODE -ne 0) { throw 'Invalid Docker Compose configuration.' }
    if ($InitOnly) { return }
    if ($LocalAssets -and -not $NoBuild) {
        foreach ($app in 'main','exchange','admin','bigdata','aisystem') {
            if (-not (Test-Path "$app/node_modules")) {
                npm.cmd --prefix $app ci --no-fund --no-audit
                if ($LASTEXITCODE -ne 0) { throw "Install failed for $app" }
            }
            npm.cmd --prefix $app run build
            if ($LASTEXITCODE -ne 0) { throw "Build failed for $app" }
        }
        node shared/verify-build.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Invalid compressed assets' }
        $env:FRONTEND_ASSETS = 'local'
    }
    $options = if ($NoBuild) { '--no-build' } else { '--build' }
    docker compose up -d $options --wait --wait-timeout 240
    if ($LASTEXITCODE -ne 0) { throw 'Deployment failed. Check docker compose ps -a and docker compose logs --tail 80.' }
    Write-Output 'Portal http://localhost:9100/   API http://127.0.0.1:8151/docs'
} finally {
    $env:FRONTEND_ASSETS = $originalMode
    Pop-Location
}
