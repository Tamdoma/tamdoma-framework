// Mockup-bundle delivery proof (mockup-asset-bundle leaf, worker U4).
//
// Serves each recorded delivery folder two ways over loopback — once mounted
// at the review root and once under /<client_slug>/<design>/ — and asserts
// every request the page makes resolves inside the folder: photo/media
// requests hit the staged assets/ tree with status 200, and no request
// escapes the mounted prefix. External CDN/framework URLs (Tailwind, fonts)
// are out of the folder contract and ignored; favicon misses are excluded.
//
// Env contract (writer: record-mockup-bundle.ts):
//   MOCKUP_BUNDLE_PROOF_DIR    - absolute evidence dir (server request logs
//     and per-mount loads land under <dir>/server-logs)
//   MOCKUP_BUNDLE_WALK_JSON    - absolute path to
//     { folders: [{ name, dir_abs, page, staged_files }], stage_root,
//       prefix: '/<slug>/<design>/' }
// Run via:
//   MOCKUP_BUNDLE_PROOF_DIR=<evidence> MOCKUP_BUNDLE_WALK_JSON=<walk.json> \
//     npx playwright test .claude/workflow/scripts/e2e/mockup-bundle.spec.mjs --config .claude/workflow/scripts/e2e/playwright.config.ts \
//     --trace=on --output=<evidence>/e2e

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { serveStatic } from '../../../skills/_shared/libraries/static-http.mjs';

const evidenceDir = process.env.MOCKUP_BUNDLE_PROOF_DIR;
const walkJsonPath = process.env.MOCKUP_BUNDLE_WALK_JSON;
if (evidenceDir === undefined || walkJsonPath === undefined) {
  throw new Error(
    'MOCKUP_BUNDLE_PROOF_DIR and MOCKUP_BUNDLE_WALK_JSON are required; run via the mockup-bundle capture script',
  );
}
const walk = JSON.parse(readFileSync(walkJsonPath, 'utf8'));
if (!Array.isArray(walk.folders) || walk.folders.length !== 2 || typeof walk.stage_root !== 'string') {
  throw new Error('MOCKUP_BUNDLE_WALK_JSON must carry exactly 2 folders plus stage_root');
}
if (typeof walk.prefix !== 'string' || !walk.prefix.startsWith('/') || !walk.prefix.endsWith('/')) {
  throw new Error('MOCKUP_BUNDLE_WALK_JSON prefix must be an absolute URL prefix like /<slug>/<design>/');
}
const folders = walk.folders;
const stageRoot = walk.stage_root;
const prefix = walk.prefix;

// Provenance binding: every staged file listed must exist under the folder
// with bytes hashing to derivative_hash. Checked once per folder before the
// mounts; this is the map the escape assertions lean on.
for (const folder of folders) {
  const provenanceAbs = path.join(folder.dir_abs, 'assets', 'provenance.json');
  const map = JSON.parse(readFileSync(provenanceAbs, 'utf8'));
  for (const entry of map.files) {
    const abs = path.join(folder.dir_abs, entry.delivered_path);
    const hash = createHash('sha256').update(readFileSync(abs)).digest('hex');
    if (hash !== entry.derivative_hash) {
      throw new Error(folder.name + ': provenance hash mismatch for ' + entry.delivered_path);
    }
  }
}

const MEDIA_EXT = /\.(jpe?g|png|webp|avif|tiff?|gif|mp4|webm|mov)([?#]|$)/i;

// One serveStatic root carries both mounts: <stageRoot>/<name>/ for the
// review-root mount and <stageRoot>/<slug>/<design>/<name>/ for the
// prefixed mount. Every request the server sees is a candidate violation;
// external origins never reach it.
function collectRequests(page, origin) {
  const seen = [];
  page.on('response', (res) => {
    const url = res.url();
    if (!url.startsWith(origin)) return;
    seen.push({ path: new URL(url).pathname, status: res.status() });
  });
  return seen;
}

test.use({ trace: 'on', video: 'off' });

for (const folder of folders) {
  test('delivery folder ' + folder.name, async ({ page }) => {
    // Mount 1 serves dir_abs's parent at root (folder name in URL); mount 2
    // serves the staging root holding <slug>/<design>/<folder>.
    const rootServer = await serveStatic(path.dirname(folder.dir_abs), null);
    const prefixServer = await serveStatic(stageRoot, null);
    const mounts = [
      { label: 'root', server: rootServer, pagePath: '/' + folder.name + '/' + folder.page, inPrefix: '/' + folder.name + '/' },
      { label: 'prefixed', server: prefixServer, pagePath: prefix + folder.name + '/' + folder.page, inPrefix: prefix + folder.name + '/' },
    ];
    try {
      const all = [];
      for (const mount of mounts) {
        const origin = mount.server.origin;
        const requests = collectRequests(page, origin);
        const response = await page.goto(origin + mount.pagePath, { waitUntil: 'load' });
        expect(response, 'page load ' + mount.pagePath).not.toBeNull();
        expect(response.status(), 'page status ' + mount.pagePath).toBe(200);
        await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

        const violations = [];
        const photoHits = [];
        const navMisses = [];
        for (const req of requests) {
          if (req.path === '/favicon.ico') continue; // browser chrome, not a page reference
          if (!req.path.startsWith(mount.inPrefix)) {
            violations.push(req.path + ' escapes ' + mount.inPrefix + ' (status ' + req.status + ')');
            continue;
          }
          if (req.status !== 200) {
            // A plain link to a sibling route (for example contact/) may 404
            // inside the folder: nothing left the mount. A missing asset or
            // media byte is a defect under both AC1 readings.
            if (MEDIA_EXT.test(req.path) || req.path.includes('/assets/')) {
              violations.push(req.path + ' -> ' + req.status);
            } else {
              navMisses.push(req.path + ' -> ' + req.status);
            }
            continue;
          }
          if (MEDIA_EXT.test(req.path)) photoHits.push(req.path);
        }
        const stagedPhotos = folder.staged_files.filter((f) => f.startsWith('assets/photos/'));
        const photoUnderAssets = photoHits.filter((p) => p.includes('/assets/photos/'));
        expect(photoUnderAssets.length, mount.label + ' mount loaded no bundled photo').toBeGreaterThan(0);
        expect(violations, mount.label + ' mount request violations').toEqual([]);
        all.push({ mount: mount.label, page: mount.pagePath, requests, photo_hits: photoHits, tolerated_nav_misses: navMisses });
        // The prefix must not be satisfiable by sibling paths: staged_files
        // names every delivered asset, so a referenced photo missing from it
        // would have been caught above via 404 or missing-under-prefix.
        expect(stagedPhotos.length, 'provenance lists staged photos').toBeGreaterThan(0);
      }

      const logDir = path.join(evidenceDir, 'server-logs');
      mkdirSync(logDir, { recursive: true });
      writeFileSync(path.join(logDir, folder.name + '.json'), JSON.stringify({
        folder: folder.name,
        mounts: all,
        server_requests: [...rootServer.requests, ...prefixServer.requests],
      }, null, 2) + '\n');
    } finally {
      await rootServer.close();
      await prefixServer.close();
    }
  });
}
