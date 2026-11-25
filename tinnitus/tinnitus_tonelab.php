<?php
declare(strict_types=1);
require_once __DIR__ . '/../includes/brand.php';
$b = nwd_brand();
$page_path = '/tinnitus/tinnitus_tonelab';
include __DIR__ . '/../includes/head.php';
?>
<div class="site-intro">
  <p class="crumb"><a href="/">Home</a> › <a href="/tinnitus/">Tinnitus</a></p>
  <h1>Tinnitus Tone Lab</h1>
  <div class="sub"><?php if ($b['greeting']): ?><span class="greet"><?= e($b['greeting']) ?></span> <?php endif; ?><?= e($b['tagline']) ?></div>
  <div class="sub" id="sync">Saved on this device only</div>
  <h2 class="how-h" id="how-h">How the Tone Lab works</h2>
  <ul class="how">
    <li><b>Match</b> finds the pitch of your tinnitus.</li>
    <li><b>Explore</b> and <b>Scan</b> rate how annoying your tinnitus is while different sounds play.</li>
    <li><b>Inhibit</b> checks whether your tinnitus stays quieter for a while after a sound stops.</li>
    <li><b>Blind A/B</b> compares two sounds without you knowing which is which.</li>
    <li><b>Results</b> ranks the sounds that helped most. Copy your log as CSV to share with your clinician.</li>
  </ul>
  <p class="sub">All sounds are made in your browser. Your ratings stay on this device. Nothing is sent to us.</p>
  <details>
    <summary>Before you start (safety)</summary>
    <ul>
      <li>Use headphones. Start with the volume low and raise it slowly. Stop if anything is uncomfortable.</li>
      <li>The left/right volume sliders here are software only. Your phone or headphone volume sets the real loudness, so set it low first. Use different left and right levels if your tinnitus or hearing differs between ears.</li>
      <li>Keep sounds at a level just able to cover or blend with the tinnitus, never loud.</li>
      <li>iPhone: turn off silent mode or you will hear nothing. Keep the screen on and this tab open while playing.</li>
      <li>This is a self-exploration tool, not a diagnosis or treatment. See <?= e($b['doctor']) ?> if tinnitus is sudden, one-sided, pulsing, or comes with hearing loss or dizziness.</li>
    </ul>
  </details>
</div>

<nav id="tabs">
  <button data-tab="match" class="on">1 Match</button>
  <button data-tab="explore">2 Explore</button>
  <button data-tab="scan">3 Scan</button>
  <button data-tab="inhibit">4 Inhibit</button>
  <button data-tab="ab">5 Blind A/B</button>
  <button data-tab="results">Results</button>
</nav>

<main id="main">
<!-- MATCH -->
<section id="tab-match">
  <div class="card">
    <h2>Match your tinnitus pitch</h2>
    <p class="muted">Play the sound and move the slider until it sounds like your tinnitus. Approach from above and from below, and use Octave check to avoid being an octave off.</p>
    <div id="m-type" class="row"></div>
    <div class="big" id="m-hz">1 kHz</div>
    <input type="range" id="m-f" min="0" max="1000" step="1">
    <div class="row">
      <button class="btn grow" id="m-odn">½×</button>
      <button class="btn grow" id="m-sdn">−1 st</button>
      <button class="btn grow" id="m-sup">+1 st</button>
      <button class="btn grow" id="m-oup">2×</button>
    </div>
    <div id="m-bwbox">
      <div class="lbl"><span>Bandwidth (octaves)</span><b id="m-bwv"></b></div>
      <input type="range" id="m-bw" min="0.1" max="2" step="0.05">
    </div>
    <div class="lbl"><span>Play in</span></div>
    <select id="m-ear"><option value="both">Both ears</option><option value="left">Left ear</option><option value="right">Right ear</option></select>
    <div class="row">
      <button class="btn primary grow" id="m-play">▶ Play</button>
      <button class="btn" id="m-oct">Octave check</button>
    </div>
    <p class="muted" id="oct-msg"></p>
    <div class="row">
      <input type="number" id="m-num" inputmode="numeric" min="125" max="12000" placeholder="Type Hz" style="flex:1">
      <button class="btn" id="m-go">Set Hz</button>
    </div>
    <button class="btn primary" style="width:100%" id="m-save">Save as my pitch</button>
    <p class="muted" id="m-saved"></p>
  </div>
</section>

