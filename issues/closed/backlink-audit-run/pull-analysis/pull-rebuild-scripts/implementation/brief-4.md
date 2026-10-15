# Brief U4: smoke-promotion calls the rebuild entry

## 1. Goal

Implement plan.md D8: `scripts/smoke-promotion.ts` drops its duplicate `bucketForAnchor`/`createClassification`/`createClusterCsv` code and produces `classification.csv`, `cluster.csv`, `analysis/shares.json`, `analysis/clustered-anchors.json` by spawning `scripts/rebuild-analysis-inputs.ts` inside `createRun`, so promoted packs are writer-produced. Owned paths: `scripts/smoke-promotion.ts` and `kit/fixtures/canonical-pull/manifest.json` only.

## 2. Numbered acceptance criteria

1. `bun run test:backlink-promotion-smoke` exits 0 (`bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`) and prints `promotion smoke passed:`.
2. `createRun` spawns `bun scripts/rebuild-analysis-inputs.ts --manifest <runRoot>/manifest.json` after copying `raw/` and writing the run manifest; a non-zero exit throws an error carrying the entry's stderr.
3. `smoke-promotion.ts` no longer defines or calls `bucketForAnchor`, `createClassification`, `createClusterCsv`, and no longer writes `classification.csv`/`cluster.csv` itself; no `CanonicalAnchor`/`CanonicalPull`/`expected-normalised.json` reads remain (except `createLinkGrades` may still read `links` — keep that read if it stays the smallest source).
4. `promote()`'s unknown-top-level check excludes `analysis/` the same way it excludes `raw/` (the rebuild entry writes `analysis/` under the run root; it is internal run state, not a pack artifact).
5. `kit/fixtures/canonical-pull/manifest.json` gains a `competitors` array — `{ "competitor_slug": "acme-services-test", "host": "acme-services.test" }` and `{ "competitor_slug": "northside-services-test", "host": "northside-services.test" }` — so D5 host resolution never de-hyphenates folder slugs. `.test` hosts only (`assert_test_tld_only` scans the manifest).
6. `bun run test:backlink-canonical-pull-fixture` still exits 0 after the manifest change (its `normalise_result` discovers competitors from `raw/competitors/`; adding `manifest.competitors` must not break its expectations — verify, and if `expected-normalised.json` byte-comparison fails because `manifest.competitors` leaks into normalised output, regenerate that fixture file with the verifier's own normalise and note it in the report).
7. `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` unaffected — do not touch it.

## 3. Read-first list

- `scripts/smoke-promotion.ts` whole file (~490 lines) — current `createRun`, `promote`, `assertTargetPack`, allowlist/exclusions.
- `scripts/rebuild-analysis-inputs.ts` — the entry: `--manifest <path>` only (no `--record-pulled-at` here), prints result JSON on stdout, exits 1 with `CODE: detail` on stderr on refusal.
- `scripts/lib/pull-rebuild.ts` `rebuild()`/`writeTargetOutputs` and `resolveCompetitorHost` (~:710-760) — what the entry needs from the manifest (`competitors[].competitor_slug` + `.host`, `target_site_tokens`, `run_id`, `site_slug`, `target_url`).
- `kit/fixtures/canonical-pull/manifest.json` — fixture manifest being copied into each run.
- `scripts/verify-canonical-pull-fixture.py` `normalise_pull`/`normalise_result`/`assert_round_trip` — what the manifest change must not break.
- This skill's `ponytail.md`.

## 4. Change list and needed interfaces

Owns only: `scripts/smoke-promotion.ts`, `kit/fixtures/canonical-pull/manifest.json`.

Concretely:

- `FixtureManifest` type: add `run_root?: string`, `target_url`, `competitors?: {competitor_slug: string; host: string}[]` as needed so the copied manifest drives `rebuild()` — read `PullManifest`/`ManifestRecord` in `pull-rebuild.ts` for required keys; copy whatever `rebuild()` requires, do not trim the fixture manifest.
- `createRun`: `cpSync` raw, write/copy the fixture manifest to `runRoot/manifest.json` (the fixture manifest carries `run_id`/`site_slug`; keep the smoke manifest's `run_root` field — write the fixture manifest fields plus `run_root: runRoot` and `run_id: name` so `promote()`'s `Manifest { run_id, site_slug, run_root }` still reads it). Then `spawnSync("bun", [rebuildEntry, "--manifest", manifestPath], { cwd: skillRoot, encoding: "utf8" })`, assert `status === 0` with stderr in the message. Then keep writing the smoke artifacts (reports, findings, competitor-benchmark.csv, diff.json, link-grades, disavow files, pass-2 notes). `brand_share: 0.5` in findings stays literal — the smoke asserts pack shape, not values.
- `promote()`: extend the `unknown` filter — `entry !== "raw"` becomes `entry !== "raw" && entry !== "analysis"`.
- Delete `bucketForAnchor`, `createClassification`, `createClusterCsv`, `csvRows` (if it has no other caller — `csvRows` feeds only the two deleted functions), the `write(classification.csv)` and `write(cluster.csv)` lines, and any now-unused imports/types.
- `kit/fixtures/canonical-pull/manifest.json`: add the `competitors` array per criterion 5. Nothing else.

## 5. Do-not, reasons and exceptions

- No edits to `pull-rebuild.ts`, `rebuild-analysis-inputs.ts`, `run-ahrefs.ts`, any test file, `expected-normalised.json` (except criterion 6's regeneration case), `INDEX.md`, or any `.md` file — return a mismatch with evidence instead.
- No `--record-pulled-at` — smoke runs are synthetic; stamping adds nothing the smoke checks.
- No re-implementation of classify/cluster logic "just for the smoke" — that is the deleted code; if the writer's outputs violate a smoke assertion (e.g. pack allowlist, diff-reader header `cluster_signature,...,link_count`), that is a real defect: return a mismatch, do not patch around it.
- No new dependencies; `spawnSync` is already imported.
- If `verify-diff-fixture.py` or the pack assertions reject the writer's `cluster.csv` 4-column header, that is the planned shape (plan D2, gap note) — check whether the diff reader accepts it before changing anything; if it refuses, return a mismatch.

Restated: stay inside the two owned files; scope or interface conflicts return as a mismatch; A authorizes changes only through a revised brief.

## 6. Ordered steps

1. Read the read-first files.
2. Edit `manifest.json` (competitors array), then `smoke-promotion.ts` (createRun spawn, promote filter, deletions).
3. `bun run test:backlink-promotion-smoke` — green. Iterate.
4. `bun run test:backlink-canonical-pull-fixture` — green. If `expected-normalised.json` mismatch per criterion 6, regenerate and re-run.
5. `bun run test:backlink-diff-fixture` — green (writer `cluster.csv` header compatibility).
6. Commit in one commit `refactor(pull-rebuild): promotion smoke builds CSVs via rebuild entry`. Include `kit/fixtures/canonical-pull/manifest.json` and (only if regenerated) `expected-normalised.json` in the same commit.

Advisory size: 2 files (~60 net lines), under 30 turns.

## 7. Commands

Worktree: this checkout. Install first:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`

Planned/regression tests (authoritative):
- `bun run test:backlink-promotion-smoke`
- `bun run test:backlink-canonical-pull-fixture`
- `bun run test:backlink-diff-fixture`

Changed-test command: `AKROGON_BASE=d09a6f323f6fd3d36db9597d9adc1625ebd13cc5 bun run test:changed` — run once at the end only if the three above are green and it finishes quickly; if it selects a large suite, paste the selection header and first/last lines and report wall time. The leaf planned test is `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts` — run it too; your change must not regress it.

## 8. Done-when, evidence and report

`test:backlink-promotion-smoke`, `test:backlink-canonical-pull-fixture`, `test:backlink-diff-fixture` and `pull-rebuild.test.ts` all pass; the run folder produced by `createRun` holds writer-made `classification.csv`, `cluster.csv`, `analysis/shares.json`, `analysis/clustered-anchors.json`; one commit. Paste outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
