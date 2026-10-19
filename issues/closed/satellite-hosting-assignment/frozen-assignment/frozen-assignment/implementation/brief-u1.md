# Repair brief U1 (M5): re-record fixture-network sites for the reseeded draws

Worktree: `/home/ivan/.akrogon/worktrees/framework/frozen-assignment-u1` (detached HEAD at the leaf tip; install deps first: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`).

## 1. Goal

Repair merge-rejection M5 from review-B (`2026-10-18 solo merge attempt 9ecc0a2c`): `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (alias `test:satellite-fixture-network`) exits 1 — RUN 1 FAILED at `per-site-audit` with ten site-1 `route_page_missing` violations, then `network-rendered-review` `SITEMAP_PAGE_MISSING` and `network-human-gate` ENOENT `network-deploy-readiness.json`.

Root cause: this leaf made init freeze one `cf_hosting_label` per site into the hashed config, so `config_hash` — and every seeded draw — moved. The checked-in recorded model/external outputs under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/<site>/04-content` and `07-build` still match the OLD seed's sitemap. The fresh sitemap now draws routes with no recorded page/dist files, so the audit and rendered-review rightly refuse.

Fix: re-record the four recorded site trees through the live recipe so recorded 04-content and 07-build are coherent with the CURRENT sitemap/persona/schema/link-plan draws. Precedent on main: `git show 619f16231 --stat` (same class of re-record) and `c348fcb68`.

## 2. Numbered acceptance criteria

1. `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` exits 0: both runs complete every step and the D13 determinism compare has zero mismatches.
2. Every recorded `07-build/dist` route set matches the fresh sitemap: each sitemap `url_path` has its `index.html`, and no orphaned dist route or content page remains.
3. Recorded `04-content` per site: one `.md` per sitemap page (synthesized shape of `reconcileSiteContent`), a contact brief for each contact page carrying the sitemap's `contact_pair`, `chrome.json` nav labels keyed by the sitemap's section roots, `weave-manifest.json`, `refusals.json`, `refusals-explained.md` in the committed shapes.
4. `07-build/` carries `variant-assignment.json` (`source: "seed"`), `favicon-assignment.json` + `dist/favicon.png` (real `commitFavicon` output), `build-record.json` (real `buildRecord.writeBuildRecord` output), and the rendered `dist/`.
5. `07-project/` and `08-domain/` stay byte-identical; `control/` and `00-network/` stay byte-identical.
6. All assertions in the runner keep their current strength — this is a recorded-artifact refresh, no expectation or audit rule changes.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — the failing runner; step table and `execWeaveCopy`/`execBuild`/`execAuditSites`/`execRenderedReview` contracts. Note `REPO` there resolves to the worktree root.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `buildFixtureSites`, `reconcileSiteContent`, `canChrome`, `canChromePlan`, `patchLocalQaAuthors` (the live input builders).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `renderSiteDist` (writes tokens, 06-images, variant-assignment `source: "seed"`, dist).
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `planFavicons`, `commitFavicon`.
- `.claude/skills/_shared/libraries/build-record.ts` — `writeBuildRecord`, `currentBuildInputHashes`.
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` — shows how a real run root + `renderSiteDist` are invoked (`buildFixtureSites` + `fixtureSiteUrl` pattern).
- Committed recording shape: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/` (all files — copy the structure, not the content).
- `ponytail.md` in the implement-issue skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths: `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/` (all four site trees, content refresh only). Nothing else changes — no config, no observations, no runner code, no test code outside recorded bytes.

Recipe (drive it from a temp script under `$TMPDIR` — never a repo file):

1. `ctx = makeRunRoot(<tmp root>)`; `linkOrSandboxClaude(ctx, REPO, null)`; `activateRunRoot(ctx)` — REPO is your worktree root.
2. `buildFixtureSites(ctx, REPO, ["site-1","site-2","site-3","site-4"])` — runs real init (freezes labels into ctx control copy), providers, pools, plan, weave-copy, reconcile, chrome/chrome-plan canning.
3. Per site: `renderSiteDist({ siteId, siteRoot: siteRootOf(ctx, siteId), siteUrl })` where `siteUrl` = `https://` + the ledger's `sites[].domain.name` for that site (committed `dist/index.html` canonical and `robots.txt`/`sitemap.xml` carry the ledger domain — verify against the committed bytes before replacing).
4. Per site favicon: `planFavicons({ networkId: NETWORK_ID, config, ledger, targets: new Map(sites.map(s => [s, rendererVersion])), currentVersion: rendererVersion, favicon_reassign: [] })` then `commitFavicon({ siteId, siteRoot, distDir, favicon: plan.get(siteId), verified: null })`. Read `planFavicons`'s `FaviconPlanEntry` shape first.
5. Per site build record: `writeBuildRecord(siteRoot, { _schema_version: '1.0.0', site_id, renderer_version, site_url: ledger domain URL, dist_tree_hash: treeHash(dist), input_hashes: await currentBuildInputHashes(siteRoot), built_at: '2026-05-10T12:00:00.000Z' })`. Match `execAuditSites` in run-fixture-network for field sources.
6. Rebuild `weave-manifest.json` per site in the committed shape: `_schema_version '1.0.0'`, `site_id`, `placed_dilutor_urls` ([{site_id, page_slug, url, iso_timestamp:'2026-05-10T12:00:00.000Z'}]), `pages[]` = {slug, kind, generation:{source:'session', session_id:'fixture-session-<site>', tool_use_id:'toolu-<site>-<slug>', body_sha256}, links:[client+dilutor+cross entries from the link-plan], anchor_judgments_body_sha256, anchor_judgments:[{anchor_text,target_url,verdict:'YES',rationale,session_id:'fixture-session-<site>',tool_use_id}]}. SHA fields hash the page body's sha256 (see committed manifest vs `.md` body for the exact body bytes hashed — verify one by hand before generating all).
7. Copy run outputs into the fixture tree: `04-content/**` (pages, briefs, chrome.json, weave-manifest, refusals*) and `07-build/**` (dist, variant-assignment, favicon-assignment, build-record). Delete files in the recorded tree whose sitemap entry no longer exists. Keep `07-project/` and `08-domain/` untouched.
8. `refusals.json` / `refusals-explained.md`: keep committed empty-refusal shape.

Then run the reproducer (section 7) and iterate until green. The runner is the validator — route coverage, schema, audit, review and gate are all enforced downstream.

## 5. Do-not, reasons and exceptions

- Do NOT touch `fixture-network/control/`, `fixture-network/00-network/`, `run-fixture-network.ts`, or any file outside `fixture-network/sites/`. Reason: other repair units own those surfaces; the seed change is already landed. Exception: none.
- Do NOT weaken, skip or edit the runner's assertions, the audit, the gate, or any test expectation. Exception: none — the recorded bytes must satisfy them.
- Do NOT use `tools/record-model-artifacts.ts` — it emits canned HTML, not renderer output; the current recorded dists are real renderer output (`site-menu`, variant markers). If it proves useful as a manifest-shape reference only, read it but do not use its emitted HTML.
- Do NOT commit a config reseed/offset change; draws stay as committed.
- Mismatch rule: if a criterion proves unattainable through recorded bytes alone (e.g. the runner itself has a defect under the new seed), return a mismatch with evidence instead of touching owned-out files.
- Do not stop processes by command-line pattern; if a run seems stuck, report it as stuck.
- Restated: recorded bytes only inside `sites/`; zero assertion/expectation changes; mismatch beats scope creep.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree. (criteria 1)
2. Read the read-first list; diff a committed `site-1` file set against what `buildFixtureSites` + `renderSiteDist` produce for one site before mass-generating. (criteria 2-4)
3. Build the temp recipe script; run it; copy recorded trees; `git status` inside the worktree must show only `fixture-network/sites/` changes. (criteria 2-5)
4. Run the reproducer through `akrogon run-check` (section 7). Iterate on violations it reports until exit 0. (criterion 1)
5. Commit the recorded tree refresh with the required trailer block (section 8). (criterion 6)

Advisory size: 1 temp script + 4 recorded site trees (bulk bytes); roughly 40-60 turns, dominated by runner iterations.

## 7. Commands

Targeted reproducer (cite the printed `check <label>: <exit> <path>` line):

`akrogon run-check --name 'satellite-fixture-network' -- bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`

No `akrogon verify`, no full suite. A runs those.

## 8. Done-when, evidence and report

Done when the reproducer exits 0 with all steps pass in both runs and zero determinism mismatches, the diff is confined to `fixture-network/sites/`, and the commit lands in your worktree.

Commit message ends with a `Test-Change:` trailer in the final trailer block, one line per changed path family, e.g.:
`Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/** check.fix M5 (merge red 9ecc0a2c: route_page_missing on reseeded sitemap); recorded model/external artifacts re-recorded through the live recipe (buildFixtureSites reconcile + renderSiteDist + commitFavicon + build record), no expectations changed`

Report the four lines verbatim plus the check line(s) you cited:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