<!-- EXPLORE -->
<section id="tab-explore" hidden>
  <div class="card">
    <h2>Explore sounds</h2>
    <p class="muted">Pick a sound, play it, then rate your tinnitus while it plays. Try a few and compare in Results.</p>
    <div class="lbl"><span>Annoyance with no sound (0–10)</span><b id="e-basev">5</b></div>
    <input type="range" id="e-base" min="0" max="10" step="1" value="5">
    <h3>Main sound</h3>
    <div id="e-sounds" class="row"></div>
    <div class="lbl"><span>Main sound ear</span></div>
    <select id="e-a-ear"><option value="both">Both ears</option><option value="left">Left ear</option><option value="right">Right ear</option></select>
    <div id="e-fbox">
      <div class="lbl"><span>Frequency</span><b id="e-fv"></b></div>
      <input type="range" id="e-f" min="0" max="1000" step="1">
    </div>
    <div id="e-bwbox">
      <div class="lbl"><span id="e-bwl">Bandwidth</span><b id="e-bwv"></b></div>
      <input type="range" id="e-bw" min="0.1" max="2" step="0.05">
    </div>
    <h3>Background layer (optional)</h3>
    <select id="e-b"></select>
    <div class="lbl"><span>Background ear</span></div>
    <select id="e-b-ear"><option value="both">Both ears</option><option value="left">Left ear</option><option value="right">Right ear</option></select>
    <div class="lbl"><span>Background level</span><b id="e-blv"></b></div>
    <input type="range" id="e-bl" min="0" max="100" step="1">
    <h3>Sleep timer</h3>
    <select id="e-sleep">
      <option value="0">Off</option><option value="15">15 min</option><option value="30">30 min</option>
      <option value="60">1 hour</option><option value="120">2 hours</option><option value="480">8 hours</option>
    </select>
    <div class="row"><button class="btn primary grow" id="e-play">▶ Play</button></div>
  </div>
  <div class="card">
    <h2>Rate this sound</h2>
    <div class="lbl"><span>Annoyance while it plays vs before (−5 much more … +5 much less)</span><b id="e-lv">0</b></div>
    <input type="range" id="e-l" min="-5" max="5" step="1" value="0">
    <div class="lbl"><span>Distress — how much it bothers you (0–10)</span><b id="e-av">5</b></div>
    <input type="range" id="e-a" min="0" max="10" step="1" value="5">
    <div class="row"><input type="text" id="e-notes" placeholder="Notes (optional)"></div>
    <button class="btn primary" style="width:100%" id="e-save">Save trial</button>
  </div>
</section>

<!-- SCAN -->
<section id="tab-scan" hidden>
  <div class="card" id="s-setup">
    <h2>Guided scan</h2>
    <p class="muted">Steps through 12 frequencies from 250 Hz to 10 kHz. If you saved a pitch in Match, it starts at that tone instead and steps above and below it in semitones, ending early once the tones stop helping. Rate your annoyance at each one, keeping the volume the same throughout. Takes about 5 minutes.</p>
    <div id="s-type" class="row"></div>
    <div class="lbl"><span>Annoyance with no sound (0–10)</span><b id="s-basev">5</b></div>
    <input type="range" id="s-base" min="0" max="10" step="1" value="5">
    <button class="btn primary" style="width:100%;margin-top:10px" id="s-start">Start scan</button>
  </div>
  <div class="card" id="s-run" hidden>
    <div class="muted" id="s-step"></div>
    <div class="big" id="s-hz"></div>
    <div class="muted" style="text-align:center" id="s-el"></div>
    <div class="lbl"><span>Annoyance vs before (−5 much more … +5 much less)</span><b id="s-rv">0</b></div>
    <input type="range" id="s-r" min="-5" max="5" step="1" value="0">
    <div class="row">
      <button class="btn primary grow" id="s-next">Save &amp; next</button>
      <button class="btn" id="s-skip">Skip</button>
    </div>
    <button class="btn" style="width:100%" id="s-end">End scan</button>
  </div>
</section>

<!-- INHIBIT -->
<section id="tab-inhibit" hidden>
  <div class="card" id="r-setup">
    <h2>Residual inhibition test</h2>
    <p class="muted">Some people find tinnitus stays quieter for seconds to minutes after a sound stops. Play a masker slightly louder than your tinnitus, then rate the change in annoyance immediately and again after 30 and 60 seconds.</p>
    <div id="r-type" class="row"></div>
    <div id="r-fbox">
      <div class="lbl"><span>Frequency</span><b id="r-fv"></b></div>
      <input type="range" id="r-f" min="0" max="1000" step="1">
    </div>
    <div class="lbl"><span>Duration</span></div>
    <div id="r-dur" class="row"></div>
    <div class="lbl"><span>Annoyance before (0–10)</span><b id="r-basev">5</b></div>
    <input type="range" id="r-base" min="0" max="10" step="1" value="5">
    <button class="btn primary" style="width:100%;margin-top:10px" id="r-start">Start masker</button>
  </div>
  <div class="card" id="r-run" hidden>
    <h2>Masker playing</h2>
    <div class="big" id="r-left"></div>
    <div class="prog"><div id="r-bar"></div></div>
    <button class="btn" style="width:100%" id="r-cancel">Cancel</button>
  </div>
  <div class="card" id="r-after" hidden>
    <h2>Rate now, then again later</h2>
    <p class="muted" id="r-since"></p>
    <div class="lbl"><span>Annoyance vs before (−5 much more … +5 much less)</span><b id="r-rv">0</b></div>
    <input type="range" id="r-r" min="-5" max="5" step="1" value="0">
    <button class="btn primary" style="width:100%" id="r-rec">Record rating</button>
    <p id="r-list" class="muted"></p>
    <div class="row">
      <button class="btn primary grow" id="r-save">Save session</button>
      <button class="btn" id="r-discard">Discard</button>
    </div>
  </div>
