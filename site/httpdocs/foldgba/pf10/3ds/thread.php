<?php
// PocketFold 10.12. Serves the 3DS engine for its threads with the isolation header that pthread workers need.
header('Content-Type: text/javascript; charset=utf-8');
header('Cross-Origin-Embedder-Policy: require-corp');
header('Cross-Origin-Resource-Policy: same-origin');
header('Cache-Control: no-cache');
readfile(__DIR__.'/gaemboy3ds.js');
