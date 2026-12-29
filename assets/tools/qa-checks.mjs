#!/usr/bin/env node
/**
 * Static QA audit script:
 * 1. WCAG contrast ratio check across all token color pairs actually used
 * 2. Bengali-script Unicode range (U+0980-U+09FF) and taka sign (U+09F3) grep
 * 3. Exact URL, phone, email, price, and external-link rel="noopener noreferrer" checks
 * 4. Gzipped CSS and JS bundle size budgets (JS <= 40 KB gzip, CSS <= 30 KB gzip)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
let failed = false;

function check(label, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed = true;
}

// 1. Contrast ratio helper
function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function lum(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const l1 = lum(a);
  const l2 = lum(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

console.log('--- Contrast Pairs ---');
const pairs = [
  ['White on Navy', '#FFFFFF', '#0F2A43', 4.5],
  ['Navy-muted on Navy', '#CBD7E3', '#0F2A43', 4.5],
  ['Coral on Navy', '#FF6B4A', '#0F2A43', 4.5],
  ['Navy on Coral (primary btn)', '#0F2A43', '#FF6B4A', 4.5],
  ['Navy on Coral Hover', '#0F2A43', '#FF8266', 4.5],
  ['Navy on Sand', '#0F2A43', '#F6F3EE', 4.5],
  ['Muted on Sand', '#4A6178', '#F6F3EE', 4.5],
  ['Muted on White', '#4A6178', '#FFFFFF', 4.5],
  ['Demo White on Teal #0E7C7B', '#FFFFFF', '#0E7C7B', 4.5],
  ['Demo White on Teal-Dark #0A6261', '#FFFFFF', '#0A6261', 4.5],
  ['Demo Ink on White', '#102A2E', '#FFFFFF', 4.5],
  ['Demo Muted on White', '#456066', '#FFFFFF', 4.5],
  ['Demo Muted on Tint', '#456066', '#F3F8F8', 4.5],
  ['Demo Teal-Dark on Soft', '#0A6261', '#E7F4F4', 4.5],
  ['Demo Open-Ink on Open-Bg', '#0F5E3F', '#E6F6EE', 4.5],
  ['Demo Closed-Ink on Closed-Bg', '#634620', '#F6EFE4', 4.5],
  ['Demo White on Banner #0B3338', '#FFFFFF', '#0B3338', 4.5],
];
for (const [name, fg, bg, min] of pairs) {
  const ratio = contrast(fg, bg);
  check(`Contrast: ${name}`, ratio >= min, `${ratio.toFixed(2)}:1 (min ${min}:1)`);
}

// 2. Bengali script (U+0980-U+09FF) and taka sign (U+09F3) strict zero-occurrence grep
console.log('\n--- Language & Character Rules ---');
const textExts = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.md', '.txt', '.xml', '.json']);
const bengaliHits = [];
const takaHits = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.relative(ROOT, path.join(dir, entry.name));
    if (
      entry.name === 'node_modules' ||
      entry.name === '.git' ||
      entry.name === 'dist' ||
      entry.name === '.playwright-cli' ||
      rel.startsWith('assets/img/source') ||
      rel.startsWith('assets/js/vendor') ||
      rel === 'assets/tools/qa-checks.mjs'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (textExts.has(path.extname(entry.name))) {
      const content = fs.readFileSync(full, 'utf8');
      if (/\u09F3/.test(content)) takaHits.push(rel);
      if (/[\u0980-\u09FF]/.test(content)) bengaliHits.push(rel);
    }
  }
}
walk(ROOT);
const rawIndexForBn = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
check('Zero Bengali-script characters (U+0980-U+09FF)', bengaliHits.length === 0, bengaliHits.join(', '));
check('Zero lang="bn" attributes in index.html', !/lang="bn"/i.test(rawIndexForBn));
check('Zero taka sign (৳)', takaHits.length === 0, takaHits.join(', '));

// 3. Exact URLs, prices, and external link checks
console.log('\n--- Facts & Links ---');
const indexHtml = rawIndexForBn;
const demoHtml = fs.readFileSync(path.join(ROOT, 'demo/dental/index.html'), 'utf8');
const robotsTxt = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8');
const sitemapXml = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');

const requiredStrings = [
  'https://locwebstudio.bond/',
  'https://locwebstudio.bond/assets/img/og-image.png',
  'https://wa.me/8801933048675',
  'tel:+8801933048675',
  '01933048675',
  'mailto:locwebstudiobd@gmail.com',
  'https://www.facebook.com/locwebstudio',
  'https://github.com/locwebstudio',
  'https://www.securitydepositdeadline.bond/',
  'https://github.com/zyntaxadmin-ai/deposit-calculator',
  'https://github.com/zyntaxadmin-ai/LifeWay-',
  'BDT 6,000',
  'BDT 8,000',
  'BDT 10,000',
  'BDT 12,000',
  'BDT 15,000',
  'Save BDT 2,000',
  'Save BDT 3,000',
  'BDT 500/month',
  'BDT 800/month',
  'BDT 1,500/month',
  'BDT 5,000',
  'Launch offer for the first 5 chambers',
  'In return, we ask for your honest feedback and permission to show your site as our work.',
  'To get your chamber online.',
  'To be set up properly on Google.',
  'A full Bangla and English site.',
  'Recommended',
  'Regular price ',
  'Offer price ',
  'site kept running, 1 small update a month.',
  '3 updates a month, Map profile upkeep.',
  '6 updates a month, Map posts, monthly report.',
  'Pay a year in advance for the price of 10 months.',
  'Compare packages',
  'Payment: 50% before we start, 50% before the site goes live.',
  '2 rounds of changes are free before launch. Further rounds are charged.',
  'launch offer',
  'Get found. Get called.',
  'Bangla and English',
  'Map on your website',
  'Google Business Profile setup is included in Standard and Premium.',
  'Will my chamber show on Google Maps?',
  'If you stop monthly maintenance, your website stays online; updates stop.',
  'What happens if I stop paying monthly maintenance?',
  'Your website stays online, but we stop making updates. Domain renewal is paid by you.',
  'We do not build online serial, payment or patient records.',
  'Websites and Google Map setup for dental chambers',
  'Be easy',
  'to find.',
  'to call',
  'Dental chamber demo',
  'A sample site, not a real clinic.',
  '1–2 days',
  'after content',
  '2 rounds',
  'of changes',
  '/assets/img/hero.webp',
  '/assets/img/hero-mobile.webp',
];
for (const s of requiredStrings) {
  check(`index.html contains "${s}"`, indexHtml.includes(s));
}
check(
  'Hero photo assets exist in assets/img/',
  fs.existsSync(path.join(ROOT, 'assets/img/hero.webp')) &&
    fs.existsSync(path.join(ROOT, 'assets/img/hero-mobile.webp'))
);
const readmeTxt = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
check('README credits Rejaul Karim on Unsplash', readmeTxt.includes('Photo by Rejaul Karim on Unsplash'));
check('Hero preloads desktop and mobile photos', /rel="preload" as="image" href="\/assets\/img\/hero\.webp"/.test(indexHtml) && /rel="preload" as="image" href="\/assets\/img\/hero-mobile\.webp"/.test(indexHtml));
check(
  'No REPLACE_WITH_SITE_URL left in index.html, robots.txt, or sitemap.xml',
  !/REPLACE_WITH_SITE_URL/.test(indexHtml + robotsTxt + sitemapXml)
);
check('robots.txt points to https://locwebstudio.bond/sitemap.xml', robotsTxt.includes('Sitemap: https://locwebstudio.bond/sitemap.xml'));
check('sitemap.xml points to https://locwebstudio.bond/', sitemapXml.includes('<loc>https://locwebstudio.bond/</loc>'));
check('Zero query params on wa.me link in index.html', !/wa\.me\/8801933048675\?/.test(indexHtml));

// External anchors must have rel="noopener noreferrer"
const demoServicesHtml = fs.readFileSync(path.join(ROOT, 'demo/dental/services/index.html'), 'utf8');
const extAnchors = [...(indexHtml + demoHtml + demoServicesHtml).matchAll(/<a\b[^>]*href="https?:\/\/[^"]*"[^>]*>/gi)];
const missingRel = extAnchors.filter((m) => !/rel="noopener noreferrer"/.test(m[0]));
check('All external links have rel="noopener noreferrer"', missingRel.length === 0, `${extAnchors.length} checked`);

// LinkedIn anchor must be hidden with no href
const liMatch = indexHtml.match(/<a\b[^>]*data-social="linkedin"[^>]*>/i);
check(
  'LinkedIn anchor hidden with no href',
  Boolean(liMatch && /\bhidden\b/.test(liMatch[0]) && !/\bhref=/.test(liMatch[0]))
);

// Demo pages checks
const demoSampleWa = 'https://wa.me/8801933048675?text=I%20want%20a%20website%20like%20your%20dental%20sample';
check('Demo home has noindex,nofollow', /content="noindex,nofollow"/.test(demoHtml));
check('Demo services page has noindex,nofollow', /content="noindex,nofollow"/.test(demoServicesHtml));
check('Demo title starts with [Sample]', /<title>\[Sample\]/.test(demoHtml) && /<title>\[Sample\]/.test(demoServicesHtml));
check(
  'Demo banner text matches on both pages',
  demoHtml.includes('SAMPLE: Locweb Studio demo. Not a real clinic.') &&
    demoServicesHtml.includes('SAMPLE: Locweb Studio demo. Not a real clinic.')
);
check(
  'Demo home has required sections, doctor placeholder, address, Dhaka badge, and sticky mobile bar',
  demoHtml.includes('Dr. Your Name, BDS') &&
    demoHtml.includes('Your chamber address here') &&
    demoHtml.includes('data-open-badge') &&
    demoHtml.includes('/demo/dental/services/') &&
    demoHtml.includes('d-mobile-bar')
);
check(
  'Demo dialog and prefilled WhatsApp link present on both pages',
  demoHtml.includes('This is a sample. Want a site like this for your chamber?') &&
    demoServicesHtml.includes('This is a sample. Want a site like this for your chamber?') &&
    demoHtml.includes(demoSampleWa) &&
    demoServicesHtml.includes(demoSampleWa)
);
check(
  'Demo JS calculates open/closed status in Asia/Dhaka',
  fs.readFileSync(path.join(ROOT, 'assets/js/demo-dental.js'), 'utf8').includes('Asia/Dhaka')
);
check(
  'Demo pages contain zero invented ratings, prices, or awards',
  !/\b(BDT|reviews|ratings?|awards?|stars?)\b|\b(google|patient|customer)\s+review\b|\u09F3|\u2605|5\.0/i.test(
    demoHtml.replace(/<[^>]+>/g, ' ') + demoServicesHtml.replace(/<[^>]+>/g, ' ')
  )
);
const demoPhotos = ['hero.webp', 'room.webp', 'checkup.webp', 'treatment.webp', 'tools.webp'];
for (const photo of demoPhotos) {
  const p = path.join(ROOT, 'assets/img/demo/dental', photo);
  const exists = fs.existsSync(p);
  const size = exists ? fs.statSync(p).size : 0;
  check(`Demo photo ${photo} exists and is < 150 KB`, exists && size > 0 && size < 153600, `${(size / 1024).toFixed(1)} KB`);
}
check(
  'README credits all demo dental photographers',
  readmeTxt.includes('Ozkan Guner') && readmeTxt.includes('Shedrack Salami') && readmeTxt.includes('Erfan Amiri')
);

// 404 page check
const notFoundPath = path.join(ROOT, '404.html');
const has404 = fs.existsSync(notFoundPath);
const notFoundHtml = has404 ? fs.readFileSync(notFoundPath, 'utf8') : '';
check('Branded 404.html exists with link home', has404 && /href="\/"/.test(notFoundHtml) && /noindex,nofollow/.test(notFoundHtml));

// Deployment config checks (Cloudflare Worker "locweb")
console.log('\n--- Deploy Config & Dist Output ---');
const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
check(
  'package.json build script runs node assets/tools/build-site.mjs',
  pkgJson.scripts?.build === 'node assets/tools/build-site.mjs'
);
const wranglerPath = path.join(ROOT, 'wrangler.jsonc');
const hasWrangler = fs.existsSync(wranglerPath);
const wranglerRaw = hasWrangler ? fs.readFileSync(wranglerPath, 'utf8') : '';
check(
  'wrangler.jsonc configures locweb worker with ./dist and 404-page handling',
  hasWrangler &&
    /"name"\s*:\s*"locweb"/.test(wranglerRaw) &&
    /"compatibility_date"\s*:\s*"2026-12-01"/.test(wranglerRaw) &&
    /"directory"\s*:\s*"\.\/dist"/.test(wranglerRaw) &&
    /"not_found_handling"\s*:\s*"404-page"/.test(wranglerRaw)
);
const distDir = path.join(ROOT, 'dist');
if (fs.existsSync(distDir)) {
  check('dist/ contains 404.html', fs.existsSync(path.join(distDir, '404.html')));
  check('dist/ contains _headers', fs.existsSync(path.join(distDir, '_headers')));
  check('dist/ contains demo/dental/index.html', fs.existsSync(path.join(distDir, 'demo/dental/index.html')));
  check('dist/ contains demo/dental/services/index.html', fs.existsSync(path.join(distDir, 'demo/dental/services/index.html')));
  for (const photo of demoPhotos) {
    check(`dist/ contains assets/img/demo/dental/${photo}`, fs.existsSync(path.join(distDir, 'assets/img/demo/dental', photo)));
  }
  check('dist/ excludes assets/tools', !fs.existsSync(path.join(distDir, 'assets/tools')));
  check('dist/ excludes assets/img/source', !fs.existsSync(path.join(distDir, 'assets/img/source')));
}

// Typography caps across own CSS
console.log('\n--- Typography Rules ---');
const allCssFiles = [
  'assets/css/tokens.css',
  'assets/css/base.css',
  'assets/css/layout.css',
  'assets/css/components.css',
  'assets/css/motion.css',
  'assets/css/demo-dental.css',
];
const weightHits = [];
const smallSizeHits = [];
for (const f of allCssFiles) {
  const css = fs.readFileSync(path.join(ROOT, f), 'utf8');
  // skip @font-face descriptor range
  const bodyCss = css.replace(/@font-face\s*\{[^}]*\}/g, '');
  if (/font-weight:\s*(800|900|bolder)\b/i.test(bodyCss)) weightHits.push(f);
  if (/font-size:\s*(0?\.[0-6][0-9]*rem|0?\.7[0-4][0-9]*rem|([0-9]|10|11)(\.[0-9]+)?px)\b/i.test(bodyCss)) {
    smallSizeHits.push(f);
  }
}
check('Zero font-weight above 700 in CSS', weightHits.length === 0, weightHits.join(', '));
check('Zero font-size below 12px in CSS', smallSizeHits.length === 0, smallSizeHits.join(', '));

// Stacking & hero tagline checks
const layoutCss = fs.readFileSync(path.join(ROOT, 'assets/css/layout.css'), 'utf8');
check(
  'Non-hero sections stack above sticky hero',
  /#main\s*>\s*section:not\(\.hero\)\s*\{[^}]*position:\s*relative[^}]*z-index:\s*2/s.test(layoutCss)
);
check(
  'Footer stacks above sticky hero',
  /\.site-footer\s*\{[^}]*position:\s*relative[^}]*z-index:\s*2/s.test(layoutCss)
);
const taglineBlock = layoutCss.match(/\.hero-tagline\s*\{([^}]*)\}/);
const taglinePhoneOk = Boolean(taglineBlock && /font-size:\s*(0\.8125rem|0\.8[5-9]\d*rem|0\.9\d*rem|1\d*rem|1[3-9]px)/i.test(taglineBlock[1]));
const taglineDeskOk = /@media\s*\(min-width:\s*900px\)\s*\{\s*\.hero-tagline\s*\{[^}]*font-size:\s*(0\.9375rem|0\.9[4-9]\d*rem|1\d*rem|1[5-9]px)/i.test(layoutCss);
check('Hero tagline >= 13px on phone and >= 15px on desktop', taglinePhoneOk && taglineDeskOk);
check('Zero references to assets/aistudio in site files', !/assets\/aistudio/i.test(indexHtml + demoHtml + layoutCss + readmeTxt));

const componentsCss = fs.readFileSync(path.join(ROOT, 'assets/css/components.css'), 'utf8');
const introJs = fs.readFileSync(path.join(ROOT, 'assets/js/intro.js'), 'utf8');
const revealJs = fs.readFileSync(path.join(ROOT, 'assets/js/reveal.js'), 'utf8');
const aboutMarkBlock = componentsCss.match(/\.about-mark\s*\{([^}]*)\}/);
check(
  '.about-mark has opacity: 1 and width: 140px on mobile',
  Boolean(aboutMarkBlock && /opacity:\s*1\b/.test(aboutMarkBlock[1]) && /width:\s*140px\b/.test(aboutMarkBlock[1]))
);
check(
  'About statement highlights find and call with .about-accent',
  /<span class="about-accent">find<\/span>.*<span class="about-accent">call<\/span>/.test(indexHtml)
);
check(
  'Intro plays on every load (no sessionStorage), skips back_forward, keeps failsafe',
  !/sessionStorage/.test(indexHtml + introJs) &&
    /back_forward/.test(indexHtml) &&
    !/addEventListener\('wheel'/.test(introJs) &&
    !/addEventListener\('touchstart'/.test(introJs) &&
    /addEventListener\('pointerdown'/.test(introJs) &&
    /addEventListener\('keydown'/.test(introJs) &&
    /addEventListener\('scroll'/.test(introJs) &&
    /introOverlayFailsafe/.test(fs.readFileSync(path.join(ROOT, 'assets/css/motion.css'), 'utf8'))
);
check(
  'About blur is desktop-only (no blur below 900px)',
  /isDesktop\s*\?\s*\{\s*opacity:\s*0\.2,\s*filter:\s*'blur\(6px\)'\s*\}\s*:\s*\{\s*opacity:\s*0\.2,\s*filter:\s*'none'\s*\}/s.test(revealJs)
);

// 4. Gzipped own CSS & JS size budgets
console.log('\n--- Gzip Budgets ---');
function gzipSize(files) {
  let raw = 0;
  let gz = 0;
  for (const f of files) {
    const buf = fs.readFileSync(path.join(ROOT, f));
    raw += buf.length;
    gz += zlib.gzipSync(buf).length;
  }
  return { raw, gz };
}
const ownCss = [
  'assets/css/tokens.css',
  'assets/css/base.css',
  'assets/css/layout.css',
  'assets/css/components.css',
  'assets/css/motion.css',
];
const ownJs = [
  'assets/js/config.js',
  'assets/js/main.js',
  'assets/js/intro.js',
  'assets/js/reveal.js',
  'assets/js/work.js',
  'assets/js/journey.js',
  'assets/js/interactions.js',
];
const cssStat = gzipSize(ownCss);
const jsStat = gzipSize(ownJs);
check(
  'Own CSS gzip <= 30 KB',
  cssStat.gz <= 30720,
  `${(cssStat.gz / 1024).toFixed(2)} KB gzip (${(cssStat.raw / 1024).toFixed(2)} KB raw)`
);
check(
  'Own JS gzip <= 40 KB',
  jsStat.gz <= 40960,
  `${(jsStat.gz / 1024).toFixed(2)} KB gzip (${(jsStat.raw / 1024).toFixed(2)} KB raw)`
);

if (failed) {
  process.exit(1);
}
console.log('\nAll static QA checks passed.');
