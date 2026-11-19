# Rebuttal: seo-audit-pipeline (Slot C)

## Reproduction
- **#687 (`map-merged.md:7`):** Misstates C's scratch output: `map-sitemap-membership.ts:255-258` did not emit `orphans: []`; it emitted `/` (`Inlinks=0`) as `sitemap_only_orphan` while omitting `/nofollow-edge/`, `/post-a/`, and `/post-b/` (`map-C.md:7`), showing the 1-hop rule also falsely flags a root URL with zero inbound back-links.

## Evidence
- **#700 (`map-C.md:53`, dropped):** `validateWrangler` (`verify-redirect-continuity.ts:230`) checks only `config.assets?.run_worker_first === true`, missing Wrangler's `string[]` route-pattern form (`run_worker_first?: boolean | string[]` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:3951`), which routes matching paths through Worker code before `_redirects`.

## Forks
- **`orphan-rule` Q1 (`map-merged.md:30`):** C adopts D's `Type = "HTTP Redirect"` edges (confirmed in `kit/fixtures/modernmedicalfl-g2b-full/raw/all_inlinks.csv` `Types`), and notes D's `link_export_incomplete` hold alone (`map-sitemap-membership.ts:245-253`) does **not** prevent false orphans on partial crawls: if hub `/blog/` has `hyperlinkRows.length < inlinks` while child `/blog/post/` has complete rows (`1 == 1` from `/blog/`), holding back `/blog/` alone still orphans `/blog/post/` unless incomplete-inlink URLs also seed BFS.
- **`ingest-runner` Q2 & Q3 (`map-merged.md:38-39`):** Seeing A/B/D/E, C picks A/B/D on Q2 (emit literal values, lengths, counts, and exact duplicates; leave "placeholder"/"thin" judgment to triage per `spider-findings-ingest.md:54`) and A/E on Q3 (one envelope definition in `spider-findings-ingest.md` `## Output`, dropping unconsumed `SF-####` ids).
- **`ingest-runner` Q4 & `split` (`map-merged.md:40,53`):** Disagree with D C4 / E C3 retiring `kit/fixtures/recordings/*` and `test/ingest-recording.test.ts`: `ingest-recording.test.ts:223-335` (`triage-rule-edges` `remediation-plan.md`) is the sole replay test of `spider-findings-triage.md` (orphan collapse + `70..160` description bounds), and `stop-recordings.test.ts:27-101` proves agent stop/continue on preflight exit codes; deleting them without a replacement triage proof violates signpost 2a. Keep `spider-findings-triage.md:121-122` out of the orphan leaf (`split`, `:53`) so recorded triage inputs stay untouched without a paid grant (`signposts.md:76` N8).
- **`wrangler-config` Q1 & Q2 (`map-merged.md:19,44-45`):**
  - *Q1:* Because `package.json:251` sets `"bun": ">=1.3.4"` (`0` `Bun.JSONC` uses in repo; `@types/bun` is `1.3.14` at `package.json:276`, CI pins `1.4.4` at `.github/workflows/release-branch.yml:23`), either bump `engines.bun` to `>=1.3.6` for `Bun.JSONC.parse` or guard `Bun.JSONC?.parse` with a string-aware JSONC strip so trailing commas (D) work at `1.3.4`; also fail non-empty `Array.isArray(config.assets?.run_worker_first)` (`verify-redirect-continuity.ts:230`).
  - *Q2:* Seeing `:19` + D's discovery option, C switches pick: remove hardcoded `wrangler_config_path: website/wrangler.jsonc` from `.claude/extensions/redirect-continuity/extension.yaml:66` (`validate-handoff-schema.test.ts:6555-6567` already omits it) and when `--wrangler-config` is omitted, discover `wrangler.{json,jsonc,toml}` in `path.dirname(path.resolve(distRoot))` (0 -> skip, >1 -> `errors.push`, 1 -> validate; explicit `--wrangler-config` kept for `verify-redirect-continuity-fixtures.ts:163` and `pretool-skill.test.ts:1601`), fixing default extension walks on TOML-only and non-Wrangler sites (signpost 5a).
- **`promotion-consumers` (`map-merged.md:49`):** no disagreement.

## Pitfalls and what removes each
- **Partial-export false orphans (`map-merged.md:63`):** `link_export_incomplete` hold alone misses complete-inlink children of incomplete hubs (`map-sitemap-membership.ts:245-253`); seeding BFS with incomplete-inlink URLs removes it.

## Recorded only
- **Line 72 (`verify-redirect-continuity.ts` has no importing test, E X1) is false:** `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts:18-19` imports `verifyRedirectContinuity` and `validateCoverageReport`, wired at `package.json:43` (`test:redirect-continuity:fixtures` -> `framework:verify:rest-b`, `skills-typecheck-switch.test.ts:49-55`; ran exit `0`, 2026-11-18).
