<?php
declare(strict_types=1);
if ($_SERVER['REQUEST_METHOD'] !== 'GET') { http_response_code(405); exit; }
$_GET = ['route' => 'admin/status'];
ob_start();
require dirname(__DIR__).'/api.php';
$auth = json_decode(ob_get_clean(), true);
if (empty($auth['loggedIn'])) { header('Location: ../index.php', true, 303); exit; }
header('Content-Type: text/html; charset=utf-8');
header('Cross-Origin-Opener-Policy: same-origin');
header('Cross-Origin-Embedder-Policy: require-corp');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'self'; connect-src 'self' blob: data:; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
readfile(dirname(__DIR__,3).'/foldgba-private/app-v8/player10.html');
