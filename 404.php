<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/brand.php';
http_response_code(404);
$b = nwd_brand();
$page_title = 'Page not found | ' . $b['name'];
$page_path  = '/';
$body_class = 'page';
$meta_robots = 'noindex,follow';
include __DIR__ . '/includes/head.php';
?>
<main id="main">
<section class="card info">
  <h1 style="font-size:21px">Page not found</h1>
  <p>This page is not here. The old referral pages have closed.</p>
  <p><a class="btn primary" style="display:inline-flex;align-items:center;text-decoration:none" href="/tinnitus/tinnitus_tonelab">Open the Tinnitus Tone Lab</a></p>
</section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
