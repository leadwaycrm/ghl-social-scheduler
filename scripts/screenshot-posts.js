#!/usr/bin/env node
/**
 * screenshot-posts.js
 * Takes high-quality PNG screenshots of HTML design files using Puppeteer.
 *
 * Usage:
 *   node screenshot-posts.js --posts '[{...}]' --outDir "./exports"
 *
 * Or import as module:
 *   const { screenshotPosts } = require('./screenshot-posts');
 *
 * Posts array item:
 *   { id: string, file: string (absolute or relative path), w: number, h: number }
 *
 * Output: {outDir}/post-{id}.png at 2x resolution (deviceScaleFactor: 2)
 *
 * Dependencies: npm install puppeteer
 */

const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');

async function screenshotPosts(posts, outDir) {
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const results = [];

  for (const post of posts) {
    const filePath = path.isAbsolute(post.file) ? post.file : path.resolve(process.cwd(), post.file);
    const outPath = path.join(outDir, `post-${post.id}.png`);

    if (!fs.existsSync(filePath)) {
      console.error(`  [SKIP] File not found: ${filePath}`);
      results.push({ id: post.id, success: false, error: 'File not found' });
      continue;
    }

    const page = await browser.newPage();
    await page.setViewport({ width: post.w, height: post.h, deviceScaleFactor: 2 });

    const fileUrl = 'file:///' + filePath.replace(/\\/g, '/');
    await page.goto(fileUrl, { waitUntil: 'networkidle0', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 1500)); // let fonts/animations settle

    await page.screenshot({
      path: outPath,
      type: 'png',
      clip: { x: 0, y: 0, width: post.w, height: post.h },
    });

    await page.close();
    console.log(`  [OK] post-${post.id}.png (${post.w}x${post.h} @2x) → ${outPath}`);
    results.push({ id: post.id, success: true, path: outPath });
  }

  await browser.close();
  return results;
}

// CLI mode
if (require.main === module) {
  const args = process.argv.slice(2);
  const postsIdx = args.indexOf('--posts');
  const outDirIdx = args.indexOf('--outDir');

  if (postsIdx === -1 || outDirIdx === -1) {
    console.error('Usage: node screenshot-posts.js --posts \'[{...}]\' --outDir "./exports"');
    process.exit(1);
  }

  const posts = JSON.parse(args[postsIdx + 1]);
  const outDir = path.resolve(args[outDirIdx + 1]);

  screenshotPosts(posts, outDir)
    .then((results) => {
      console.log('\nResults:', JSON.stringify(results, null, 2));
    })
    .catch((err) => {
      console.error('Error:', err.message);
      process.exit(1);
    });
}

module.exports = { screenshotPosts };
