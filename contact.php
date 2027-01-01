<?php
// Legacy path — the referral flow moved to /referral/ (#18). Old links
// from the dental practice may still point here.
header('Location: /referral/contact.php', true, 301);
exit;
