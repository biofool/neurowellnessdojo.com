<?php /* "When to get help" card for topic and app pages. Expects $b = nwd_brand(). */ ?>
<section class="card info" aria-labelledby="help-h">
  <h2 id="help-h">When to get help</h2>
  <p>See <?= e($b['doctor']) ?> if your tinnitus is sudden, in one ear only, pulsing in time with your heartbeat, or comes with hearing loss or dizziness.</p>
  <p class="warn"><?= e($b['urgent']) ?></p>
<?php foreach ($b['helplines'] as [$label, $num, $tel]): ?>
  <p><?= e($label) ?>: <a class="helpline" href="<?= e($tel) ?>"><?= e($num) ?></a></p>
<?php endforeach; ?>
  <h3>Trusted information</h3>
  <ul>
<?php foreach ($b['resources'] as [$label, $url]): ?>
    <li><a href="<?= e($url) ?>" rel="noopener"><?= e($label) ?></a></li>
<?php endforeach; ?>
  </ul>
</section>
