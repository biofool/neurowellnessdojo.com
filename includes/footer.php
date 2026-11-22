<?php
$b = nwd_brand();
$other = $b['other'];
?>
<footer class="site-foot">
  <p>A self-exploration tool, not a diagnosis or treatment. See <?= e($b['doctor']) ?> about any change in your hearing.</p>
  <p>
    <a href="/privacy.php">Privacy</a> &middot;
    <a href="<?= e(nwd_url($other[0], '/')) ?>" hreflang="<?= e(NWD_BRANDS[$other[0]]['lang']) ?>"><?= e($other[1]) ?></a>
  </p>
  <p>&copy; <?= date('Y') ?> <?= e($b['name']) ?></p>
</footer>
</div>
</body>
</html>
