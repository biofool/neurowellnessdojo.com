"""
Local integration tests for the Tinnitus Tone Lab (neurowellnessdojo.com + neuroherodojo.co.nz).

Requires: pip install pytest requests  (playwright optional, for the browser smoke test)
Run with: pytest tests/ from the project root.

Starts a PHP built-in server against the site root. The Host header picks the brand.
.htaccess rules (robots.txt/sitemap.xml rewrites, redirects, denies) are server-only
and not exercised here; robots.php and sitemap.php are tested directly.
"""

import os
import shutil
import subprocess
import time
import xml.etree.ElementTree as ET

import pytest
import requests

SITE_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765
BASE = f"http://localhost:{PORT}"
PHP_ERROR_MARKERS = ("Fatal error", "Parse error", "Warning:", "Notice:", "Deprecated:")
US = "neurowellnessdojo.com"
NZ = "neuroherodojo.co.nz"
# php -S ignores .htaccess, so request the file behind the clean URL
# /tinnitus/tinnitus_tonelab directly.
LAB = "/tinnitus/tinnitus_tonelab.php"


@pytest.fixture(scope="session", autouse=True)
def php_server():
    proc = subprocess.Popen(
        ["php", "-S", f"localhost:{PORT}", "-t", SITE_ROOT],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    time.sleep(0.8)
    if proc.poll() is not None:
        raise RuntimeError("PHP built-in server failed to start")
    yield proc
    proc.terminate()
    proc.wait()


def get(path, host=None):
    headers = {"Host": host} if host else {}
    r = requests.get(f"{BASE}{path}", headers=headers)
    assert not any(m in r.text for m in PHP_ERROR_MARKERS), r.text[:500]
    return r


# --- Brand selection --------------------------------------------------------

def test_us_tonelab():
    r = get(LAB, US)
    assert r.status_code == 200
    assert 'lang="en-US"' in r.text and 'data-brand="us"' in r.text
    assert "Neuro Wellness Dojo" in r.text and "Tinnitus Tone Lab" in r.text
    assert "Kia ora" not in r.text and "0800 611 116" not in r.text
    assert "randomly labeled" in r.text
    assert 'rel="canonical" href="https://neurowellnessdojo.com/tinnitus/tinnitus_tonelab"' in r.text


def test_nz_tonelab():
    r = get(LAB, NZ)
    assert r.status_code == 200
    assert 'lang="en-NZ"' in r.text and 'data-brand="nz"' in r.text
    assert "Neuro Hero Dojo" in r.text and "Aotearoa" in r.text
    assert "Kia ora." in r.text
    assert "0800 611 116" in r.text and 'href="tel:0800611116"' in r.text
    assert "111" in r.text and "GP" in r.text
    assert "randomly labelled" in r.text
    assert "Coastal surf" in r.text  # sound-name override passed to JS
    assert 'rel="canonical" href="https://neuroherodojo.co.nz/tinnitus/tinnitus_tonelab"' in r.text


def test_www_host_maps_to_brand():
    assert 'data-brand="nz"' in get(LAB, "www." + NZ).text


def test_hreflang_cross_links_on_both():
    for host in (US, NZ):
        t = get(LAB, host).text
        assert 'hreflang="en-US" href="https://neurowellnessdojo.com/tinnitus/tinnitus_tonelab"' in t
        assert 'hreflang="en-NZ" href="https://neuroherodojo.co.nz/tinnitus/tinnitus_tonelab"' in t
        assert 'hreflang="x-default"' in t


def test_brand_override_only_off_production():
    assert 'data-brand="nz"' in get(LAB + "?brand=nz").text
    assert 'data-brand="us"' in get(LAB + "?brand=nz", US).text


def test_old_referral_content_is_gone():
    t = get("/", US).text + get(LAB, US).text
    assert "Clemans" not in t and "access_code" not in t and "<form" not in t


def test_how_it_works_is_under_the_headline():
    t = get(LAB, US).text
    h1, how, tabs = t.index("<h1>Tinnitus Tone Lab</h1>"), t.index("How the Tone Lab works"), t.index('<nav id="tabs">')
    assert h1 < t.index("Find which sounds ease your tinnitus.") < t.index("Saved on this device only") < how < tabs
    assert t.count("How the Tone Lab works") == 1
    assert "Copy your log as CSV to share with your clinician." in t


def test_home_is_neurowellness_hub():
    for host in (US, NZ):
        r = get("/", host)
        assert r.status_code == 200
        assert "Neurowellness" in r.text
        assert 'href="/tinnitus/"' in r.text and 'href="/tinnitus/tinnitus_tonelab"' in r.text
        assert 'id="tabs"' not in r.text
        assert f'rel="canonical" href="https://{host}/"' in r.text


def test_tinnitus_topic_page():
    us, nz = get("/tinnitus/", US), get("/tinnitus/", NZ)
    assert us.status_code == nz.status_code == 200
    for r, host in ((us, US), (nz, NZ)):
        assert "<h1>Tinnitus</h1>" in r.text
        assert 'href="/tinnitus/tinnitus_tonelab"' in r.text
        assert f'rel="canonical" href="https://{host}/tinnitus/"' in r.text
        assert "When to get help" in r.text
    assert "0800 611 116" in nz.text and "0800 611 116" not in us.text


# --- Other pages -------------------------------------------------------------

def test_privacy_both_brands():
    us, nz = get("/privacy.php", US), get("/privacy.php", NZ)
    assert us.status_code == nz.status_code == 200
    assert "local storage" in us.text
    assert "Privacy Act 2020" in nz.text and "Privacy Act 2020" not in us.text


def test_404_status():
    r = get("/404.php", NZ)
    assert r.status_code == 404
    assert "noindex" in r.text and "Neuro Hero Dojo" in r.text


def test_robots_per_host():
    assert "Sitemap: https://neuroherodojo.co.nz/sitemap.xml" in get("/robots.php", NZ).text
    assert "Sitemap: https://neurowellnessdojo.com/sitemap.xml" in get("/robots.php", US).text


def test_sitemap_per_host_is_valid_xml():
    for host in (US, NZ):
        r = get("/sitemap.php", host)
        root = ET.fromstring(r.content)
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [l.text for l in root.findall("s:url/s:loc", ns)]
        assert locs == [f"https://{host}/", f"https://{host}/tinnitus/",
                        f"https://{host}/tinnitus/tinnitus_tonelab", f"https://{host}/privacy.php"]


def test_volume_bar_has_all_controls():
    t = get(LAB, US).text
    for el in ('id="vl"', 'id="vr"', 'id="link"', 'id="lock-up"', 'id="lock-dn"'):
        assert el in t, el
    assert 'aria-label="Lock left and right volumes together' in t
    assert 'aria-label="Raise both volumes' in t and 'aria-label="Lower both volumes' in t


def test_ear_selects_present():
    t = get(LAB, US).text
    for el in ('id="m-ear"', 'id="e-a-ear"', 'id="e-b-ear"'):
        assert el in t, el
    assert t.count('value="left"') == 3 and t.count('value="right"') == 3


def test_assets_served():
    assert get("/assets/css/styles.css").status_code == 200
    assert get("/assets/js/tonelab.js").status_code == 200


@pytest.mark.skipif(not shutil.which("node"), reason="node not installed")
def test_js_syntax():
    subprocess.run(["node", "--check", os.path.join(SITE_ROOT, "assets/js/tonelab.js")], check=True)


# --- Browser smoke test --------------------------------------------------------

def test_browser_smoke():
    pw = pytest.importorskip("playwright.sync_api")
    with pw.sync_playwright() as p:
        try:
            browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        except Exception as exc:  # browser binaries missing
            pytest.skip(f"chromium unavailable: {exc}")
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("localStorage.setItem('tt_pitch','1000')")
        page.goto(f"{BASE}{LAB}?brand=nz")
        page.click("#m-play")
        assert page.inner_text("#m-play").startswith("■")
        page.click("#stop")
        page.click("nav#tabs button[data-tab=explore]")
        assert page.is_visible("#tab-explore")
        assert "Coastal surf" in page.inner_text("#e-sounds")
        page.click("#e-play")
        page.wait_for_timeout(300)
        # per-ear routing (#10): retarget the playing sound to one ear,
        # then the background layer to the other — must not error
        page.select_option("#e-a-ear", "left")
        page.select_option("#e-b", "pink")
        page.wait_for_timeout(100)
        page.select_option("#e-b-ear", "right")
        page.wait_for_timeout(200)
        page.click("#e-save")
        page.click("nav#tabs button[data-tab=results]")
        assert "Pink noise" in page.inner_text("#res-mask")
        # guided scan (#12): with a saved 1 kHz pitch it starts at 1 kHz,
        # and two steps rated at baseline end the scan early
        page.click("nav#tabs button[data-tab=scan]")
        page.click("#s-start")
        assert "1 kHz" in page.inner_text("#s-hz")
        assert "of 13" in page.inner_text("#s-step")
        page.click("#s-next")
        page.click("#s-next")
        assert page.is_visible("#tab-results")
        # volume lock (#8): locked sliders move together keeping the L–R
        # delta; lock-up/down shift both by 5; unlocked sliders are free
        setv = "e=>{{e.value={};e.dispatchEvent(new Event('input'))}}"
        page.click("#link")  # unlock so ears can differ
        page.eval_on_selector("#vl", setv.format(30))
        page.eval_on_selector("#vr", setv.format(70))
        assert page.input_value("#vl") == "30" and page.input_value("#vr") == "70"
        page.click("#lock-up")   # +5 each, delta kept
        assert page.input_value("#vl") == "35" and page.input_value("#vr") == "75"
        page.click("#lock-dn")   # -5 each, delta kept
        assert page.input_value("#vl") == "30" and page.input_value("#vr") == "70"
        page.click("#link")      # re-lock does NOT equalise
        assert page.input_value("#vl") == "30" and page.input_value("#vr") == "70"
        page.eval_on_selector("#vl", setv.format(40))  # drag shifts both, delta kept
        assert page.input_value("#vl") == "40" and page.input_value("#vr") == "80"
        # no horizontal scroll at phone width
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        browser.close()
        assert errors == []
