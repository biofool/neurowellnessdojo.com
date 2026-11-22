<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/brand.php';
header('Content-Type: application/xml; charset=utf-8');
$b = nwd_brand();
$pages = ['/' => '1.0', '/privacy.php' => '0.3'];
$mod = gmdate('Y-m-d', (int) filemtime(__DIR__ . '/index.php'));
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' . "\n";
foreach ($pages as $path => $prio) {
    echo "  <url>\n    <loc>" . e(nwd_url($b['key'], $path)) . "</loc>\n    <lastmod>$mod</lastmod>\n    <priority>$prio</priority>\n";
    foreach (NWD_BRANDS as $k => $x) {
        echo '    <xhtml:link rel="alternate" hreflang="' . e($x['lang']) . '" href="' . e(nwd_url($k, $path)) . "\"/>\n";
    }
    echo "  </url>\n";
}
echo "</urlset>\n";
