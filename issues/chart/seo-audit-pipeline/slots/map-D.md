# Map D: seo-audit-pipeline

Read at HEAD `e2592cf56`, 2026-11-18, Bun 1.4.4. Scratch under `/tmp/seo-audit-d/`. No repo or client writes. Paths are relative to the framework repo. Skill root `S` = `.claude/skills/test-audit-technical-seo`.

## 1. Reproduction at head

- P1 #687: reproduces. Scratch crawl `/tmp/seo-audit-d/s687` with three sitemap members: `post-a` linked only by a `Follow=false` row from a `noindex, nofollow` source, `post-b` only by a `Rel=nofollow`, `Follow=false` row, `post-c` by a followed row. `bun S/scripts/map-sitemap-membership.ts --manifest-path ... --findings-path ...` printed `outcome: merged`, and the section held `orphans []`. Expected two orphans. Cause line: `S/scripts/map-sitemap-membership.ts:255-258`.
- P2 #693: fixed at head as reported, with a residue. Commit `25ea36ea5` (#661, leaf `main-session-writes`) deleted the append from the phase intent (`.claude/workspaces/website/blueprints/technical-seo-fix.md:117-120`), and a test pins it (`.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts:248-254`). `git merge-base --is-ancestor 25ea36ea5 04fea969` exits 0, so the reporter's release already carried the fix. The report quotes the `.spec/schema.md` copy, which is older than the installed blueprint. Residue is in P2a to P2c below.
  - P2a: `writePromotionMetadata` still writes `consumers: []` (`.claude/hooks/infrastructure/shared-promotion.ts:343`). `PromotionRecord` exposes only `originalPath` (`:217-219`, `:241-242`), so no code reads `consumers`. Closed design says the same (`issues/closed/main-session-writes/main-session-writes/design.md:52`).
  - P2b: the new intent says "Record the consumption outcome in the workspace run state and logs" (`technical-seo-fix.md:119`). A manual phase opens no output window, and `validate-orchestrator-work.ts:256-270` allows a log path only under a registered skill. Low confidence that the main session can write that log. Not run.
  - P2c: checkpoint approval closes a manual phase with no artifact or intent check (`.claude/hooks/infrastructure/hook-state-checkpoint.ts:358-459`, `:468-472`).
- P3 #700: reproduces. Scratch site `/tmp/seo-audit-d/s700/site` built with the repo's `renderRedirects`. `bun .claude/skills/test-verify/scripts/verify-redirect-continuity.ts ... --wrangler-config wrangler.toml` gives `SyntaxError: JSON Parse error: Unrecognized token '#'` at `verify-redirect-continuity.ts:218`, exit 1, no report file. The same run with `wrangler.jsonc` prints `PASS`, and with no flag prints `PASS`.
  - P3a, wider than reported: a valid JSONC file with trailing commas also crashes (`JSON Parse error: Property name must be a string literal`, scratch `w2.jsonc`). Wrangler accepts that file.
- P4 #701: confirmed by inspection. `S/scripts/` holds 10 scripts and none runs the registry. `S/scripts/lib/ingest-registry.ts` parses 30 handler rows from the markdown (`bun -e parseIngestRegistry` printed 30) and feeds only the completeness preflight and tests. Process steps 3 to 8 are model work (`S/subroutines/validation/spider-findings-ingest.md`, section Process). No JSON schema exists for `findings.json` (`S/schemas/` holds only `existing-url-inventory.schema.json`).
- P5 client checkouts on this host: none holds the reported runs. `Doctor Lanna` has an empty `website/`, no `wrangler.toml`, no seo workspace, last commit 2026-04-14. `facemedstore-seo-fixes` is a folder of CSVs. No maintenance-bar checkout exists. The reported logs (D2, W15) could not be read. Two older crawls exist (OMNY, Essex) and are used in section 6.

## 2. Mechanism

