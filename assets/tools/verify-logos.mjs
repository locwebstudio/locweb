#!/usr/bin/env node
/**
 * Verifies that every derived logo SVG preserves byte-identical path "d" strings
 * and circle cx/cy/r attributes from its source SVG, strips metadata/white bg,
 * keeps #FF6B4A coral dot, uses #FFFFFF on reversed variants, and stays < 10 KB.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'assets/img/source');
const OUT_DIR = path.join(ROOT, 'assets/img');

const EXPECTED_ICON_D =
  'M64 64H96V200A24 24 0 0 0 144 200V128H176V200A24 24 0 0 0 224 200V128H256V200A56 56 0 0 1 160 239.19A56 56 0 0 1 64 200Z';

function extractAttrs(svg, tag, attr) {
  const re = new RegExp(`<${tag}[^>]*\\b${attr}="([^"]*)"[^>]*>`, 'g');
  const values = [];
  let m;
  while ((m = re.exec(svg)) !== null) values.push(m[1]);
  return values;
}

function fail(msg) {
  console.error('FAIL:', msg);
  process.exitCode = 1;
}

const pairs = [
  ['locweb-icon.svg', 'logo-icon.svg', false],
  ['locweb-icon.svg', 'logo-icon-reversed.svg', true],
  ['locweb-horizontal.svg', 'logo-horizontal.svg', false],
  ['locweb-horizontal.svg', 'logo-horizontal-reversed.svg', true],
  ['locweb-stacked.svg', 'logo-stacked.svg', false],
  ['locweb-stacked.svg', 'logo-stacked-reversed.svg', true],
];

for (const [srcFile, outFile, isReversed] of pairs) {
  const outPath = path.join(OUT_DIR, outFile);
  if (!fs.existsSync(outPath)) {
    fail(`Missing ${outFile}`);
    continue;
  }
  const outBytes = fs.statSync(outPath).size;
  if (outBytes >= 10240) {
    fail(`${outFile} is ${outBytes} bytes (must be < 10 KB)`);
  }
  const outSvg = fs.readFileSync(outPath, 'utf8');

  if (/<metadata/i.test(outSvg)) fail(`${outFile} still contains <metadata>`);
  if (/xmlns:c2pa/i.test(outSvg)) fail(`${outFile} still contains xmlns:c2pa`);
  if (/<rect[^>]*fill="#(?:fff|ffffff)"/i.test(outSvg)) fail(`${outFile} still contains white background <rect>`);
  if (!/role="img"/.test(outSvg) || !/aria-label="Locweb Studio"/.test(outSvg)) {
    fail(`${outFile} missing role="img" aria-label="Locweb Studio"`);
  }
  if (!/<title>Locweb Studio<\/title>/.test(outSvg)) fail(`${outFile} missing <title>Locweb Studio</title>`);
  if (!/id="logo-mark"/.test(outSvg) || !/id="logo-dot"/.test(outSvg)) {
    fail(`${outFile} missing #logo-mark or #logo-dot`);
  }

  const outPaths = extractAttrs(outSvg, 'path', 'd');
  const outCx = extractAttrs(outSvg, 'circle', 'cx');
  const outCy = extractAttrs(outSvg, 'circle', 'cy');
  const outR = extractAttrs(outSvg, 'circle', 'r');

  const srcPath = path.join(SRC_DIR, srcFile);
  if (fs.existsSync(srcPath)) {
    const srcSvg = fs.readFileSync(srcPath, 'utf8');
    const srcPaths = extractAttrs(srcSvg, 'path', 'd');
    const srcCx = extractAttrs(srcSvg, 'circle', 'cx');
    const srcCy = extractAttrs(srcSvg, 'circle', 'cy');
    const srcR = extractAttrs(srcSvg, 'circle', 'r');
    if (JSON.stringify(srcPaths) !== JSON.stringify(outPaths)) {
      fail(`${outFile} path "d" mismatch vs ${srcFile}`);
    }
    if (
      JSON.stringify(srcCx) !== JSON.stringify(outCx) ||
      JSON.stringify(srcCy) !== JSON.stringify(outCy) ||
      JSON.stringify(srcR) !== JSON.stringify(outR)
    ) {
      fail(`${outFile} circle cx/cy/r mismatch vs ${srcFile}`);
    }
  } else {
    // Fallback mode: verify exact icon geometry from spec is byte-identical
    if (outPaths[0] !== EXPECTED_ICON_D) {
      fail(`${outFile} icon path "d" does not match exact spec geometry`);
    }
    if (outCx[0] !== '200' || outCy[0] !== '200' || outR[0] !== '16') {
      fail(`${outFile} icon circle cx/cy/r does not match exact spec geometry`);
    }
  }

  if (isReversed) {
    if (/fill="#0[fF]2[aA]43"/.test(outSvg)) fail(`${outFile} still contains navy fill #0F2A43`);
    if (!/fill="#FFFFFF"/.test(outSvg)) fail(`${outFile} missing reversed white fill #FFFFFF`);
  }
  if (!/fill="#FF6B4A"/.test(outSvg)) fail(`${outFile} missing coral dot fill #FF6B4A`);

  console.log(`PASS: ${outFile} (${outBytes} bytes)`);
}

// Verify favicon.svg matches source locweb-icon.svg byte-for-byte
const fav = fs.readFileSync(path.join(ROOT, 'favicon.svg'));
const iconSrc = fs.readFileSync(path.join(SRC_DIR, 'locweb-icon.svg'));
if (!fav.equals(iconSrc)) fail('favicon.svg is not byte-identical to assets/img/source/locweb-icon.svg');
else console.log(`PASS: favicon.svg matches locweb-icon.svg (${fav.length} bytes)`);

if (!process.exitCode) {
  console.log('All logo verifications passed.');
}
