<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/brand.php';
header('Content-Type: text/plain; charset=utf-8');
$b = nwd_brand();
echo "User-agent: *\nAllow: /\n\nSitemap: " . nwd_url($b['key'], '/sitemap.xml') . "\n";