</section>

<!-- BLIND A/B -->
<section id="tab-ab" hidden>
  <div class="card" id="ab-setup">
    <h2>Blind A/B comparison</h2>
    <p class="muted">Pick two sounds. Each round they are randomly <?= e($b['labeled']) ?> Sound 1 and Sound 2 and you don't know which is which. Switch between them at the same volume and choose the one that quiets your tinnitus more. The reveal comes at the end.</p>
    <div class="lbl"><span>Sound A</span></div><select id="ab-a"></select>
    <div class="lbl"><span>Sound B</span></div><select id="ab-b"></select>
    <div id="ab-fbox">
      <div class="lbl"><span>Frequency (for tone / narrowband / notch)</span><b id="ab-fv"></b></div>
      <input type="range" id="ab-f" min="0" max="1000" step="1">
    </div>
    <div class="lbl"><span>Rounds</span></div>
    <div id="ab-n" class="row"></div>
    <button class="btn primary" style="width:100%" id="ab-start">Start blind test</button>
  </div>
  <div class="card" id="ab-run" hidden>
    <div class="muted" id="ab-round"></div>
    <div class="row">
      <button class="btn grow" id="ab-p1">▶ Sound 1</button>
      <button class="btn grow" id="ab-p2">▶ Sound 2</button>
    </div>
    <p class="muted" id="ab-now" style="text-align:center">Tap a sound, then switch back and forth.</p>
    <h3>Which quieted your tinnitus more?</h3>
    <div class="row">
      <button class="btn primary grow" id="ab-w1">Sound 1</button>
      <button class="btn primary grow" id="ab-w2">Sound 2</button>
    </div>
    <button class="btn" style="width:100%" id="ab-tie">No difference</button>
    <button class="btn" style="width:100%;margin-top:8px" id="ab-quit">Quit test</button>
  </div>
  <div class="card" id="ab-done" hidden>
    <h2>Reveal</h2>
    <p id="ab-res"></p>
    <button class="btn primary" style="width:100%" id="ab-again">Run another comparison</button>
  </div>
</section>

<!-- RESULTS -->
<section id="tab-results" hidden>
  <div class="card"><h2>Best sounds so far</h2><div id="res-mask"></div></div>
  <div class="card"><h2>Residual inhibition</h2><div id="res-ri"></div></div>
  <div class="card"><h2>Blind A/B</h2><div id="res-ab"></div></div>
  <div class="card">
    <h2>Log</h2>
    <div id="res-log"></div>
    <div class="row">
      <button class="btn grow" id="x-copy">Copy CSV</button>
      <button class="btn" id="x-clear">Clear all</button>
    </div>
    <textarea id="x-csv" hidden readonly></textarea>
    <p class="muted">Ratings are subjective and tinnitus fluctuates. Repeat each sound a few times, on different days, before trusting a result.</p>
  </div>
</section>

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

</main>

<div id="bar">
  <button class="btn danger" id="stop">■ Stop</button>
  <div class="vol">
    <div class="vrow"><span class="l">L</span><input type="range" id="vl" min="0" max="100" step="1" aria-label="Left volume"><b id="vlv"></b></div>
    <div class="vrow"><span class="l">R</span><input type="range" id="vr" min="0" max="100" step="1" aria-label="Right volume"><b id="vrv"></b></div>
  </div>
  <button class="btn" id="link" aria-label="Lock left and right volumes together" title="Lock: sliders move together, keeping the L–R difference">🔒</button>
  <button class="btn" id="lock-dn" aria-label="Lower both volumes, keeping the L–R difference" title="Lock + down: both −5">▼</button>
  <button class="btn" id="lock-up" aria-label="Raise both volumes, keeping the L–R difference" title="Lock + up: both +5">▲</button>
</div>
<div id="toast"></div>
<script type="application/json" id="tt-brand"><?= json_encode(['sounds' => (object) $b['sounds']], JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<script src="/assets/js/tonelab.js?v=8" defer></script>
<?php include __DIR__ . '/../includes/footer.php'; ?>
