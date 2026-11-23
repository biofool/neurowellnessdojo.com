<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/brand.php';
$b = nwd_brand();
$page_title = 'Privacy | ' . $b['name'];
$page_desc  = 'How the ' . $b['name'] . ' Tinnitus Tone Lab handles your data: it stays on your device.';
$page_path  = '/privacy.php';
$body_class = 'page';
include __DIR__ . '/includes/head.php';
?>
<main id="main">
<section class="card info">
  <h1 style="font-size:21px">Privacy</h1>
  <p>The Tinnitus Tone Lab runs in your browser. It makes every sound on your device.</p>
  <h2>What we store</h2>
  <ul>
    <li>Your saved pitch, ratings, volume settings and log are kept in your browser's local storage on this device.</li>
    <li>We do not receive them. We have no account system, no forms and no analytics on this site.</li>
    <li>"Clear all" on the Results tab deletes the log. Clearing your browser's site data deletes everything.</li>
  </ul>
  <h2>What our web host sees</h2>
  <p>Like any website, our host keeps standard server logs (IP address, page requested, time, browser type) for security and troubleshooting. We do not use these logs to identify you.</p>
<?php if ($b['privacy_law']): ?>
  <p><?= e($b['privacy_law']) ?></p>
<?php endif; ?>
  <p><a href="/tinnitus/tinnitus_tonelab">Back to the Tone Lab</a></p>
</section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
