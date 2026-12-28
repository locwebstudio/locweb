#!/usr/bin/env node
/**
 * Clean static Cloudflare Pages build script (Node built-ins only).
 * Empties dist/ and copies only the static deployable files,
 * excluding assets/tools and assets/img/source.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

const ITEMS = [
  'index.html',
  '404.html',
  'demo',
  'assets',
  'favicon.svg',
  '_headers',
  'robots.txt',
  'sitemap.xml',
];

const EXCLUDE_PREFIXES = [
  path.join('assets', 'tools'),
  path.join('assets', 'img', 'source'),
];

function isExcluded(absSrc) {
  const rel = path.relative(ROOT, absSrc);
  return EXCLUDE_PREFIXES.some((prefix) => rel === prefix || rel.startsWith(prefix + path.sep));
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

let fileCount = 0;

function copyEntry(src, dest) {
  if (isExcluded(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      copyEntry(path.join(src, name), path.join(dest, name));
    }
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  fileCount += 1;
}

for (const rel of ITEMS) {
  const src = path.join(ROOT, rel);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required site file or folder: ${rel}`);
  }
  copyEntry(src, path.join(DIST, rel));
}

console.log(`Built static site into dist/ (${fileCount} files).`);
