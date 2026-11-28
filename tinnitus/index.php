<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/brand.php';
$b = nwd_brand();
$page_title = 'Tinnitus: sound tools and when to get help | ' . $b['name'];
$page_desc  = 'Tinnitus is ringing, hissing or buzzing that only you hear. Try the free Tinnitus Tone Lab to find which sounds ease it, and learn when to see ' . $b['doctor'] . '.';
$page_path  = '/tinnitus/';
$body_class = 'page';
include __DIR__ . '/../includes/head.php';
?>
<main id="main" class="hub">
<section class="card info">
  <p class="crumb"><a href="/">Home</a> › Tinnitus</p>
  <h1>Tinnitus</h1>
  <p class="lead">Tinnitus is a sound that only you hear: ringing, hissing, buzzing or humming. It is common, and for most people it is not a sign of serious illness.</p>
  <p>Many people find that some background sounds make tinnitus less noticeable. Which sound helps differs from person to person. Testing a few, calmly and at low volume, is a good way to find out.</p>
</section>

<section class="card info">
  <a class="app-link" href="/tinnitus/tinnitus_tonelab">
    <h2>Tinnitus Tone Lab</h2>
    <p>Match the pitch of your tinnitus, rate different sounds, and see which ones ease it most. Free, in your browser, nothing sent to us.</p>
  </a>
  <p><a class="btn primary" style="display:inline-flex;align-items:center;text-decoration:none" href="/tinnitus/tinnitus_tonelab">Open the Tone Lab</a></p>
</section>

<?php include __DIR__ . '/../includes/help.php'; ?>
</main>
<?php include __DIR__ . '/../includes/footer.php'; ?>
