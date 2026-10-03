# Sub-brief 1: fail-first compare fixtures (plan U1, wave 1)

Leaf: capture-asset-bytes. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/capture-asset-bytes-u1`.

## 1. Goal

Add two new compare fixtures under `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/` proving the byte-capture defect: on baseline `unchanged-output.ts` (which reads `response().body()` after the page consumed it), a JSON asset the page reads with `fetch(...).then(r => r.blob())` hashes as zero bytes, so a case whose asset bytes differ between live and candidate wrongly produces `pass: true`. Plan decisions D9. Brief done-criterion 1.

## 2. Acceptance criteria

1. `test/fixtures/unchanged-output/30-fetch-blob-unchanged/` exists with `expect.json` = `{"mode":"compare","pass":true}`, `live/dist/index.html`, `live/dist/assets/data.json`, `candidate/dist/index.html`, `candidate/dist/assets/data.json`. Live and candidate `index.html` are byte-identical; each page loads the JSON with `fetch("/assets/data.json").then(r => r.blob())` (an inline `<script>`). Both `data.json` files are byte-identical valid JSON.
2. `test/fixtures/unchanged-output/31-fetch-blob-changed/` is the same shape with `expect.json` = `{"mode":"compare","pass":false}` and ONLY the `data.json` bytes differ between live and candidate (edit content, keep valid JSON).
3. No `offers.yaml` in either fixture (the loop defaults declared additions to empty). No `sitemap.xml` needed; `sitemapsFromDist` produces `{}` on both sides and compares equal. No `routes.json` (so `captureFixtureSite` uses `captureSite({distDir})` on `live/`).
4. Fail-first evidence: run the generated tests on the unmodified library. The `31-fetch-blob-changed` test must FAIL (it wrongly computes `pass: true` on baseline — that wrongness is the defect proof). The `30-fetch-blob-unchanged` test must PASS on baseline (both sides hash the same empty body, comparison passes). Paste both results in the report.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` lines 5756-5770 (`UNCHANGED_FIXTURES_DIR`, `createFixture`), 6739-6777 (`captureFixtureSite`, fixture loop that auto-discovers directories with `expect.json` `mode:"compare"`).
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/01-clean-added-offer/` — canonical layout (`expect.json`, `live/dist`, `candidate/dist`).
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/11-url-equality/expect.json` — minimal `expect.json` shape.
- This skill folder's `ponytail.md` — smallest fixture that proves the criterion.

## 4. Change list and needed interfaces

Owned paths (this unit owns these exclusively): `test/fixtures/unchanged-output/30-fetch-blob-unchanged/**`, `test/fixtures/unchanged-output/31-fetch-blob-changed/**`. No other file may be touched. No prerequisite chunks. No shared test resource.

Interface: the test loop reads `<fixture>/expect.json` (`{"mode":"compare","pass":<bool>}`), captures `live/` via `captureSite({distDir: live/dist})` (no `routes.json` → dist mode), captures `candidate/dist`, and asserts `compareSites(live, candidate, declared).pass === expect.pass`. `discoverDistRoutes` turns each `.html` file into a route; with only `index.html` the single route is `/`. `serveDistDir` serves `.json` as `application/json`.

## 5. Do-not, reasons and exceptions

- Do not modify `unchanged-output.ts`, `deploy-core.test.ts`, or any existing fixture — this unit's whole value is the before-proof on baseline code; touching the library destroys it. Exception: none; if you believe a fixture change alone cannot prove it, return a mismatch with evidence instead of editing.
- Do not add `offers.yaml`, `sitemap.xml`, `routes.json`, or extra assets — the criterion names the minimal shape and each extra file adds a surface a future fixture change must re-record. Exception: only if a run shows the fixture cannot execute without it; then return a mismatch with the error.
- Do not commit anything outside the two owned directories.
- Restated: baseline library untouched, minimal fixture shape, mismatch instead of scope change.

## 6. Ordered steps

1. `cd` into the worktree. Install nothing yet; the worktree resolves `node_modules` from the repo parent. If a targeted run fails on module resolution, run `bun install --frozen-lockfile` first.
2. Create both fixture directories and files (criterion 1, 2). Keep `index.html` minimal: `<!doctype html>...<script>fetch("/assets/data.json").then(r => r.blob())</script>`. Keep `data.json` small and distinct per side in fixture 31.
3. Run `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"` from the worktree root. Expect: the `30` test passes, the `31` test fails with `expected false, got true` (or equivalent). Paste output. This is the before-proof (criterion 4). If `31` already fails differently or `30` fails, return a mismatch with the output.
4. Commit both fixture directories in one commit; return the commit ID.

Advisory size: ~8 new files, under 20 turns.

## 7. Commands

- Targeted proof: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fetch-blob"` (from worktree root)
- Changed gate: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a3d08d1e34d12959cb76b29cdda47a388fb4ca2f`

## 8. Done-when, evidence and report

Done when both fixtures exist, the baseline run shows `30` green and `31` red with the wrong-pass result pasted, the changed gate is green, and the commit contains only the two directories. Report the commit ID, the baseline output lines proving the fail-first behavior, and the gate result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
