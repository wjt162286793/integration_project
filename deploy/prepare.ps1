# Run in Windows PowerShell. This script never connects to either server.
[CmdletBinding()]
param([Parameter(Mandatory)][ValidateSet('beijing','virginia')][string]$Region)
$ErrorActionPreference = 'Stop'
$base = Join-Path $HOME ".ssh\integration-ci\$Region"
$upload = Join-Path $base 'upload'
New-Item -ItemType Directory -Force -Path $upload | Out-Null
foreach ($service in 'web','api') {
    $path = Join-Path $base $service
    if (!(Test-Path -LiteralPath $path)) {
        $info = [System.Diagnostics.ProcessStartInfo]::new()
        $info.FileName = (Get-Command ssh-keygen.exe -CommandType Application).Source
        $info.UseShellExecute = $false
        $info.CreateNoWindow = $true
        $info.Arguments = '-q -t ed25519 -N "" -C "integration-' + $Region + '-' + $service + '" -f "' + $path + '"'
        $proc = [System.Diagnostics.Process]::Start($info)
        $proc.WaitForExit()
        if ($proc.ExitCode -ne 0) { throw "ssh-keygen failed for $service" }
    }
    if (!(Test-Path -LiteralPath "$path.pub")) { throw "Missing public key: $path.pub" }
    Copy-Item -LiteralPath "$path.pub" -Destination $upload
}
foreach ($file in 'receiver.py','install.py','virginia.yml') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $upload
}
Write-Host "Only upload the contents of: $upload"
Write-Host "Private keys (do not upload to the server or commit): $base\web and $base\api"
