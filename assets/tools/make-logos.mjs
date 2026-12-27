#!/usr/bin/env node
/**
 * Derives clean web SVG logo variants from assets/img/source/.
 *
 * When the owner supplies the original locweb-horizontal.svg, locweb-icon.svg,
 * and locweb-stacked.svg in assets/img/source/, this script processes those
 * originals directly (removing white background rect, <metadata>, xmlns:c2pa,
 * adding accessibility attributes + ids, cropping viewBox with >= 4 units
 * padding, and creating reversed #FFFFFF variants while keeping #FF6B4A dot).
 *
 * Current fallback (documented in README.md Decisions):
 * Only PNG previews were supplied in this workspace, so locweb-icon.svg is
 * created from the exact icon geometry in Section 5 of the project spec, and
 * horizontal/stacked lockups pair that untouched icon geometry with matching
 * lowercase wordmark typography ("locweb" / "studio") sized to the reference
 * aspect ratios (949.22x320 and 733.22x667.14).
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'assets/img/source');
const OUT_DIR = path.join(ROOT, 'assets/img');

const ICON_MARK_D =
  'M64 64H96V200A24 24 0 0 0 144 200V128H176V200A24 24 0 0 0 224 200V128H256V200A56 56 0 0 1 160 239.19A56 56 0 0 1 64 200Z';
const ICON_DOT_CX = '200';
const ICON_DOT_CY = '200';
const ICON_DOT_R = '16';
const NAVY = '#0F2A43';
const CORAL = '#FF6B4A';
const WHITE = '#FFFFFF';

const ICON_SOURCE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">
  <rect width="320" height="320" fill="${WHITE}"/>
  <path d="${ICON_MARK_D}" fill="${NAVY}"/>
  <circle cx="${ICON_DOT_CX}" cy="${ICON_DOT_CY}" r="${ICON_DOT_R}" fill="${CORAL}"/>
</svg>
`;

fs.mkdirSync(SRC_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

// Ensure locweb-icon.svg exists from exact spec geometry if not supplied.
const iconSrcPath = path.join(SRC_DIR, 'locweb-icon.svg');
if (!fs.existsSync(iconSrcPath)) {
  fs.writeFileSync(iconSrcPath, ICON_SOURCE_SVG, 'utf8');
  console.log('Created assets/img/source/locweb-icon.svg from exact spec geometry.');
}

// Copy untouched locweb-icon.svg as /favicon.svg (white tile keeps it visible on dark browser UIs).
fs.copyFileSync(iconSrcPath, path.join(ROOT, 'favicon.svg'));

function stripMetadataAndBg(svg) {
  return svg
    .replace(/\s+xmlns:c2pa="[^"]*"/g, '')
    .replace(/<metadata[\s\S]*?<\/metadata>\s*/gi, '')
    .replace(/<rect[^>]*fill="#(?:fff|ffffff|FFF|FFFFFF)"[^>]*\/?>\s*/gi, '');
}

function addIdsAndA11y(svg, viewBox, title = 'Locweb Studio') {
  let out = svg;
  // Replace or add root SVG attributes cleanly
  out = out.replace(/<svg([^>]*)>/, (_match, attrs) => {
    let cleaned = attrs
      .replace(/\s+viewBox="[^"]*"/g, '')
      .replace(/\s+role="[^"]*"/g, '')
      .replace(/\s+aria-label="[^"]*"/g, '')
      .replace(/\s+width="[^"]*"/g, '')
      .replace(/\s+height="[^"]*"/g, '');
    const parts = viewBox.split(/\s+/).map(Number);
    const w = parts[2];
    const h = parts[3];
    return `<svg${cleaned} viewBox="${viewBox}" width="${w}" height="${h}" role="img" aria-label="${title}">\n  <title>${title}</title>`;
  });
  // Add id="logo-mark" to first navy/white path matching icon mark, id="logo-dot" to coral circle
  if (!/id="logo-mark"/.test(out)) {
    out = out.replace(/<path\s/, '<path id="logo-mark" ');
  }
  if (!/id="logo-dot"/.test(out)) {
    out = out.replace(/<circle\s/, '<circle id="logo-dot" ');
  }
  return out;
}

function reverseColors(svg) {
  return svg.replace(/fill="#0[fF]2[aA]43"/g, `fill="${WHITE}"`);
}

// Icon exact artwork bounds:
// x: 64..256 (width 192), y: 64..256 (height 192 — arc bottom at cy=200 + r=56 = 256)
// Add >= 4 units padding -> 8 units padding: viewBox="56 56 208 208"
const ICON_VIEWBOX = '56 56 208 208';

