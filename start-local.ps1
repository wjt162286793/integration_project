# Run in PowerShell after installing each app's dependencies.
[CmdletBinding()]
param([string]$Backend = (Join-Path (Split-Path $PSScriptRoot -Parent) 'fastapi_server'))
$ErrorActionPreference = 'Stop'
$node = (Get-Command node.exe).Source
$python = Join-Path $Backend '.venv\Scripts\python.exe'
$logs = Join-Path $env:LOCALAPPDATA 'IntegrationProject\logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
function Test-ProjectEndpoint([string]$Address) {
    try {
        $r = Invoke-WebRequest -Uri $Address -UseBasicParsing -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}
function Start-ProjectService($Name, $Address, $Folder, $Program, $Arguments) {
    if (Test-ProjectEndpoint $Address) {
        Write-Output "$Name already listening at $Address"
        return
    }
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $log = Join-Path $logs "$Name-$stamp"
    $process = Start-Process -FilePath $Program -WorkingDirectory $Folder -ArgumentList $Arguments -WindowStyle Hidden -PassThru -RedirectStandardOutput "$log.out" -RedirectStandardError "$log.err"
    for ($i = 0; $i -lt 30; $i++) {
        if ($process.HasExited) { break }
        if (Test-ProjectEndpoint $Address) {
            Write-Output "$Name ready at $Address"
            return
        }
        Start-Sleep -Milliseconds 400
    }
    throw "Cannot start $Name. See $log.err"
}
$api = 'http://127.0.0.1:8051'
if (-not (Test-ProjectEndpoint "$api/openapi.json")) {
    Push-Location $Backend
    try {
        & $python -m app.migrate
        if ($LASTEXITCODE -ne 0) { throw 'Database migration failed' }
    } finally { Pop-Location }
}
Start-ProjectService 'api' "$api/openapi.json" $Backend $python @('-m','uvicorn','app.main:app','--host','127.0.0.1','--port','8051')
$ports = [ordered]@{exchange=9001;admin=9002;bigdata=9003;aisystem=9004;main=9000}
foreach ($name in $ports.Keys) {
    $folder = Join-Path $PSScriptRoot $name
    Start-ProjectService $name "http://localhost:$($ports[$name])/" $folder $node @('node_modules/vite/bin/vite.js','--host','localhost','--strictPort')
}
