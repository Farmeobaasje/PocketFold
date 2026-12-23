# Removes the program and its shortcuts. Games and saves are in your browser and stay there.
param([string]$Target = (Join-Path $env:LOCALAPPDATA 'PocketFold'))
$ErrorActionPreference = 'Stop'
try {
    # Stop a running PocketFold; Windows keeps its files locked otherwise.
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains((Join-Path $Target 'server.ps1')) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Start-Sleep 1 }
    foreach ($place in 'Desktop', 'Programs') {
        $link = Join-Path ([Environment]::GetFolderPath($place)) 'PocketFold.lnk'
        if (Test-Path -LiteralPath $link) { Remove-Item -LiteralPath $link }
    }
    if (Test-Path -LiteralPath $Target) { Remove-Item -LiteralPath $Target -Recurse -Force }
    Write-Host 'PocketFold is removed. Games and saves in your browser are still there.'
}
catch { Write-Host "Removing failed: $($_.Exception.Message)"; exit 1 }
