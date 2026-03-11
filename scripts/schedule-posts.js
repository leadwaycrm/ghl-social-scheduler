#!/usr/bin/env node
/**
 * schedule-posts.js
 * Creates scheduled posts in GHL Social Planner via the MCP API.
 *
 * Usage:
 *   node schedule-posts.js --posts '[{...}]'
 *
 * Post object:
 *   {
 *     id:       string,              // e.g. "01"
 *     name:     string,              // display name
 *     type:     "post"|"story"|"reel",
 *     date:     string,              // ISO UTC, e.g. "2026-03-12T14:00:00.000Z"
 *     url:      string,              // CDN URL from upload-media.js
 *     caption:  string,              // caption with hashtags (ignored for stories)
 *     accounts: string[],            // ["fb","ig","li"] or full account IDs
 *   }
 *
 * Shorthand account keys: "fb" = Facebook, "ig" = Instagram, "li" = LinkedIn, "tt" = TikTok
 *
 * Setup: replace ALL placeholder values below with your actual GHL credentials and account IDs.
 * You can also use environment variables: GHL_TOKEN, LOCATION_ID, USER_ID.
 */

const https = require('https');

// ─── YOUR CREDENTIALS ─────────────────────────────────────────────────────────
const GHL_TOKEN   = process.env.GHL_TOKEN   || 'YOUR_PRIVATE_INTEGRATION_TOKEN';
const LOCATION_ID = process.env.LOCATION_ID || 'YOUR_LOCATION_ID';
const USER_ID     = process.env.USER_ID     || 'YOUR_USER_ID';
const MCP_URL     = 'https://services.leadconnectorhq.com/mcp/';

// ─── YOUR CONNECTED ACCOUNT IDs ───────────────────────────────────────────────
// Find these in GHL → Social Planner → Connected Accounts
// or call the MCP tool: social-media-posting_get-accounts
const ACCOUNT_MAP = {
  fb: 'YOUR_FACEBOOK_PAGE_ACCOUNT_ID',
  ig: 'YOUR_INSTAGRAM_PROFILE_ACCOUNT_ID',
  li: 'YOUR_LINKEDIN_PAGE_ACCOUNT_ID',
  tt: 'YOUR_TIKTOK_BUSINESS_ACCOUNT_ID',
};

const DEFAULT_ACCOUNTS = [ACCOUNT_MAP.fb, ACCOUNT_MAP.ig, ACCOUNT_MAP.li];
// ──────────────────────────────────────────────────────────────────────────────

function resolveAccounts(accounts) {
  if (!accounts || accounts.length === 0) return DEFAULT_ACCOUNTS;
  return accounts.map((a) => ACCOUNT_MAP[a] || a); // resolve shorthand or use full ID
}

function schedulePost(post) {
  return new Promise((resolve) => {
    const accountIds = resolveAccounts(post.accounts);

    const args = {
      path_locationId: LOCATION_ID,
      body_accountIds: accountIds,
      body_media: post.url ? [{ url: post.url, type: 'image/png' }] : [],
      body_status: 'scheduled',
      body_scheduleDate: post.date,
      body_type: post.type || 'post',
      body_userId: USER_ID,
    };

    // Stories don't support captions (Instagram/Facebook API limitation)
    if (post.caption && post.type !== 'story') {
      args.body_summary = post.caption;
    }

    const payload = JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now() + Math.floor(Math.random() * 1000),
      method: 'tools/call',
      params: {
        name: 'social-media-posting_create-post',
        arguments: args,
      },
    });

    const url = new URL(MCP_URL);
    const req = https.request({
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${GHL_TOKEN}`,
        locationId: LOCATION_ID,
        'Content-Length': Buffer.byteLength(payload),
      },
    }, (res) => {
      let raw = '';
      res.on('data', (d) => { raw += d; });
      res.on('end', () => {
        const line = raw.split('\n').find((l) => l.startsWith('data: '));
        if (!line) {
          console.error(`  [ERR] [${post.id}] No SSE data in response`);
          resolve({ id: post.id, success: false, error: 'No SSE data' });
          return;
        }
        try {
          const json = JSON.parse(line.slice(6));
          const text = json.result?.content?.[0]?.text;
          const data = JSON.parse(text);

          if (data.status === 201) {
            const p = data.data?.results?.post;
            const postObj = Array.isArray(p) ? p[0] : p;
            const postId = postObj?._id || postObj?.id;
            console.log(`  [OK] [${post.id}] ${post.name} → ${post.date}${postId ? ` | GHL ID: ${postId}` : ''}`);
            resolve({ id: post.id, success: true, ghlId: postId, date: post.date });
          } else {
            const msg = JSON.stringify(data.data?.message || data);
            console.error(`  [ERR] [${post.id}] ${msg}`);
            resolve({ id: post.id, success: false, error: msg });
          }
        } catch (e) {
          console.error(`  [ERR] [${post.id}] Parse error:`, raw.slice(0, 200));
          resolve({ id: post.id, success: false, error: 'Parse error' });
        }
      });
    });

    req.on('error', (e) => {
      console.error(`  [ERR] [${post.id}] Request error:`, e.message);
      resolve({ id: post.id, success: false, error: e.message });
    });

    req.write(payload);
    req.end();
  });
}

async function schedulePostsBatch(posts) {
  const results = [];
  for (const post of posts) {
    const result = await schedulePost(post);
    results.push(result);
    await new Promise((r) => setTimeout(r, 700)); // avoid rate limits
  }

  // Summary
  const ok = results.filter((r) => r.success);
  const fail = results.filter((r) => !r.success);
  console.log(`\n  Scheduled: ${ok.length}/${results.length}`);
  if (fail.length > 0) {
    console.log(`  Failed: ${fail.map((r) => `[${r.id}] ${r.error}`).join(', ')}`);
  }
  return results;
}

// CLI mode
if (require.main === module) {
  const args = process.argv.slice(2);
  const postsIdx = args.indexOf('--posts');

  if (postsIdx === -1) {
    console.error('Usage: node schedule-posts.js --posts \'[{...}]\'');
    process.exit(1);
  }

  const posts = JSON.parse(args[postsIdx + 1]);
  schedulePostsBatch(posts)
    .then((results) => {
      console.log('\nResults:', JSON.stringify(results, null, 2));
    })
    .catch((err) => {
      console.error('Error:', err.message);
      process.exit(1);
    });
}

module.exports = { schedulePost, schedulePostsBatch, ACCOUNT_MAP, DEFAULT_ACCOUNTS };
