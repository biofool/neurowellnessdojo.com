<?php
declare(strict_types=1);

// One codebase serves two domains. The request host picks the brand.
// Unknown hosts (localhost, staging) get the US brand unless ?brand=nz is set.

const NWD_BRANDS = [
    'us' => [
        'key'       => 'us',
        'host'      => 'neurowellnessdojo.com',
        'name'      => 'Neuro Wellness Dojo',
        'lang'      => 'en-US',
        'region'    => 'United States',
        'greeting'  => '',
        'tagline'   => 'Find which sounds ease your tinnitus.',
        'labeled'   => 'labeled',
        'doctor'    => 'a doctor or audiologist',
        'urgent'    => 'Sudden hearing loss is an emergency: get care the same day.',
        'helplines' => [],
        'resources' => [
            ['American Tinnitus Association', 'https://www.ata.org/'],
            ['NIDCD: What is tinnitus?', 'https://www.nidcd.nih.gov/health/tinnitus'],
        ],
        'privacy_law' => '',
        'sounds'    => [],
        'other'     => ['nz', 'Aotearoa New Zealand site'],
    ],
    'nz' => [
        'key'       => 'nz',
        'host'      => 'neuroherodojo.co.nz',
        'name'      => 'Neuro Hero Dojo',
        'lang'      => 'en-NZ',
        'region'    => 'Aotearoa New Zealand',
        'greeting'  => 'Kia ora.',
        'tagline'   => 'Find which sounds ease your tinnitus.',
        'labeled'   => 'labelled',
        'doctor'    => 'your GP or an audiologist',
        'urgent'    => 'Sudden hearing loss is urgent: see your GP or go to an urgent care clinic the same day. In an emergency call 111.',
        'helplines' => [
            ['Healthline (free, 24/7)', '0800 611 116', 'tel:0800611116'],
        ],
        'resources' => [
            ['Healthline', 'https://www.healthline.govt.nz/'],
            ['New Zealand Audiological Society: find an audiologist', 'https://www.audiology.org.nz/'],
        ],
        'privacy_law' => 'This site follows the New Zealand Privacy Act 2020.',
        // Display-name overrides for the sound engine (keys match tonelab.js).
        'sounds'    => [
            'rain'  => 'Rain on the roof',
            'ocean' => 'Coastal surf',
            'wind'  => 'Southerly wind',
        ],
        'other'     => ['us', 'United States site'],
    ],
];

function nwd_brand_key(string $host, ?string $override = null): string
{
    if ($override !== null && isset(NWD_BRANDS[$override])) {
        return $override;
    }
    $host = strtolower(preg_replace('/:\d+$/', '', $host));
    $host = preg_replace('/^www\./', '', $host);
    foreach (NWD_BRANDS as $key => $b) {
        if ($host === $b['host']) {
            return $key;
        }
    }
    return 'us';
}

function nwd_brand(): array
{
    static $brand = null;
    if ($brand === null) {
        // The override is for local testing only; production hosts always win.
        $host = $_SERVER['HTTP_HOST'] ?? '';
        $isProd = false;
        foreach (NWD_BRANDS as $b) {
            if (preg_replace('/^www\./', '', strtolower($host)) === $b['host']) {
                $isProd = true;
            }
        }
        $override = (!$isProd && isset($_GET['brand'])) ? (string) $_GET['brand'] : null;
        $brand = NWD_BRANDS[nwd_brand_key($host, $override)];
    }
    return $brand;
}

function nwd_url(string $key, string $path = '/'): string
{
    return 'https://' . NWD_BRANDS[$key]['host'] . $path;
}

function e(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
}
