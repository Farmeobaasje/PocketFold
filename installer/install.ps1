# Copies PocketFold to your own user folder and makes shortcuts. No administrator rights needed.
param([string]$Target = (Join-Path $env:LOCALAPPDATA 'PocketFold'), [switch]$NoStart)
$ErrorActionPreference = 'Stop'
$new = "$Target.new"; $old = "$Target.old"
try {
    Write-Host 'Installing PocketFold...'
    # Copy first, swap after: a failed copy leaves the installed version as it was.
    foreach ($dir in $new, $old) { if (Test-Path -LiteralPath $dir) { Remove-Item -LiteralPath $dir -Recurse -Force } }
    Copy-Item -LiteralPath $PSScriptRoot -Destination $new -Recurse
    Get-ChildItem -LiteralPath $new -Recurse -File | Unblock-File
    # Stop a running PocketFold; Windows keeps its files locked otherwise.
    Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains((Join-Path $Target 'server.ps1')) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Start-Sleep 1 }
    if (Test-Path -LiteralPath $Target) { Move-Item -LiteralPath $Target -Destination $old }
    Move-Item -LiteralPath $new -Destination $Target
    if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Recurse -Force }

    $shell = New-Object -ComObject WScript.Shell
    foreach ($place in 'Desktop', 'Programs') {
        $link = $shell.CreateShortcut((Join-Path ([Environment]::GetFolderPath($place)) 'PocketFold.lnk'))
        $link.TargetPath = Join-Path $PSHOME 'powershell.exe'
        $link.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $Target 'server.ps1') + '"'
        $link.WorkingDirectory = $Target
        $link.IconLocation = Join-Path $Target 'pocketfold.ico'
        $link.WindowStyle = 7
        $link.Save()
    }
    Write-Host 'Done. PocketFold is on your desktop and in the Start menu.'
}
catch {
    if ((Test-Path -LiteralPath $old) -and -not (Test-Path -LiteralPath $Target)) { Move-Item -LiteralPath $old -Destination $Target }
    Write-Host "Installing failed: $($_.Exception.Message)"
    Write-Host 'Close all PocketFold windows, then try again.'
    exit 1
}
if (-not $NoStart) { Start-Process (Join-Path ([Environment]::GetFolderPath('Desktop')) 'PocketFold.lnk') }
