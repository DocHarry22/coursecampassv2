<?php
declare(strict_types=1);
// Temporary gateway to the maintained application. No credentials or data are proxied.
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
if ($method !== 'GET' && $method !== 'HEAD') {
    header('Allow: GET, HEAD');
    http_response_code(405);
    exit('Use the API on the CourseCompass application origin.');
}
$uri = $_SERVER['REQUEST_URI'] ?? '/';
if (!is_string($uri) || !str_starts_with($uri, '/') || str_starts_with($uri, '//') || preg_match('/[\r\n]/', $uri)) {
    $uri = '/';
}
header('Location: https://coursecompass-sa.thletsholo2.chatgpt.site' . $uri, true, 302);
exit;
