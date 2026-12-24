<?php
declare(strict_types=1);
// PHP 8.0+. The private directory must be a sibling of httpdocs.
ini_set('display_errors', '0');
umask(0077);
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

class ApiError extends RuntimeException {}
function fail(int $status, string $message): void { throw new ApiError($message, $status); }
function respond(int $status, $value): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
}
function readBody(int $limit): string {
    if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > $limit) fail(413, 'Dit bestand is te groot.');
    $input = fopen('php://input', 'rb');
    if ($input === false) fail(400, 'Kan de aanvraag niet lezen.');
    $raw = stream_get_contents($input, $limit + 1);
    fclose($input);
    if ($raw === false) fail(400, 'Kan de aanvraag niet lezen.');
    if (strlen($raw) > $limit) fail(413, 'Dit bestand is te groot.');
    return $raw;
}
function jsonBody(string $raw): array {
    if (!preg_match('~^application/json(?:\s*;|$)~i', $_SERVER['CONTENT_TYPE'] ?? '')) fail(415, 'Verkeerd formaat.');
    try { $value = json_decode($raw, true, 32, JSON_THROW_ON_ERROR); }
    catch (JsonException $e) { fail(400, 'Verkeerd formaat.'); }
    if (!is_array($value)) fail(400, 'Verkeerd formaat.');
    return $value;
}
function writeAtomic(string $path, string $data): void {
    $tmp = tempnam(dirname($path), '.tmp-');
    if ($tmp === false) throw new RuntimeException('Cannot create temporary file');
    try {
        chmod($tmp, 0600);
        if (file_put_contents($tmp, $data) !== strlen($data) || !rename($tmp, $path)) throw new RuntimeException('Cannot save private data');
    } finally { if (is_file($tmp)) unlink($tmp); }
}
function cookieToken(string $value, int $seconds): void {
    // HTTPS-only cookie, limited to this application.
    $path = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/').'/';
    setcookie('pocketfold_admin', $value, ['expires' => time()+$seconds, 'path' => $path, 'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
}
function passwordInput($value): string {
    if (!is_string($value) || strlen($value) > 800 || !preg_match('//u', $value)) fail(400, 'Ongeldig wachtwoord.');
    return $value;
}
function passwordMaterial(string $pw): string {
    return base64_encode(hash('sha384', "FoldGBA-password-v1\0".$pw, true));
}
function newPassword($value): string {
    $pw = passwordInput($value);
    $len = preg_match_all('/./us', $pw);
    if ($len < 10 || $len > 200) fail(400, 'Kies een wachtwoord van 10 tot 200 tekens.');
    return password_hash(passwordMaterial($pw), PASSWORD_DEFAULT);
}
function matches($value, $hash): bool {
    return is_string($value) && strlen($value) <= 800 && is_string($hash) && password_verify(passwordMaterial($value), $hash);
}
function fieldText($value, int $max, string $label): string {
    if (!is_string($value)) fail(400, $label.': ongeldige tekst.');
    $value = trim($value);
    $len = preg_match_all('/./us', $value);
    if (!$len || $len > $max) fail(400, "$label: vul 1 tot $max tekens in.");
    return $value;
}
function establish(array &$state): void {
    $token = bin2hex(random_bytes(32));
    $state['sessions'][hash('sha256', $token)] = time()+43200;
    cookieToken($token, 43200);
}
function attempt(array &$state, string $ip): void {
    // Cap persistent rate-limit data, counting attempts even when requests fail.
    if (!isset($state['tries'][$ip]) && count($state['tries']) >= 2048) fail(429, 'Te veel pogingen. Wacht een kwartier.');
    $item = $state['tries'][$ip] ?? ['n'=>0,'until'=>time()+900];
    if ($item['n'] >= 5) fail(429, 'Te veel pogingen. Wacht een kwartier.');
    $item['n']++;
    $state['tries'][$ip] = $item;
}
// Bezoekersteller. Bewaart per dag alleen aantallen. Om iemand die dag niet dubbel te tellen staat er
// tot de volgende dag een versleutelde code in stats.json, met een sleutel die elke dag vervalt.
const PAGES = ['gba','gb','gbc','nes','snes','nds','3ds','psp','vita','lab'];
function readStats(string $dir): array {
    $file = $dir.'/stats.json';
    $empty = ['since'=>null, 'total'=>['visitors'=>0,'opens'=>0], 'days'=>[], 'today'=>['date'=>'','salt'=>'','seen'=>[]]];
    return is_file($file) ? json_decode(file_get_contents($file), true, 32, JSON_THROW_ON_ERROR) + $empty : $empty;
}
function today(): string { return (new DateTime('now', new DateTimeZone('Europe/Amsterdam')))->format('Y-m-d'); }
function countVisit(string $dir, string $page): void {
    $agent = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
    if ($agent === '' || preg_match('/bot|crawl|spider|slurp|preview|headless|facebookexternalhit|curl|wget|python/i', $agent)) return;
    $lock = fopen($dir.'/stats.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('Cannot lock stats');
    try {
        $stats = readStats($dir); $date = today();
        if ($stats['today']['date'] !== $date) $stats['today'] = ['date'=>$date, 'salt'=>bin2hex(random_bytes(32)), 'seen'=>[]];
        $code = fn(string $text) => substr(hash_hmac('sha256', $text, $stats['today']['salt']), 0, 20);
        $ip = $code('ip '.($_SERVER['REMOTE_ADDR'] ?? '')); $device = $code('ua '.$agent);
        $item = $stats['today']['seen'][$ip] ?? ['n'=>0, 'devices'=>[]];
        // Grenzen, zodat iemand de teller niet eindeloos kan opjagen en het bestand klein blijft.
        if ($item['n'] >= 500 || (!$item['n'] && count($stats['today']['seen']) >= 20000)) return;
        $new = !in_array($device, $item['devices'], true) && count($item['devices']) < 10;
        $item['n']++; if ($new) $item['devices'][] = $device;
        $stats['today']['seen'][$ip] = $item;
        $day = $stats['days'][$date] ?? ['visitors'=>0, 'opens'=>0, 'pages'=>[]];
        $day['opens']++; $stats['total']['opens']++;
        if ($new) { $day['visitors']++; $stats['total']['visitors']++; }
        $day['pages'][$page] = ($day['pages'][$page] ?? 0) + 1;
        $stats['days'][$date] = $day; $stats['since'] ??= $date;
        ksort($stats['days']); $stats['days'] = array_slice($stats['days'], -400, null, true);
        writeAtomic($dir.'/stats.json', json_encode($stats, JSON_THROW_ON_ERROR));
    } finally { flock($lock, LOCK_UN); fclose($lock); }
}
$dir = dirname(__DIR__, 2).'/foldgba-private';
$stateFile = $dir.'/state.json';
$lock = null; $state = null; $before = null;
$status = 200; $out = null; $image = null;
try {
    if (!is_dir($dir) || !is_readable($dir) || !is_writable($dir)) fail(503, 'De privémap van PocketFold ontbreekt of is niet schrijfbaar.');
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if ($method === 'HEAD') $method = 'GET'; // sommige linkvoorbeelden vragen eerst alleen de kop op
    $route = defined('FOLD_PAGE') ? 'page' : (defined('FOLD_ADMIN') ? 'admin' : ($_GET['route'] ?? ''));
    if (!is_string($route)) fail(400, 'Ongeldige aanvraag.');
    if ($method === 'POST') {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $host = $_SERVER['HTTP_HOST'] ?? '';
        // http mag alleen als de site op dezelfde computer draait.
        $local = preg_match('/^(?:localhost|127[.]0[.]0[.]1)(?::\d+)?$/D', $host) && $origin === 'http://'.$host;
        if ($origin !== 'https://'.$host && !$local) fail(403, 'Deze aanvraag komt niet van deze site.');
    }
    // Read the body before taking the lock: a slow sender must not hold up every other request.
    $body = $method === 'POST' ? readBody($route === 'admin/skin' ? 4194304 : 16384) : '';
    // Alleen het beheer wijzigt state.json. Bezoekers lezen zonder slot, zodat ze niet op elkaar wachten.
    if ($method === 'POST' && $route !== 'visit') {
        $lock = fopen($dir.'/state.lock', 'c');
        if (!$lock || !flock($lock, LOCK_EX)) throw new RuntimeException('Cannot lock state');
    }
    $state = is_file($stateFile) ? json_decode(file_get_contents($stateFile), true, 32, JSON_THROW_ON_ERROR) : [
        'password'=>null, 'sessions'=>[], 'tries'=>[],
        'site'=>['title'=>'PocketFold','tagline'=>'Jouw GBA-games. Klap open en speel.','defaults'=>[], 'skin'=>null]
    ];
    $before = $state;
    $now = time();
    $state['sessions'] = array_filter($state['sessions'], fn($expiry) => $expiry > $now);
    $state['tries'] = array_filter($state['tries'], fn($v) => $v['until'] > $now);
    $token = $_COOKIE['pocketfold_admin'] ?? '';
    $key = is_string($token) && preg_match('/^[a-f0-9]{64}$/D', $token) ? hash('sha256', $token) : '';
    $logged = $key !== '' && isset($state['sessions'][$key]);
    $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $request = "$method $route";
    // Alles wat hier niet staat, vraagt om een inlog.
    $public = ['GET page','GET file','GET site','GET skin','POST visit','GET admin','GET admin/status','POST admin/setup','POST admin/login','POST admin/logout'];
    if (!$logged && !in_array($request, $public, true)) fail(401, 'Log eerst in.');
    switch ($request) {
        case 'GET page':
            $file = $dir.'/app-v8/index.html';
            $mime = 'text/html; charset=utf-8';
            break;
        case 'GET admin':
            $file = $dir.'/app-v8/'.($logged ? 'admin.html' : 'login.html');
            $mime = 'text/html; charset=utf-8';
            // De pagina staat in admin/, maar gebruikt de bestanden van de map erboven.
            $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'], 2)), '/').'/';
            break;
        case 'POST visit':
            $d = jsonBody($body);
            if (!in_array($d['page'] ?? null, PAGES, true)) fail(400, 'Ongeldige aanvraag.');
            // Wie als beheerder is ingelogd, telt niet mee.
            if (!$logged) countVisit($dir, $d['page']);
            $out = (object)[]; break;
        case 'GET admin/stats':
            $stats = readStats($dir);
            $out = ['date'=>today(), 'since'=>$stats['since'], 'total'=>$stats['total'], 'days'=>(object)$stats['days']]; break;
        case 'GET file':
            $name = $_GET['name'] ?? '';
            if (!is_string($name) || !preg_match('~^(?:(?:src|vendor)/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*(?:[.][a-zA-Z0-9_-]+)*|test-rom[.]gba|FONT-LICENSES[.]txt)$~D',$name)) fail(404,'Niet gevonden.');
            $file=$dir.'/app-v8/'.$name;
            // Bestanden in foldgba-private/eigen/ ziet alleen de ingelogde beheerder, bijvoorbeeld skins voor eigen gebruik.
            if ($logged && is_file($dir.'/eigen/'.$name)) $file=$dir.'/eigen/'.$name;
            $mime=['mjs'=>'application/javascript','js'=>'application/javascript','css'=>'text/css','webp'=>'image/webp','woff2'=>'font/woff2','json'=>'application/json','txt'=>'text/plain','data'=>'application/octet-stream','gba'=>'application/octet-stream',''=>'text/plain'][pathinfo($name,PATHINFO_EXTENSION)] ?? 'application/octet-stream';
            break;
        case 'GET site':
            $out = $state['site']; break;
        case 'GET admin/status':
            $out = ['setup'=>!$state['password'], 'loggedIn'=>$logged, 'version'=>8, 'ready'=>is_readable($dir.'/app-v8/index.html') && is_readable($dir.'/app-v8/login.html') && ($state['password'] || is_readable($dir.'/setup-code.txt'))]; break;
        case 'POST admin/setup':
            if ($state['password']) fail(409, 'Er is al een wachtwoord.');
            attempt($state, $ip); $d = jsonBody($body);
            $code = is_file($dir.'/setup-code.txt') ? trim(file_get_contents($dir.'/setup-code.txt')) : '';
            $submitted = $d['code'] ?? null;
            if ($code === '' || !is_string($submitted) || !hash_equals($code, strtoupper(trim($submitted)))) fail(403, 'De installatiecode klopt niet.');
            $state['password'] = newPassword($d['password'] ?? null);
            unset($state['tries'][$ip]); establish($state); $out = (object)[]; break;
        case 'POST admin/login':
            if (!$state['password']) fail(409, 'Maak eerst een wachtwoord.');
            attempt($state,$ip); $d = jsonBody($body);
            if (!matches($d['password'] ?? null, $state['password'])) fail(401, 'Het wachtwoord klopt niet.');
            unset($state['tries'][$ip]); if ($logged) unset($state['sessions'][$key]);
            establish($state); $out = (object)[]; break;
        case 'POST admin/logout':
            if ($logged) unset($state['sessions'][$key]);
            cookieToken('', -3600); $out = (object)[]; break;
        case 'POST admin/password':
            attempt($state,$ip); $d = jsonBody($body);
            if (!matches($d['current'] ?? null, $state['password'])) fail(403, 'Je huidige wachtwoord klopt niet.');
            $state['password'] = newPassword($d['password'] ?? null);
            $state['sessions'] = []; unset($state['tries'][$ip]);
            establish($state); $out = (object)[]; break;
        case 'POST admin/site':
            $d = jsonBody($body); $defaults = [];
            $choices = ['skin'=>['blue','purple','red','white','black','chibi','anime','chibired','cosmic','dark','umbreon','venusaur','charizap','gengar','mewtodragonite','dragonball','naruto','pfblastoise','pfcharizard','pfgarchomp','pfgreninja','pflucario','pflugia','pfmewtwo','pfpikachu','pfrayquaza','pfvenusaur','custom'],'filter'=>['crisp','lcd','crt','smooth'],'haptics'=>['off','light','medium','strong'],'buttonSize'=>['S','M','L'],'colors'=>[true,false]];
            foreach ($choices as $k=>$allowed) if (in_array($d['defaults'][$k] ?? null, $allowed, true)) $defaults[$k]=$d['defaults'][$k];
            if (($defaults['skin'] ?? null) === 'custom' && !$state['site']['skin']) unset($defaults['skin']);
            $title = fieldText($d['title'] ?? null,24,'Naam');
            $tagline = fieldText($d['tagline'] ?? null,80,'Ondertitel');
            $state['site']['title']=$title; $state['site']['tagline']=$tagline; $state['site']['defaults']=$defaults;
            $out = $state['site']; break;
        case 'POST admin/skin':
            $raw=$body;
            $info=@getimagesizefromstring($raw);
            $type=$info['mime'] ?? '';
            if (!in_array($type,['image/png','image/jpeg','image/webp'],true) || $info[0]>8192 || $info[1]>8192) fail(400,'Kies een geldige PNG-, JPG- of WebP-afbeelding.');
            if (!in_array([$info[0],$info[1]], [[900,926],[1800,1852]], true)) fail(400,'Gebruik 900 × 926 of 1800 × 1852 px.');
            $layout=$_GET['layout'] ?? 'classic';
            if (!in_array($layout,['wide','classic'],true)) fail(400,'Kies een geldige schermindeling.');
            $version=substr(hash('sha256',$raw),0,24);
            writeAtomic($dir.'/skin-'.$version, $raw);
            $state['site']['skin']=['type'=>$type,'v'=>$version,'wide'=>$layout==='wide'];
            if (($_GET['default'] ?? '1')==='1') $state['site']['defaults']['skin']='custom';
            $out=$state['site']; break;
        case 'POST admin/skin/reset':
            $state['site']['skin']=null;
            if (($state['site']['defaults']['skin'] ?? null)==='custom') unset($state['site']['defaults']['skin']);
            $out=$state['site']; break;
        case 'GET skin':
            $meta=$state['site']['skin'];
            if (!$meta) fail(404,'Niet gevonden.');
            $version=$meta['v'] ?? '';
            if (!preg_match('/^[a-f0-9]{24}$/D',$version)) throw new RuntimeException('Invalid skin metadata');
            $raw=file_get_contents($dir.'/skin-'.$version);
            if ($raw===false) throw new RuntimeException('Skin missing');
            $image=[$meta['type'],$raw]; break;
        default: fail(404, 'Niet gevonden.');
    }
} catch (ApiError $e) {
    $status=$e->getCode(); $out=['error'=>$e->getMessage()];
} catch (Throwable $e) {
    error_log('PocketFold: '.$e->getMessage()); $status=500; $out=['error'=>'Er ging iets mis op de server.']; $state=null;
} finally {
    if (is_resource($lock)) {
        try {
            if ($state !== null && $state !== $before) {
                writeAtomic($stateFile,json_encode($state,JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
                // After a successful commit keep only the current custom skin.
                $keep=$state['site']['skin']['v'] ?? '';
                foreach (glob($dir.'/skin-*') ?: [] as $old) if (basename($old) !== 'skin-'.$keep && preg_match('/^skin-[a-f0-9]{24}$/D',basename($old))) @unlink($old);
            }
        } catch (Throwable $e) {
            error_log('PocketFold save: '.$e->getMessage()); $status=500; $image=null; $out=['error'=>'Instellingen konden niet worden opgeslagen.'];
            header_remove('Set-Cookie');
        }
        flock($lock,LOCK_UN); fclose($lock);
    }
}
if (isset($file) && $status === 200) {
    if(!is_file($file) || !is_readable($file)){respond(404,['error'=>'Bestand niet gevonden.']);exit;}
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header("Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    header('Content-Type: '.$mime);
    if (isset($base)) {
        echo str_replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="'.htmlspecialchars($base, ENT_QUOTES).'">', file_get_contents($file));
        exit;
    }
    // De browser vraagt elke keer of er iets nieuws is, en haalt alleen gewijzigde bestanden opnieuw op.
    $tag = filemtime($file).'-'.filesize($file);
    header('Cache-Control: no-cache');
    header('ETag: "'.$tag.'"');
    if (str_contains($_SERVER['HTTP_IF_NONE_MATCH'] ?? '', $tag)) { http_response_code(304); exit; }
    if (pathinfo($file, PATHINFO_EXTENSION) === 'zip') header('Content-Length: '.filesize($file));
    readfile($file); exit;
}
if ($image !== null && $status === 200) { header('Content-Type: '.$image[0]); echo $image[1]; }
else {
    // JS expects defaults to be an object, also when empty.
    if (is_array($out) && array_key_exists('defaults',$out)) $out['defaults']=(object)$out['defaults'];
    respond($status,$out);
}
