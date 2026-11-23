<?php
declare(strict_types=1);
require_once __DIR__ . '/includes/brand.php';
$b = nwd_brand();
$page_title = $b['name'] . ' | Neurowellness tools';
$page_desc  = $b['name'] . ': free browser tools and plain-language notes for neurowellness, starting with tinnitus. Nothing leaves your device.';
$page_path  = '/';
$body_class = 'page';
include __DIR__ . '/includes/head.php';
?>
<main id="main" class="hub">
<section class="card info">
  <h1><?= e($b['name']) ?></h1>
  <p class="lead"><?php if ($b['greeting']): ?><?= e($b['greeting']) ?> <?php endif; ?>Neurowellness is how your brain and nervous system handle sound, stress, sleep and attention.</p>
  <p>Here you find free tools that run in your browser, with short notes on how to use them safely. Your data stays on your device.</p>
</section>

<section class="card info">
  <a class="app-link" href="/tinnitus/">
    <h2>Tinnitus</h2>
    <p>Ringing, hissing or buzzing that only you hear. Learn what helps, and when to see <?= e($b['doctor']) ?>.</p>
  </a>
  <ul>
    <li><a href="/tinnitus/tinnitus_tonelab">Tinnitus Tone Lab</a>: find which sounds ease your tinnitus.</li>
  </ul>
</section>
</main>
<?php include __DIR__ . '/includes/footer.php'; ?>
