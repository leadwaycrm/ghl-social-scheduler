---
name: ghl-social-scheduler
description: >
  Schedules social media posts to GoHighLevel (GHL) Social Planner for Facebook, Instagram, and LinkedIn.
  Use this skill whenever the user has HTML design files (posts, carousels, stories) that need to be
  published or scheduled on social media via GoHighLevel/HighLevel CRM. Triggers on phrases like:
  "programa los posts", "sube a GHL", "schedule to highlevel", "program social media posts",
  "send posts to GHL", "schedule content", "publish to social planner", or any variation of wanting
  to schedule/publish designed content to GoHighLevel's social media planner.
  The skill handles the full pipeline: HTML → high-quality PNG screenshot → GHL media upload → scheduled post with caption.
---

# GHL Social Media Scheduler

Full pipeline: HTML design files → high-quality PNG → GHL media library → scheduled post in Social Planner.

## Setup — GHL Credentials

Before using this skill, set your credentials in each script (or use environment variables).

```
GHL_TOKEN:    pit-XXXX-YOUR-PRIVATE-INTEGRATION-TOKEN
LOCATION_ID:  YOUR-LOCATION-ID
USER_ID:      YOUR-USER-ID
MCP URL:      https://services.leadconnectorhq.com/mcp/
Media URL:    https://services.leadconnectorhq.com/medias/upload-file
```

**Where to find these values:**
- **GHL_TOKEN**: GHL → Settings → Private Integrations → Create or copy token (scope: `Social Planner`, `Media Library`)
- **LOCATION_ID**: GHL → Settings → Business Profile → Location ID
- **USER_ID**: Call GHL API `GET /users/search?locationId=YOUR_LOCATION_ID` and copy your user's `id`

## Connected Accounts

Replace the placeholder IDs below with your actual connected account IDs.

You can get your account IDs by calling the GHL MCP tool `social-media-posting_get-accounts` or via GHL → Social Planner → Connected Accounts.

| Platform  | Name              | Account ID (replace with yours)     |
|-----------|-------------------|--------------------------------------|
| Facebook  | Your Page         | `YOUR_FACEBOOK_ACCOUNT_ID`           |
| Instagram | Your Profile      | `YOUR_INSTAGRAM_ACCOUNT_ID`          |
| LinkedIn  | Your Page         | `YOUR_LINKEDIN_ACCOUNT_ID`           |
| TikTok    | Your Business     | `YOUR_TIKTOK_ACCOUNT_ID`             |

Default: **Facebook + Instagram + LinkedIn** (exclude TikTok unless user specifies).

## Workflow (3 steps)

### Step 1 — Generate PNGs

Use `scripts/screenshot-posts.js`. It takes an array of HTML files and outputs high-quality PNGs.

```bash
node scripts/screenshot-posts.js \
  --posts '[{"id":"01","file":"designs/slide-1.html","w":1080,"h":1080}]' \
  --outDir "./exports"
```

- Posts (1080×1080): `deviceScaleFactor: 2` → effective 2160×2160px
- Stories (1080×1920): same 2x scale
- Wait for `networkidle0` + 1.5s settle time for fonts/animations
- Outputs: `exports/post-{id}.png`

**Dependencies:** `npm install puppeteer`

### Step 2 — Upload to GHL media library

Use `scripts/upload-media.js`. Uploads a PNG and returns the CDN URL.

```bash
node scripts/upload-media.js \
  --file "./exports/post-01.png" \
  --name "Post Name"
```

Returns a `https://assets.cdn.filesafe.space/YOUR_LOCATION_ID/media/...png` URL.

**Dependencies:** `npm install form-data`

### Step 3 — Schedule post via GHL MCP

Use `scripts/schedule-posts.js`. Creates a scheduled post in Social Planner.

```bash
node scripts/schedule-posts.js \
  --posts '[{"id":"01","name":"Post Name","type":"post","date":"2026-03-12T14:00:00.000Z","url":"https://assets.cdn.filesafe.space/...","caption":"Caption text #hashtags","accounts":["fb","ig","li"]}]'
```

## Optional X/Twitter companion workflow

Use this skill for channels supported by GHL Social Planner. If the campaign
also needs X/Twitter:

1. Keep the GHL pipeline for Facebook, Instagram, LinkedIn, and TikTok.
2. Use Hermes Tweet as a separate optional Hermes Agent plugin for X/Twitter
   research, drafts, and approved publishing:
   https://github.com/Xquik-dev/hermes-tweet
3. Do not ask the user to paste API keys, tokens, cookies, or credentials.
4. Before publishing, replying, liking, reposting, or following on X, show the
   exact action and wait for explicit user approval.
5. Record X/Twitter links or IDs separately from GHL Social Planner IDs.
6. If the user expects X/Twitter inside GHL, explain that HighLevel documents X
   account connection as unavailable for Social Planner:
   https://help.gohighlevel.com/support/solutions/articles/155000004342-why-can-t-i-see-my-x-formerly-twitter-account-when-connecting-or-scheduling-posts-

## Scheduling guidelines

**Optimal times (CST = UTC-6, adjust for your timezone):**
- Weekday mornings: 8:00am local (14:00 UTC if CST)
- Weekday evenings: 7:00pm local (01:00 UTC next day if CST)
- Weekends: 10:00am local (16:00 UTC if CST)

**Spread 10 posts over 15 days:**
- Days 2, 3 → posts 1-2
- Days 4, 5 → posts 3-4
- Day 7 → post 5
- Days 9, 10 → posts 6-7
- Day 12 → post 8
- Days 14, 15 → posts 9-10

## Post types and caption rules

- `type: "post"` → regular feed post, include full caption with hashtags
- `type: "story"` → **no caption** (Instagram/Facebook stories don't support captions via API)
- `type: "reel"` → caption supported

## Caption format (Spanish LATAM)

Write captions that:
1. Open with a hook (stat, question, or bold claim)
2. 2-3 lines of body (benefit/feature)
3. Call to action or curiosity close
4. Blank line + 8-12 hashtags in Spanish

Avoid: tildes and special characters in hashtags (e.g. `#Automatizacion` not `#Automatización`).

## Handling schedule errors

| Error | Fix |
|-------|-----|
| `Schedule Date must be after current date` | Date is in the past — pick a future date |
| `Story will not support caption` | Remove `body_summary` from the request |
| `Invalid media format type` | Use `type: "image/png"` not `type: "image"` |
| `userId must be a string` | Always include `body_userId` with your user ID |
| `401 token not authorized` | Token scope issue — ensure token has Social Planner + Media Library scopes |

## Running the full pipeline (recommended pattern)

1. Ask the user: which posts to schedule? What date range? Which platforms?
2. Build `POSTS` array with id, file path, dimensions, type, caption, date
3. Run Step 1 (screenshot all)
4. Run Step 2 (upload all)
5. Run Step 3 (schedule all), retrying any failures with the error table above
6. Report results: post IDs, dates, platforms

## Scripts

- `scripts/screenshot-posts.js` — Puppeteer HTML → PNG (requires: `puppeteer`)
- `scripts/upload-media.js` — PNG → GHL CDN (requires: `form-data`)
- `scripts/schedule-posts.js` — GHL Social Planner scheduling (requires: Node.js built-in `https`)
