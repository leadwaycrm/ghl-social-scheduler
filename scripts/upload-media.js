#!/usr/bin/env node
/**
 * upload-media.js
 * Uploads a PNG file to GHL media library and returns the CDN URL.
 *
 * Usage:
 *   node upload-media.js --file "./exports/post-01.png" --name "Post Name"
 *
 * Or import as module:
 *   const { uploadMedia } = require('./upload-media');
 *   const url = await uploadMedia('./exports/post-01.png', 'Post name');
 *
 * Returns: CDN URL string or null on failure
 *
 * Setup: replace the placeholders below with your GHL credentials,
 *        or set GHL_TOKEN and LOCATION_ID as environment variables.
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const GHL_TOKEN = process.env.GHL_TOKEN || 'YOUR_PRIVATE_INTEGRATION_TOKEN';
const LOCATION_ID = process.env.LOCATION_ID || 'YOUR_LOCATION_ID';

async function uploadMedia(filePath, name) {
  return new Promise((resolve) => {
    const form = new FormData();
    form.append('file', fs.createReadStream(filePath), {
      filename: path.basename(filePath),
      contentType: 'image/png',
    });
    form.append('name', name || path.basename(filePath, '.png'));

    const options = {
      hostname: 'services.leadconnectorhq.com',
      path: '/medias/upload-file',
      method: 'POST',
      headers: {
        ...form.getHeaders(),
        Authorization: `Bearer ${GHL_TOKEN}`,
        Version: '2021-07-28',
      },
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (d) => { body += d; });
      res.on('end', () => {
        try {
          const json = JSON.parse(body);
          if (res.statusCode === 200 || res.statusCode === 201) {
            const url =
              json.fileUrl ||
              json.url ||
              (json.data && (json.data.fileUrl || json.data.url));
            if (url) {
              console.log(`  [OK] Uploaded: ${url}`);
              resolve(url);
            } else {
              console.error(`  [WARN] Upload succeeded but no URL in response:`, JSON.stringify(json).slice(0, 200));
              resolve(null);
            }
          } else {
            console.error(`  [ERR] Upload failed (${res.statusCode}):`, body.slice(0, 300));
            resolve(null);
          }
        } catch (e) {
          console.error(`  [ERR] Parse error:`, body.slice(0, 200));
          resolve(null);
        }
      });
    });

    req.on('error', (e) => {
      console.error(`  [ERR] Request error:`, e.message);
      resolve(null);
    });

    form.pipe(req);
  });
}

// Batch upload: array of { id, path, name }
async function uploadMediaBatch(items) {
  const results = [];
  for (const item of items) {
    console.log(`  Uploading ${path.basename(item.path)}...`);
    const url = await uploadMedia(item.path, item.name);
    results.push({ id: item.id, url, success: !!url });
    await new Promise((r) => setTimeout(r, 300)); // avoid rate limits
  }
  return results;
}

// CLI mode
if (require.main === module) {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf('--file');
  const nameIdx = args.indexOf('--name');

  if (fileIdx === -1) {
    console.error('Usage: node upload-media.js --file "./exports/post-01.png" [--name "Post name"]');
    process.exit(1);
  }

  const filePath = path.resolve(args[fileIdx + 1]);
  const name = nameIdx !== -1 ? args[nameIdx + 1] : undefined;

  uploadMedia(filePath, name)
    .then((url) => {
      if (url) {
        console.log('\nCDN URL:', url);
      } else {
        console.error('\nUpload failed.');
        process.exit(1);
      }
    })
    .catch((err) => {
      console.error('Error:', err.message);
      process.exit(1);
    });
}

module.exports = { uploadMedia, uploadMediaBatch };
