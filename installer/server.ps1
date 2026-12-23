# PocketFold on this PC: a small web server for http://localhost only. Works with the PowerShell that is part of Windows.
param([int]$Port = 8642, [switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$site = Join-Path $PSScriptRoot 'site'
$conf = Get-Content (Join-Path $PSScriptRoot 'local.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$base = '/' + $conf.base + '/'
$public = Join-Path $site ('httpdocs/' + $conf.base)
$private = Join-Path $site $conf.private
# Games and saves belong to this exact address, so the port never changes by itself.
$url = "http://localhost:$Port$base"

function Open-App { if (-not $NoBrowser) { Start-Process $url } }
function Send($res, [int]$code, [string]$type, [byte[]]$body, [bool]$head) {
    $res.StatusCode = $code
    $res.ContentType = $type
    $res.ContentLength64 = $body.Length
    if (-not $head) { $res.OutputStream.Write($body, 0, $body.Length) }
}
function Text([string]$s) { , [Text.Encoding]::UTF8.GetBytes($s) }

$server = New-Object Net.HttpListener
$server.Prefixes.Add("http://localhost:$Port/")
try { $server.Start() }
catch {
    $running = $false
    try { $running = (Invoke-WebRequest "http://localhost:$Port/pocketfold-local" -UseBasicParsing -TimeoutSec 5).Content -eq 'PocketFold' } catch {}
    if ($running) { Open-App; exit 0 }
    Write-Host "Port $Port is used by another program. Close that program and start PocketFold again."
    if (-not $NoBrowser) { Read-Host 'Press Enter to close' | Out-Null }
    exit 1
}
try { $Host.UI.RawUI.WindowTitle = 'PocketFold (close this window to stop)' } catch {}
Write-Host "PocketFold is running at $url"
Write-Host 'Keep this window open while you play. Close it to stop.'
Open-App

while ($server.IsListening) {
    # Waiting in short steps keeps Ctrl+C working.
    $wait = $server.GetContextAsync()
    while (-not $wait.AsyncWaitHandle.WaitOne(500)) {}
    $ctx = $wait.GetAwaiter().GetResult(); $req = $ctx.Request; $res = $ctx.Response
    try {
        $head = $req.HttpMethod -eq 'HEAD'
        $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath)
        $res.Headers['Cache-Control'] = 'no-cache'
        $res.Headers['X-Content-Type-Options'] = 'nosniff'
        $file = $null; $type = $null
        if ($path -eq '/pocketfold-local') { Send $res 200 'text/plain' (Text 'PocketFold') $head }
        elseif (-not $path.StartsWith($base)) { $res.Redirect($url) }
        elseif ($path -match '\.\.|\\|:') { Send $res 404 'text/plain' (Text 'Not found') $head }
        else {
            $name = $path.Substring($base.Length)
            if ($name -eq '' -or $name -eq 'index.php') { $file = Join-Path $private 'index.html' }
            elseif ($name -eq 'pf10/' -or $name -eq 'pf10/index.php') {
                $file = Join-Path $private 'player10.html'
                $res.Headers['Cross-Origin-Opener-Policy'] = 'same-origin'
                $res.Headers['Cross-Origin-Embedder-Policy'] = 'require-corp'
                $res.Headers['Referrer-Policy'] = 'no-referrer'
                $res.Headers['Content-Security-Policy'] = $conf.csp
            }
            elseif ($name -eq 'api.php') {
                $route = $req.QueryString['route']
                if ($route -eq 'file') {
                    $asked = [string]$req.QueryString['name']
                    if ($asked -match $conf.files) { $file = Join-Path $private $asked }
                }
                elseif ($route -eq 'page') { $file = Join-Path $private 'index.html' }
                else {
                    $answer = $conf.answers.PSObject.Properties[[string]$route]
                    $body = if ($answer) { $answer.Value } else { '{}' }
                    Send $res 200 'application/json; charset=utf-8' (Text $body) $head
                    continue
                }
            }
            else {
                $file = Join-Path $public $name
                if ($name.StartsWith('pf10/')) { $res.Headers['Cross-Origin-Resource-Policy'] = 'same-origin' }
                # These were PHP files; the package holds their output.
                if ($name.EndsWith('.php')) { $type = 'text/javascript; charset=utf-8'; $res.Headers['Cross-Origin-Embedder-Policy'] = 'require-corp' }
            }
            if ($file -and [IO.File]::Exists($file)) {
                if (-not $type) {
                    $known = $conf.types.PSObject.Properties[[IO.Path]::GetExtension($file).ToLowerInvariant()]
                    $type = if ($known) { $known.Value } else { 'application/octet-stream' }
                }
                Send $res 200 $type ([IO.File]::ReadAllBytes($file)) $head
            }
            else { Send $res 404 'text/plain' (Text 'Not found') $head }
        }
    }
    catch { Write-Host "Request failed: $($_.Exception.Message)" }
    finally { try { $res.Close() } catch {} }
}
