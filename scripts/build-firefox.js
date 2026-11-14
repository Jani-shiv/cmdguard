#!/usr/bin/env node
/*
 * Builds Firefox extension package from source.
 * Creates a zip file ready for Firefox Add-ons submission.
 *
 * Usage: npm run build:firefox
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const FIREFOX_DIR = path.join(DIST_DIR, 'firefox');

const FILES_TO_COPY = [
  'manifest.firefox.json',
  'src/engine.js',
  'src/rules.bundle.js',
  'src/content.js',
  'src/content.css',
  'src/popup.html',
  'src/popup.js',
  'src/popup.css',
  'icons/icon16.png',
  'icons/icon32.png',
  'icons/icon48.png',
  'icons/icon128.png'
];

function buildFirefox() {
  console.log('Building Firefox extension...');

  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  if (fs.existsSync(FIREFOX_DIR)) {
    fs.rmSync(FIREFOX_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(FIREFOX_DIR, { recursive: true });

  for (const file of FILES_TO_COPY) {
    const src = path.join(ROOT, file);
    const dest = path.join(FIREFOX_DIR, file);
    const destDir = path.dirname(dest);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }
    fs.copyFileSync(src, dest);
    console.log(`Copied ${file}`);
  }

  const manifestSrc = path.join(FIREFOX_DIR, 'manifest.firefox.json');
  const manifestDest = path.join(FIREFOX_DIR, 'manifest.json');
  fs.renameSync(manifestSrc, manifestDest);
  console.log('Renamed manifest.firefox.json to manifest.json');

  const zipPath = path.join(DIST_DIR, 'cmdguard-firefox-v0.2.0.zip');
  if (fs.existsSync(zipPath)) {
    fs.unlinkSync(zipPath);
  }

  try {
    if (process.platform === 'win32') {
      const psScript = `
        Add-Type -AssemblyName System.IO.Compression.FileSystem
        [IO.Compression.ZipFile]::CreateFromDirectory('${FIREFOX_DIR.replace(/\\/g, '\\\\')}', '${zipPath.replace(/\\/g, '\\\\')}')
      `;
      execSync(`powershell -NoProfile -Command "${psScript}"`, { stdio: 'inherit' });
    } else {
      execSync(`cd "${FIREFOX_DIR}" && zip -r "${zipPath}" .`, { stdio: 'inherit' });
    }
    console.log(`\nCreated ${path.relative(ROOT, zipPath)}`);
  } catch (e) {
    console.error('Failed to create zip. Make sure zip is installed (or PowerShell on Windows).');
    process.exit(1);
  }

  console.log('\nFirefox extension package ready for submission!');
  console.log(`Package: ${path.relative(ROOT, zipPath)}`);
}

if (require.main === module) {
  buildFirefox();
}

module.exports = { buildFirefox };