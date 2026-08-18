<?php
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if (strpos($uri, '/backend') !== false) {
    require_once __DIR__ . '/backend/index.php';
} else {
    $htmlFile = __DIR__ . '/index.html';
    if (file_exists($htmlFile)) {
        header('Content-Type: text/html; charset=utf-8');
        readfile($htmlFile);
    } else {
        echo '<h1>FPAS - Faculty Performance Appraisal System</h1>';
        echo '<p>Please access <a href="index.html">index.html</a></p>';
    }
}
