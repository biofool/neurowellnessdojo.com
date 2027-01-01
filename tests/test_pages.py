"""
Local integration tests for neurowellnessdojo.com.

Requires: pip install pytest requests
Run with: pytest tests/ from the project root.

Starts a PHP built-in server against the local site root.
Note: .htaccess rules (deny config.php, deny includes/) are not enforced
by php -S — those protections are server-only and not tested here.
"""

import re
import subprocess
import time
import os
import pytest
import requests

SITE_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765
BASE = f"http://localhost:{PORT}"
PHP_ERROR_MARKERS = ("Fatal error", "Parse error", "Warning:", "Notice:", "Deprecated:")


@pytest.fixture(scope="session", autouse=True)
def php_server(tmp_path_factory):
    capture = tmp_path_factory.mktemp("mail") / "captured.txt"
    capture.touch()
    globals()["_MAIL_CAPTURE"] = capture
    env = dict(os.environ, NWD_MAIL_CAPTURE=str(capture))
    sendmail = os.path.join(os.path.dirname(os.path.abspath(__file__)), "capture_sendmail.sh")
    proc = subprocess.Popen(
        ["php", "-d", f"sendmail_path={sendmail}", "-S", f"localhost:{PORT}", "-t", SITE_ROOT],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        env=env,
    )
    time.sleep(0.8)
    if proc.poll() is not None:
        raise RuntimeError("PHP built-in server failed to start")
    yield proc
    proc.terminate()
    proc.wait()


def has_php_errors(text: str) -> bool:
    return any(m in text for m in PHP_ERROR_MARKERS)


def csrf_from(html: str) -> str | None:
    m = re.search(r'name="csrf"\s+value="([^"]+)"', html)
    return m.group(1) if m else None


# ---------------------------------------------------------------------------
# Page rendering
# ---------------------------------------------------------------------------

def test_root_redirects_to_referral():
    r = requests.get(f"{BASE}/", allow_redirects=False)
    assert r.status_code == 302
    assert r.headers.get("Location") == "/referral/"


def test_home_200():
    r = requests.get(f"{BASE}/referral/")
    assert r.status_code == 200
    assert not has_php_errors(r.text)
    assert "Neuro Wellness Dojo" in r.text


def test_home_shows_code_gate_when_locked():
    r = requests.get(f"{BASE}/referral/")
    assert "access_code" in r.text
    assert "Referral code" in r.text


def test_home_unlocks_with_correct_code():
    s = requests.Session()
    r = s.post(f"{BASE}/referral/", data={"access_code": "DrClemans"})
    assert r.status_code == 200
    assert not has_php_errors(r.text)
    assert "Request your free session" in r.text


def test_home_shows_error_on_wrong_code():
    s = requests.Session()
    r = s.post(f"{BASE}/referral/", data={"access_code": "wrong"})
    assert r.status_code == 200
    assert "wasn't recognized" in r.text


def test_contact_200():
    r = requests.get(f"{BASE}/referral/contact.php")
    assert r.status_code == 200
    assert not has_php_errors(r.text)
    assert "Contact" in r.text


def test_contact_has_intake_form():
    r = requests.get(f"{BASE}/referral/contact.php")
    assert 'name="name"' in r.text
    assert 'name="email"' in r.text
    assert 'name="csrf"' in r.text


def test_privacy_200():
    r = requests.get(f"{BASE}/referral/privacy.php")
    assert r.status_code == 200
    assert not has_php_errors(r.text)
    assert "Privacy" in r.text


def test_thankyou_200():
    r = requests.get(f"{BASE}/referral/thank-you.php")
    assert r.status_code == 200
    assert not has_php_errors(r.text)
    assert "Thanks" in r.text


def test_404_page_returns_404():
    r = requests.get(f"{BASE}/referral/404.php")
    assert r.status_code == 404
    assert not has_php_errors(r.text)
    assert "Page not found" in r.text


# ---------------------------------------------------------------------------
# referral/submit.php security
# ---------------------------------------------------------------------------

def test_submit_rejects_get():
    r = requests.get(f"{BASE}/referral/submit.php")
    assert r.status_code == 405


def test_submit_rejects_missing_csrf():
    r = requests.post(f"{BASE}/referral/submit.php", data={
        "name": "Test",
        "email": "test@example.com",
        "variant": "A",
    })
    assert r.status_code == 400


def test_submit_rejects_wrong_csrf():
    r = requests.post(f"{BASE}/referral/submit.php", data={
        "csrf": "deadbeef00000000",
        "name": "Test",
        "email": "test@example.com",
        "variant": "A",
    })
    assert r.status_code == 400


def test_honeypot_gives_silent_redirect():
    s = requests.Session()
    page = s.get(f"{BASE}/referral/contact.php")
    csrf = csrf_from(page.text)
    assert csrf is not None, "No CSRF token found on contact page"
    r = s.post(f"{BASE}/referral/submit.php", data={
        "csrf": csrf,
        "name": "Bot",
        "email": "bot@example.com",
        "variant": "A",
        "website": "http://spam.com",  # honeypot field filled
    }, allow_redirects=False)
    assert r.status_code == 302
    assert r.headers.get("Location") == "/referral/thank-you.php"


# ---------------------------------------------------------------------------
# Referral source in the intake email (#20)
# ---------------------------------------------------------------------------

def _submit_intake(s: requests.Session, csrf: str):
    return s.post(f"{BASE}/referral/submit.php", data={
        "csrf": csrf,
        "name": "Test Patient",
        "email": "patient@example.com",
        "variant": "A",
        "message": "Trying the referral test.",
    }, allow_redirects=False)


def _new_mail(before: str) -> str:
    """Mail captured after `before` was read."""
    return globals()["_MAIL_CAPTURE"].read_text()[len(before):]


def _read_capture() -> str:
    return globals()["_MAIL_CAPTURE"].read_text()


def test_unlocked_intake_email_has_referral_source():
    s = requests.Session()
    s.post(f"{BASE}/referral/", data={"access_code": "DrClemans"})
    page = s.get(f"{BASE}/referral/")
    csrf = csrf_from(page.text)
    assert csrf is not None
    before = _read_capture()
    r = _submit_intake(s, csrf)
    assert r.status_code == 302, f"expected thank-you redirect, got {r.status_code}: {r.text[:200]}"
    assert "Referral: clemans" in _new_mail(before)


def test_plain_intake_email_has_no_referral_line():
    s = requests.Session()
    page = s.get(f"{BASE}/referral/contact.php")
    csrf = csrf_from(page.text)
    assert csrf is not None
    before = _read_capture()
    r = _submit_intake(s, csrf)
    assert r.status_code == 302, f"expected thank-you redirect, got {r.status_code}: {r.text[:200]}"
    assert "Referral:" not in _new_mail(before)


def test_posted_referral_field_is_ignored():
    # A visitor must not invent a referral source through the form (#20).
    s = requests.Session()
    page = s.get(f"{BASE}/referral/contact.php")
    csrf = csrf_from(page.text)
    assert csrf is not None
    before = _read_capture()
    r = s.post(f"{BASE}/referral/submit.php", data={
        "csrf": csrf,
        "name": "Test Patient",
        "email": "patient@example.com",
        "variant": "A",
        "referral": "forged-value",
    }, allow_redirects=False)
    assert r.status_code == 302
    assert "Referral:" not in _new_mail(before)
