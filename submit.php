<?php
// Legacy path — the referral flow moved to /referral/ (#18). 307 preserves
// the POST method for any externally cached copy of the old form.
header('Location: /referral/submit.php', true, 307);
exit;
