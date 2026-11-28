<?php
declare(strict_types=1);
require_once __DIR__ . '/brand.php';

$b = nwd_brand();
$page_title = $page_title ?? ('Tinnitus Tone Lab | ' . $b['name']);
$page_desc  = $page_desc ?? ('Free tinnitus sound tool from ' . $b['name'] . '. Match your tinnitus pitch, try masking sounds, run a blind A/B test and see which sounds ease it. Works in your browser. Nothing leaves your device.');
$page_path  = $page_path ?? '/';
$body_class = $body_class ?? '';
$meta_robots = $meta_robots ?? 'index,follow';
$canonical  = nwd_url($b['key'], $page_path);
?><!doctype html>
<html lang="<?= e($b['lang']) ?>" data-brand="<?= e($b['key']) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="<?= e($meta_robots) ?>">
<title><?= e($page_title) ?></title>
<meta name="description" content="<?= e($page_desc) ?>">
<link rel="canonical" href="<?= e($canonical) ?>">
<?php foreach (NWD_BRANDS as $k => $x): ?>
<link rel="alternate" hreflang="<?= e($x['lang']) ?>" href="<?= e(nwd_url($k, $page_path)) ?>">
<?php endforeach; ?>
<link rel="alternate" hreflang="x-default" href="<?= e(nwd_url('us', $page_path)) ?>">
<meta property="og:title" content="<?= e($page_title) ?>">
<meta property="og:description" content="<?= e($page_desc) ?>">
<meta property="og:url" content="<?= e($canonical) ?>">
<meta property="og:locale" content="<?= e(str_replace('-', '_', $b['lang'])) ?>">
<meta name="theme-color" content="<?= $b['key'] === 'nz' ? '#06171f' : '#0f172a' ?>">
<link rel="stylesheet" href="/assets/css/styles.css?v=3">
</head>
<body<?= $body_class ? ' class="' . e($body_class) . '"' : '' ?>>
<a href="#main" class="skip-link">Skip to main content</a>
<div class="wrap">
<header class="site">
  <a class="brandline" href="/">
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5"/><path d="M3 12h3l2-5 3 10 3-8 2 3h5" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span><?= e($b['name']) ?><?= $b['key'] === 'nz' ? ' &middot; Aotearoa' : '' ?></span>
  </a>
</header>