- M1 (#687): the orphan rule counts any `Hyperlink` row with a different internal source (`map-sitemap-membership.ts:255-258`). It reads no `Follow` value and no source directive. `LINK_REQUIRED_COLUMNS` (`:12`) lacks `Follow`. Committed exports carry `Follow` and `Rel` in `all_inlinks.csv` and `Meta Robots 1`, `X-Robots-Tag 1` in `internal_all.csv` and `directives_all.csv` (headers under `S/kit/fixtures/modernmedicalfl-g2b-full/raw/`). That fixture has 6 `Hyperlink` rows with `Follow=false` and no page with a robots value, so no committed fixture shows a page-level nofollow.
  - M1a: the rule is a direct-inlink test, not reachability. The report says some posts are linked "from other posts in the same orphaned set". A `Follow` filter alone still passes those. #683 (self-links) and #687 are two cases of the same gap.
- M2 (#693): a record field with a writer and no reader, plus a phase intent with no executor. The append was prose for a `skill: manual` phase, and the guard blocks `.spec/shared/deliverables/**` for the main session (`validate-orchestrator-work.ts:233`).
- M3 (#700): a hand-written config parser. `stripJsonComments` is two regexes (`verify-redirect-continuity.ts:209-211`) followed by `JSON.parse` (`:218`). It assumes the one file the framework writes, `wrangler.jsonc` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts:1`). The extension hard-codes `wrangler_config_path: website/wrangler.jsonc` (`.claude/extensions/redirect-continuity/extension.yaml:66`), and a missing file is an error (`:214-216`). A site that deploys from `wrangler.toml` therefore fails on the default path and crashes on its real path. The throw happens before the report write (`:491-500`).
- M4 (#701): the transform from 30 handler rows to findings is prose. Extraction Notes say "Emit title presence, placeholder text, duplication, and length facts" and name no fact keys or evidence fields (`spider-findings-ingest.md`, section Tab Exports). Each run invents the script and the inner vocabulary.
- Shared roots:
  - R-A (M1, M4, part of M2): a contract that exists as prose for a model to execute, with a script or guard owning only part of it. The orphan rule now has four copies: code, `spider-findings-ingest.md:182`, `spider-findings-triage.md:121-122`, and the prose `links-inlinks` handler ("non-indexable-only inlinks"). Two of the three prose copies are known stale (`issues/closed/built-link-orphans/built-link-orphans/design.md:55`).
  - R-B (M3, section 6 F1): an input assumed to have the one shape the framework itself produces.
  - M2 residue is a dead field. It shares R-A only through the unexecuted intent.

## 3. Systems

- Stocks: 30 prose handler rows, 32 allowed categories, 0 schemas for the pack. 7 recordings of real model sessions, 6.9 MB (`S/kit/fixtures/recordings/`). 4 copies of the orphan rule. 1 dead record field kept alive by 3 tests (`shared-promotion.test.ts:370`, `promotion-recheck.test.ts:441`, `:609`). 1 `.spec/schema.md` copy per client that nothing refreshes (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:17`).
- L1 reinforcing, recording lock: ingest is a model stage, so its proof is a paid recording. The recording pins the model-facing markdown, so a code fix cannot update the markdown without an operator grant (`built-link-orphans/design.md:55`, signposts N8). Stale prose then steers the next live run, which produces the next seed. Each mapper fix widens the gap.
- L2 reinforcing, session scripts: no ingest script means each run writes one, then spends tokens proving it matches the last run (#701: 270K tokens, 14 minutes). The proof is against a pack built by another throwaway script, so drift is compared with drift.
- L3 reinforcing, carve-outs: each wrong fact gets its own deterministic mapper beside the prose ingest (`build-page-inventory.ts`, `map-sitemap-membership.ts`, `extract-schema-values.ts`, `rank-pagespeed.ts`). Each one rewrites `findings.json` after the model wrote it. The stock of mappers grows and the prose core stays.
- B1 balancing, too weak: `ingest-recording.test.ts` reads frozen outputs and "never reruns the mapper" (`built-link-orphans/design.md:57`). The `triage-rule-edges` recording is from revision `161c60f36` (2026-11-05), before the current orphan rule (`a1dd110e7`). It cannot fail on current code.
- B2 balancing, missing: nothing checks that a manual phase did what its intent says (P2c). The operator's `A` is the only control.
- What removes the class: make ingest one deterministic script with a typed output (fixes L1, L2, L3 and gives B1 a free test). Then the model-facing text shrinks to "run the script, then triage", and recordings are needed only for triage judgment.
- Cut, not add:
  - C1: `consumers: []` from the writer and its three preserve tests. What still catches a lost record: `original_path` checks in `shared-promotion.ts:305-307`.
  - C2: `stripJsonComments`. Bun's parsers replace it.
  - C3: the orphan rule text in `spider-findings-ingest.md:182` and `spider-findings-triage.md:121-122`. Triage needs the fact name, not the rule.
  - C4: the ingest recordings whose assertions become direct script tests (`modernmedicalfl-g2b-full`, the two missing-input stops, `modernmedicalfl-core-partial`). Keep recordings only where a model's judgment is the subject.
  - C5: the prose `links-inlinks` "non-indexable-only inlinks" fact once the mapper owns reachability.

## 4. Forks

- K1 orphan rule (#687).
  - O1: filter rows on `Follow` only. Smallest. Misses orphan islands (M1a) and depends on Screaming Frog setting `Follow=false` for page-level nofollow, which no local export proves (low confidence).
  - O2: count a row only when `Follow` is true and the source page has no `nofollow` or `none` in any robots column of `internal_all.csv`. Safe on the unknown. Still a direct-inlink test.
  - O3: reachability from the crawl start URL over followed `Hyperlink` rows and `HTTP Redirect` rows, with O2's edge test. A member not reached is `sitemap_only_orphan`. Removes #683, #687 and islands in one rule. Risk: an incomplete link export gives false orphans, which `link_export_incomplete` (`:245-253`) already holds back.
  - Pick O3. Evidence field on each orphan names why: `no_inlinks`, `nofollow_only`, or `unreachable`. This is a fact, not a severity. Triage wording stays a model's call.
- K2 missing `Follow` column: O1 required column, gap finding when absent. O2 treat absent as followed. Pick O1 for the row, since both local real crawls carry it. A missing robots column on `internal_all.csv` is treated the same way.
- K3 #693.
  - O1: close the seed as fixed by `25ea36ea5` and chart nothing.
  - O2: close the seed, and one small leaf cuts `consumers` (C1) and replaces intent line `:119` with what the phase can do: summarize to the operator and point to the re-crawl. No new record.
  - O3: add a consumer-record script. Rejected already (`main-session-writes/design.md:27`), and no reader exists.
  - Pick O2. It could break client records that already hold consumer entries only if a reader existed, and none does. Existing bytes stay.
- K4 #700.
  - O1: parse by extension with `Bun.TOML.parse` and `Bun.JSONC.parse`. Both exist at 1.4.4 and both parsed the scratch files. `Bun.JSONC` is used in repo tests. No `Bun.TOML` use exists. `package.json:251` allows Bun `>=1.3.4`, and I did not confirm `Bun.JSONC` there (low confidence).
  - O2: delete `validateWrangler` and rely on `verify-deployed-redirects.ts` after deploy. Loses the pre-deploy catch on `technical-seo-fix`, which never deploys (`issues/closed/seo-fix-call/same-package-call-refusal/design.md:22`).
  - O3: O1 plus the input rule. The extension stops hard-coding the path. The verifier takes the site folder and reads the first of `wrangler.json`, `wrangler.jsonc`, `wrangler.toml`, the order Wrangler uses. No config is a recorded skip in the report, per 5a. A parse failure is a report error, not a crash.
  - Pick O3. Proof is one passing and one failing case per format on the property (custom Worker detected), per 4a.
- K5 #701.
  - O1: one ingest script that runs the registry, with handler code as the source and the markdown table generated from or checked against it. Removes L1 to L3. Cost: 30 handlers to write and several recordings to retire or re-record.
  - O2: keep the model stage and add a `findings.json` schema check. Keeps the cost and the drift, adds a check (3b pattern).
  - O3: script the deterministic handlers in slices, leaving a model step only for rows whose notes ask for judgment.
  - Pick O1, delivered in slices so each slice has fixture tests from committed exports. Low confidence on size: the fact vocabulary must be fixed first, and that is a design decision the leaf must make from the two real packs and the fixtures. Placeholder-text detection and similar notes need a stated rule or stay out of ingest and go to triage.
- K6 leaf split (7a).
  - Leaf 1 `sitemap-reachability`: K1, K2, C3, C5. Seeds #687, with #683 as a regression case.
  - Leaf 2 `wrangler-config-read`: K4, C2. Seed #700.
  - Leaf 3 `ingest-script`: K5, C4. Seed #701.
  - Leaf 4 `promotion-consumers-cut`: K3 O2, C1. Seed #693 closed as fixed, residue only.
  - Order: 3 before 1 would let leaf 1 land as a handler with direct tests. Leaf 1 is small and blocks nothing, so I pick 1, 2, 4 first and 3 last. Leaf 1 must not edit recorded markdown beyond C3 unless leaf 3 has retired that recording.

## 5. Pitfalls

- T1: leaf 1 or 3 edits `spider-findings-ingest.md` or `spider-findings-triage.md`, which are recorded model inputs. That needs a paid re-capture and an operator grant (N8). Removed by retiring the ingest recordings in leaf 3 (C4) and recording only triage.
- T2: reachability start URL. `manifest.site` may redirect (apex to `www`). Follow `HTTP Redirect` rows from the start URL. Fixture case required.
- T3: page-level nofollow in Screaming Frog output is unproven locally. The leaf needs one real export row or the O2 edge test, which is correct either way. Committed fixtures must use synthetic domains.
- T4: `Bun.TOML.parse` returns the same shape for `[assets] directory`. Wrangler environments (`[env.production]`) can override `main` and `assets`. The check reads top level only today. State that limit in the report line and do not grow it.
- T5: leaf 3 changes the bytes of `findings.json`. `select-technical-pack.ts:45-70` hashes the file and reads `provenance.target_host`. `service-page-coverage.ts:381-398` reads `page_inventory`. Keep both. Old packs can be bare arrays (OMNY pack, 603 findings, no envelope), so cross-run comparison against a pre-script pack is not exact. Say so in the leaf and do not migrate client packs.
- T6: leaf 3 scope creep into triage. Severity, fixability and wording stay with the model.
- T7: leaf 4 must not add a completion check for manual phases. P2c is recorded in section 6, not fixed here.

## 6. Outside the intake

- F1: `LINK_REQUIRED_COLUMNS` requires `Crawlability` (`map-sitemap-membership.ts:12`). The Essex crawl of 2026-06 has no such column in `all_inlinks.csv` (header read from `Essex Union Podiatry/seo/essexunionpodiatry-com/crawls/2026.06.16.03.46.26/raw/all_inlinks.csv`). Older exports get `data_not_available` for all membership. The column is used only as bad-member evidence (`:224`). Same root as R-B. Fits leaf 1 if A agrees.
- F2: `validateWrangler` fails any config with `main` set (`verify-redirect-continuity.ts:222`). Sites with a Worker entry and static assets can still serve `_redirects`. Possible false fail. Not reproduced.
- F3: `.spec/schema.md` is copied once at selection and never refreshed. Hooks read the package blueprint (`.claude/hooks/infrastructure/blueprint-resolution.ts:106-108`), but a session that reads the copy follows old intent, which is how #693 was filed after its fix shipped. Candidate cut: stop writing the copy.
- F4: manual phases close on approval with no evidence (P2c). Class-level, belongs to completion-false-stops.
- F5: `spider-findings-ingest.md` Process has two steps numbered 3.
- F6: INTAKE.md:153 calls #684 open. Its leaf `shared-pack-recovery` is closed and merged (`issues/closed/shared-pack-recovery/shared-pack-recovery/state.yaml:2`). Live GitHub state not checked.
- F7: `issues/seeds/` holds a #698 seed about `technical-seo-audit` that is not in this intake. Not read.