function deriveIcon() {
  const raw = fs.readFileSync(iconSrcPath, 'utf8');
  const stripped = stripMetadataAndBg(raw);
  const derived = addIdsAndA11y(stripped, ICON_VIEWBOX);
  const reversed = reverseColors(derived);
  fs.writeFileSync(path.join(OUT_DIR, 'logo-icon.svg'), derived.trim() + '\n', 'utf8');
  fs.writeFileSync(path.join(OUT_DIR, 'logo-icon-reversed.svg'), reversed.trim() + '\n', 'utf8');
}

function buildHorizontalFallback(isReversed) {
  const fg = isReversed ? WHITE : NAVY;
  // Cropped bounds matching locweb-horizontal.png (949.22 x 320 ratio):
  // Icon occupies x=64..256, y=64..256 (cropped with 8px pad -> x=56..896, y=56..264)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="56 56 840 208" width="840" height="208" role="img" aria-label="Locweb Studio">
  <title>Locweb Studio</title>
  <path id="logo-mark" d="${ICON_MARK_D}" fill="${fg}"/>
  <circle id="logo-dot" cx="${ICON_DOT_CX}" cy="${ICON_DOT_CY}" r="${ICON_DOT_R}" fill="${CORAL}"/>
  <text x="308" y="189" fill="${fg}" font-family="Manrope, 'Helvetica Neue', Arial, sans-serif" font-size="168" font-weight="700" letter-spacing="-0.03em">locweb</text>
  <text x="314" y="253" fill="${fg}" font-family="Manrope, 'Helvetica Neue', Arial, sans-serif" font-size="68" font-weight="500" letter-spacing="0.06em">studio</text>
</svg>
`;
}

function buildStackedFallback(isReversed) {
  const fg = isReversed ? WHITE : NAVY;
  // Mark centered above wordmark, generous padding >= 8 units around bounds
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 440" width="600" height="440" role="img" aria-label="Locweb Studio">
  <title>Locweb Studio</title>
  <g transform="translate(140, -44)">
    <path id="logo-mark" d="${ICON_MARK_D}" fill="${fg}"/>
    <circle id="logo-dot" cx="${ICON_DOT_CX}" cy="${ICON_DOT_CY}" r="${ICON_DOT_R}" fill="${CORAL}"/>
  </g>
  <text x="300" y="346" text-anchor="middle" fill="${fg}" font-family="Manrope, 'Helvetica Neue', Arial, sans-serif" font-size="152" font-weight="700" letter-spacing="-0.03em">locweb</text>
  <text x="300" y="418" text-anchor="middle" fill="${fg}" font-family="Manrope, 'Helvetica Neue', Arial, sans-serif" font-size="62" font-weight="500" letter-spacing="0.14em">studio</text>
</svg>
`;
}

function deriveFromSuppliedOrFallback(sourceName, outBase, fallbackFn) {
  const srcPath = path.join(SRC_DIR, sourceName);
  if (fs.existsSync(srcPath)) {
    const raw = fs.readFileSync(srcPath, 'utf8');
    const vbMatch = raw.match(/viewBox="([^"]+)"/);
    const viewBox = vbMatch ? vbMatch[1] : '0 0 320 320';
    const derived = addIdsAndA11y(stripMetadataAndBg(raw), viewBox);
    const reversed = reverseColors(derived);
    fs.writeFileSync(path.join(OUT_DIR, `${outBase}.svg`), derived.trim() + '\n', 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, `${outBase}-reversed.svg`), reversed.trim() + '\n', 'utf8');
    console.log(`Derived ${outBase}.svg and ${outBase}-reversed.svg from supplied ${sourceName}.`);
  } else {
    fs.writeFileSync(path.join(OUT_DIR, `${outBase}.svg`), fallbackFn(false), 'utf8');
    fs.writeFileSync(path.join(OUT_DIR, `${outBase}-reversed.svg`), fallbackFn(true), 'utf8');
    console.log(
      `Generated ${outBase}.svg and ${outBase}-reversed.svg using exact icon geometry + wordmark (awaiting supplied ${sourceName}).`
    );
  }
}

deriveIcon();
deriveFromSuppliedOrFallback('locweb-horizontal.svg', 'logo-horizontal', buildHorizontalFallback);
deriveFromSuppliedOrFallback('locweb-stacked.svg', 'logo-stacked', buildStackedFallback);

console.log('Done generating logo SVG assets.');
