<?php
declare(strict_types=1);

$config = require dirname(__DIR__) . '/config.php';
require dirname(__DIR__) . '/includes/variant.php';
require dirname(__DIR__) . '/includes/mail.php';

session_start();

// Only POST.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    exit('Method not allowed.');
}

// CSRF check.
if (empty($_POST['csrf']) || empty($_SESSION['csrf']) || !hash_equals($_SESSION['csrf'], (string)$_POST['csrf'])) {
    http_response_code(400);
    exit('Invalid request.');
}

// Honeypot. Silent success for bots — no clue we caught them.
if (!empty($_POST['website'])) {
    header('Location: /referral/thank-you.php');
    exit;
}

// Light rate limit. One submission per 60 seconds per session.
if (!empty($_SESSION['last_submit']) && (time() - (int)$_SESSION['last_submit']) < 60) {
    http_response_code(429);
    exit('Please wait a moment before submitting again.');
}

// Pull and validate fields.
$name     = trim((string)($_POST['name']     ?? ''));
$email    = trim((string)($_POST['email']    ?? ''));
$message  = trim((string)($_POST['message']  ?? ''));
$variant  = (string)($_POST['variant']  ?? '');
// Referral source comes from the unlocked session, never from POST —
// a visitor must not be able to invent one (#20).
$referral = trim((string)($_SESSION['referral_source'] ?? ''));
$variant  = in_array($variant, ['A', 'B'], true) ? $variant : 'unknown';
$referral = preg_replace('/[^A-Za-z0-9_\-]/', '', $referral);

$errors = [];
if ($name === '' || mb_strlen($name) > 120) {
    $errors[] = 'name';
}
if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 200) {
    $errors[] = 'email';
}
if (mb_strlen($message) > 2000) {
    $errors[] = 'message';
}

if (!empty($errors)) {
    http_response_code(400);
    echo "Something didn't look right with: " . implode(', ', $errors) . ". <a href='/referral/'>Try again</a>.";
    exit;
}

// Send to Kenneth.
$subject  = 'Neuro Wellness Dojo — new intake';
$body     = "New intake submission.\n\n"
          . "Name:     {$name}\n"
          . "Email:    {$email}\n"
          . "Variant:  {$variant}\n"
          . ($referral !== '' ? "Referral: {$referral}\n" : '')
          . "When:     " . date('c') . "\n\n"
          . "What's bringing them here:\n"
          . "{$message}\n";

$extraHeaders = ['Reply-To: ' . $email];
$sent = nwd_send_mail($config, $config['intake_email'], $subject, $body, $extraHeaders);

if (!$sent) {
    error_log('nwd: intake mail() failed for submission from ' . $email);
    http_response_code(500);
    echo "Something went wrong on our end and your message was not sent. Nothing was recorded. Please try again in a few minutes, or email us directly from the <a href='/referral/contact.php'>contact page</a>.";
    exit;
}

$_SESSION['last_submit'] = time();

// Burn the CSRF token so the same form can't be replayed.
unset($_SESSION['csrf']);

header('Location: /referral/thank-you.php');
exit;
