<?php
header('Content-Type: text/javascript; charset=utf-8');
header('Cross-Origin-Embedder-Policy: require-corp');
readfile(__DIR__.'/vita3k_web_jit_mt.js');
