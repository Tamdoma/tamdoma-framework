# Implementation report — n1-released-trim-area

(work in progress — completed scope recorded per group)

## Base and head

- Opening implement base (merge-base HEAD origin/main at pass start): `925860536b820668133e6610f5d559eeded2c95a` after the Shared context refresh; prior base before this pass: `b3ea2a1b63896a34d164f9e673c0627acc233fbd` (branch carried no commits; refresh was a fast-forward, head becomes the base commit itself with leaf commits on top).
- `akrogon status n1-released-trim-area` shows no `Missing:` env lines — no credential blocker.

## Implement-start scans

### C-scan (regression-catch titles), run at implement start

Method: 137 literal `test('...'` titles extracted from the 12 files (nonzero — scan not broken), plus the data-led prefixes `journalist-pitch-`, `press-release-`, `research-article-` (their tests parametrize `test(name)`); every `commands[].failures` and `commands[].rerun.failures` entry of all 4266 rows of `issues/verify-runs.jsonl` scanned for equality or containment either direction (bun joins describe/test with a plain space).

Per-file literal counts: ahrefs-pull-runner 11, diffusion-scorer 16, analysis-instructions 6, blueprint-checkpoint 3, evidence-pack 13, evidence-pages 9, evidence-records 8, live-site-audit-e2e 10, plan-audit 28, journalist-pitch 7, press-release 9, research-article 17. Total 137.

Hits (5 rows, 3 distinct titles + one repeated rerun leg):

- `the setup-produced run folder binds through the pull and analysis handoffs` (live-site-audit-e2e) — 2026-11-21T20:46 leaf deploy-core-waits, first leg red, **final red**, no rerun. deploy-core-waits report classifies: parallel-run load flake (timeouts/contention), not a regression catch.
- `pull, evidence, finalize and a reused-only second pull on committed recordings` (live-site-audit-e2e) — same row, same classification.
- `title, meta description, h1 and h2 rows copy the parsed values` (evidence-pages) — 2026-11-21T21:06 leaf deploy-core-waits, final red. deploy-core-waits check.fix round 2 reproduces this exact case green and classifies: parallel-run load flake.
- `every plan route and service row is an evidence row` (evidence-records) — 2026-11-25T01:13 leaf seo-targets-ia-keyword, red in first leg and rerun (final red). Leaf record: caught a real consumer staleness (evidence helper wrote the bare keyword into plan.json while the stamped plan gave `pest control western new york`); repaired in seo-targets-ia-keyword commit `2ad6ddbc5e`. **The one C-flagged case.** Zero prefix hits.

C-flagged case (protected): `evidence-records.test.ts` — `every plan route and service row is an evidence row`.

Unmatched-but-area-matching titles listed for the reviewer (match files but are not regression catches): the two deploy-core-waits flake titles above plus `title, meta description, h1 and h2 rows copy the parsed values`, each with the leaf record cited.

### R-scan (rerun rescues since 2026-11-12)

`rerun` present with final exit 0 = rescued. 67 rescued entries repo-wide since 2026-11-12; **zero match any of the 12 files' titles or the data-led prefixes.** Criterion 3 vacuous, confirming plan G2 on the fresh history.

## Completed scope per group (criterion 6)

- **Group A commit `dc0b4481be`** (pre-rebase `4328b3fe8a`) — live-site trims + wording-pin/blueprint-checkpoint/data-led deletions (10 files): 26 cases kept across the five trimmed files, 42 cases removed by trimming, and five whole files deleted with 64 cases (6 analysis-instructions, 3 blueprint-checkpoint, 55 data-led). Total: 106 cases deleted. `Test-Change` trailer per file, script-generated over `git diff --cached --name-status` (the loop itself, G10).
- **Group B commit `23fa325323`** (pre-rebase `e066bc4ce1`) — journey-strategy trims (2 files): 16 cases deleted, 11 kept. Same trailer mechanism.
- **Group C commit `203acd76a1`** — package.json script-line sweep, first pass: `test:journey-diffusion` and `test:data-led-pr-campaign` lines deleted with their lane tokens; `test:ahrefs-client` rewritten dropping the ahrefs-pull-runner path token. Pre-delete grep: zero foreign readers of the four script names outside package.json (git grep over the tracked tree). `test:ahrefs-env-runner` is a different script (backlink-portfolio tests), untouched.
- **Group D commit `fc0eb9afe3`** — README rows for the three deleted data-led test files removed (the diff made them stale; recorded under the plan's doc line).
- **Group E commit `a448478371`** — sweep verdict corrected: `test:journey-diffusion`, its rest-c lane token and the ahrefs-pull-runner token of `test:ahrefs-client` restored, because both target files survive trimmed and the verify-aliases wiring closure refuses orphaned base verify files. Final script-line state: only `test:data-led-pr-campaign` (line + rest-d token) is deleted — all three files it ran are deleted, excused under the wiring rule; every other line and token unchanged.
- **check.fix restore commits (2026-12-06, pre-rebase ids `d6b8355bb0` / `f58f315955`)** — live-site restores (blueprint-checkpoint whole, e2e snapshot case, plan-audit plan-values case, evidence-pack zeros case) and the ahrefs six-case restore, all byte-identical from base, each with its Test-Change trailer. Scope recorded above in the check.fix section; counts updated in the counts section.

## Refresh record

- Pass-start refresh: prior base `b3ea2a1b63896a34d164f9e673c0627acc233fbd` → new base `925860536b820668133e6610f5d559eeded2c95a` (fast-forward; the branch carried no commits before this pass, so prior head = prior base, new commits sit on the new base).

## Judgment order record (G4)

R files: none (fresh scan, zero rescues). Hot files first (plan-audit 8 changes, live-site-audit-e2e 7 — both judged "never red": their only failing entries are the deploy-core-waits parallel-load flakes, no real-cause red); then the rest of live-site, then journey-strategy, then data-led.

## Per-file verdicts (criterion 1)

Legend: keep reasons come from the 2026-12-05 1a list (money-and-spend, data-loss, outside-service-contract, crash-recovery, races, silent-to-deliverable, regression-catch C, protection). Risk classification per G5 (case-level).

### 1. `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` — kept-trimmed (9 of 28 cases kept)

Kept:
- `serp.json holds one desktop depth-10 task per distinct (term, location_code) over homepage.term and services[].head_term` — outside-service-contract + money-and-spend: the task shapes and counts the paid serp command charges.
- `business-info.json holds one place_id:<id> task per office at its location_code` — outside-service-contract + money-and-spend: same for business-info.
- `a target run folder already holding plan.json halts before any write` — data-loss: overwrite protection of the run folder.
- `overlapping audits for the same run folder have one writer` — races: concurrent-writer protection of the run folder.
- `an expected spend over the command cap halts showing both values` — money-and-spend: the spend-cap halt.
- `summary lines carry count, expected spend, cap and source per command, plus fetch list and run path` — money-and-spend: the approval surface the operator reads before the paid pull.
- `plan.json holds the same command values and answers/ exists empty` — money-and-spend (restored under review-B F3): plan.json's caps and expected spends against the shipped settings are read by the paid pull (blueprint Constraints item 2); the summary-lines case uses plan.json itself as ground truth, so a wrong persisted cap passes it. Restored byte-identical from base in check.fix.
- `a sitemapindex is followed one level into its children` — silent-to-deliverable: sitemapindex traversal is the real client shape; missing it silently empties the audit.
- `index.json records all six fields per URL, including a 403 and a redirect, never dropped` — silent-to-deliverable: the fetched-page record the whole audit stands on; a dropped page silently audits nothing.

Deleted (19): `planned-not-live rows keep their planned fields` + whole criterion-2 block (redundant — keyword/office/service shape pins of plan.json bookkeeping the spine surfaces already cover), `language_code comes from the keyword run manifest tasks` (redundant — case 1's full-shape check), `a head_term equal to homepage.term` (redundant — dedup inside case 1's exhaustive pair-unique assertion), `the real serp and business-info commands send every written task to the stub` (redundant — transport verbatim proven by integrations/tests/dataforseo.test.ts, a foreign leaf; **risk: outside-service-contract — plant 2 below**), the criterion-4 input-validation halt variants ×7 (missing gbp-profiles, unresolved/ambiguous read_place, three office-mismatch legs, missing phrases.yaml, language-ambiguous — all loud input validation, no wrong silent deliverable), `every fetch call carries an honest User-Agent` (no-keep-reason: politeness detail), `approval summary identifies the task file` (redundant — case 2 parses the same lines), `plan.json carries offices/service rows/pack tasks` (internal bookkeeping detail), `an HTTP 200 homepage cannot stand in for a sitemap` (loud coded refusal), `sitemap requests and redirects stay on the audit origin` (loud coded refusal; coverage scope is operator input), `a page with no body records file absent; a fetch error becomes a status row` (row-shape detail; loud-error invariant covered by criterion-3 case).

### 2. `.claude/skills/test-audit-live-site/test/live-site-audit-e2e.test.ts` — kept-trimmed (4 of 10)

Kept:
- `the setup-produced run folder binds through the pull and analysis handoffs` — silent-to-deliverable: blueprint binding of the audit run folder plus the deliverable-verification negative leg (missing answers fail the verification).
- `pull, evidence, finalize and a reused-only second pull on committed recordings` — money-and-spend spine: real commands over recorded answers, evidence charges, fix-list record-read header, second pull all-reused at $0.
- `absent evidence row id refuses naming the item` — silent-to-deliverable: fabricated evidence would otherwise enter the deliverable; deterministic refuse/accept with a fixed answer set.
- `fix-list charges stay tied to the evidence when a pull completes during analysis` — **C (restored under review-B F2)**: exact regression catcher — reproducer commit `c75678987bc432284cff6ed11b254dcbef4b5e16` (`test(audit-blueprint): reproduce charge snapshot drift`), finalizer fix `4b7add61abebad098d710b5ea8fd6c47d548eccf`; audit-blueprint review-B F4 pairs the defect with red/green logs (`check-repair-b-f4-snapshot-red` expected `$0` received `$0.078`, `check-repair-b-f4-green` green). The spine finalizes before its second pull, so it never creates the difference. Restored byte-identical from base.

Deleted (6): `empty sources`/`group outside the three groups`/`blank reason` refusals (redundant — same refuse mechanism, input variants of the kept absent-source case), `zero items is a valid outcome` (redundant — spine case finalizes an empty list), `change wording carries no judgment` (redundant — same non-rejection), `plan-audit CLI refuses a business dir missing facts/gbp-profiles.yaml` (redundant — halt covered at unit level; CLI pipe thin plumbing).

### 3. `.claude/skills/test-audit-live-site/test/evidence-pack.test.ts` — kept-trimmed (9 of 13)

Kept: pack cid classification with competitor separation, incomplete-identity guard, the four pack states (in_pack / pack_without_office / no_pack / task_not_answered — each a distinct silent-to-deliverable state of the audit verdict), listing rows with `not returned` honesty, charges rows equal their own manifest totals (money-and-spend), charges lower-bound honesty (money-and-spend), `a planned command with no manifest reports zeros` (money-and-spend, restored under review-B F3: the zero-manifest branch of the spend ledger is classified, not derivable by an agent; the surviving cases exercise manifests only).
Deleted (4): fingerprint-resolution internals ×2, paid-item labelling, listing dedup idempotence (trivial opposite).

### 4. `.claude/skills/test-audit-live-site/test/evidence-pages.test.ts` — kept-trimmed (5 of 9)

Kept: page-row mechanics with error/blocked rows, title/meta/h1/h2 extraction, json-ld extraction, keyword matching surfaces, trailing-slash resolution (all silent-to-deliverable extraction of the audit evidence).
Deleted (4): json-ld unparseable/absent variant pins, keyword-absent (trivial opposite), not-read reason strings (detail), no-row-for-no-keyword (trivial absence).

### 5. `.claude/skills/test-audit-live-site/test/evidence-records.test.ts` — kept-trimmed (2 of 8)

Kept: `the Buffalo fixture records emit phone, address, postcode and category rows; hours, website, payment read "no record"` (silent-to-deliverable: no-record honesty), `every plan route and service row is an evidence row` (**C-flagged, byte-identical to base — criterion 4 proof below**).
Deleted (6): synthetic-record parsing variant (redundant — same parser, different input), office-service id linkage pin, id-stability hashing detail, kind-presence pin, CLI row-count and MISSING_INPUT halt piping (thin CLI plumbing, unit coverage stands).

### 6. `.claude/skills/test-audit-live-site/test/analysis-instructions.test.ts` — deleted (no keep reason)

Every case asserts instruction-text tokens of subroutine markdown (wording pins an agent judges; cut-rule 3a all-text-check file).

### 7. `.claude/skills/test-audit-live-site/test/blueprint-checkpoint.test.ts` — kept whole (restored under review-B F1, 3 of 3)

The original delete verdict was wrong: these are P6 operator-approval refusing/allowing cases for the shipped `seo/live-site-audit` blueprint whose `live-audit-preflight` is approval_required and cannot be skipped (its Constraints item 1); brief criterion 2 keeps every refusing and allowing case. `checkpoint-skip.test.ts` drives the backlink-review blueprint, not this phase's approval_required gate. Restored byte-identical from base. The parse/selectable case kept as the companion surface: the refusal machinery consumes the parsed `approval_required` property (`hook-state-checkpoint.ts` reads `gatedPhase.approval_required`), and no surviving case proves selectability/order of this blueprint's phases; judging it separately under the keep rule yields keep as one indivisible protection surface with the two refusal/approval cases.

### 8. `.claude/skills/test-audit-journey-strategy/scripts/test/ahrefs-pull-runner.test.ts` — kept-trimmed (8 of 11)

Kept: `runner fails closed when source-choice.json is absent` (outside-service-contract fail-closed guard), `runner halts when remaining quota is below the projected need` (money-and-spend quota halt). **Restored under review-B F3** (byte-identical from base): `runner refuses to pull when the operator recorded web-search` (money-and-spend: the SOURCE_CHOICE_NOT_AHREFS branch is a distinct refusal from the missing-file branch — a wrong-source paid pull), `runner accepts an unlimited quota state` (the allowing side of quota handling, kept per the protections clause), `runner halts when a finite workspace limit has null usage` (money-and-spend: unknowable remaining quota halting a charged operation, no surviving catcher), `authority-snapshot writes provenance-stamped rows and appends the pull log` (money-and-spend: projected/actual unit accounting in pull-log.json), `keyword-surfaces normalizes kd and appends to an existing pull log` (money-and-spend: preserved accounting entries and unit totals), `keyword-surfaces records cost warnings when the cost header is absent` (money-and-spend: unknown spend recorded rather than invented; the ahrefs-client library case covers the client's warning string, not the runner's pull-log entry).
Deleted (3): `keyword pull honors the API-key cap` + `finite API-key cap when workspace limit is null` (redundant — same halt's arithmetic variants; **risk: money-and-spend — covered by plant 1**, classification accepted in review-B), `missing API key surfaces MISSING_ENV` (redundant with the shared ahrefs-client library case `missing API key uses the shared MISSING_ENV halt` asserting the same boundary failure; runner adds no behavior).

### 9. `.claude/skills/test-audit-journey-strategy/scripts/test/diffusion-scorer.test.ts` — kept-trimmed (9 of 16)

Kept: reproducibility-hash determinism + input sensitivity, version consistency (fixture/snapshot/codebook), seed demotion honesty, curve-subject refusal, calibration-fail demotion, budget-ceiling halt (money-and-spend), absent-snapshot demotion, missing-slice demotion (silent-to-deliverable verdict integrity throughout).
Deleted (7): self-fulfilling calibration pass-through, v2-ladder asset pins, band-widening sub-mechanism nuance ×2, staleness bookkeeping, umbrella-brand weighting detail, file-io plumbing (redundant — in-memory paths cover the same scoring).

### 10-12. The three data-led-pr-campaign files — deleted (no keep reason)

Draft-shape, copy-content, citation-bijection and continuity validators: small details and quality gates the operator final-review checkpoint (P6, untouched) decides; the wrong artifact never ships silently because the deliverable path carries operator review. No file case touches money/spend, data loss, login/access or an outside service contract — zero plants owed.

### `evidence-run.ts` (test helper, not a test file)

Kept — read by the surviving evidence-pack/pages/records cases. Foreign readers: none (grep over `.claude` and `integrations`).

## Criterion 4 record

C-flagged cases, both byte-identical to base: `every plan route and service row is an evidence row` (evidence-records.test.ts) and — after review-B F2 — `fix-list charges stay tied to the evidence when a pull completes during analysis` (live-site-audit-e2e.test.ts, the audit-blueprint F4 regression catcher). Protection surfaces untouched: blueprint-checkpoint.test.ts restored whole and byte-identical. Unmatched-but-area-matching titles listed above in the C-scan section.

**Leaf-record scan (the design's second required C source), corrected per plan Implementation notes 2026-12-06:** all 67 originally-deleted titles were grep'd over every `implementation/report.md` and `review-B.md` under `issues/open` and `issues/closed`. Real defect/failing-probe pairings found: exactly one — the audit-blueprint F4 charge-snapshot record (the F2 restoration). Other hits were pass-transcript noise (analytics-route-alias verify transcripts) or planning-era deliberate-break proofs (audit-plan/audit-evidence red tables), neither being regression catchers. No additional restorations owed.

## Area sweep verdicts (criterion 5)

- Test-data folders: `.claude/skills/test-audit-live-site/test/fixtures/live-site/` (sitemap.xml 6708 B, page.html 640 B) — **kept**, read by the surviving e2e spine (stubLiveSite). No other leaf-owned test-data exists. Nothing orphaned: the foreign-owned `ia-spine` and `integrations/tests/fixtures/dataforseo` folders keep their readers here and elsewhere — recorded, not acted on (shared-fixture rule).
- 512 KB scan over the leaf-owned boundary (`git ls-files` sizes): 4 tracked files, 18,224 bytes total, **none over 512 KB** — nothing reported to verify-collapse.
- Custom runners / `run-*-proof.ts` runners in the area: **none exist** (scripts dirs contain product scripts only) — verdicts vacuous.
- `package.json` lines: verdicts in group C above; no test-data folder was deleted or trimmed, so the criterion's before/after reader-parity run obligation reduces to the lane-token rewrite. Recorded runs:
  - `check-ahrefs-reader-before` (`implementation/check-ahrefs-reader-before-1796568213825-2922394.log`): base shape of both files run in the leaf worktree — 28 pass / 0 fail across the 2 files (shared library 17 + base runner 11).
  - `check-ahrefs-line-after` (`implementation/check-ahrefs-line-after-1796568206655-2920932.log`): rewritten `bun run test:ahrefs-client` — 17 pass / 0 fail, the shared library file identical green.
  - Shared-library reader green before and after with the same result (17/17); the runner file's case count changed by this leaf's own trim verdicts.
  - `check-leaf-files-final` (`implementation/check-leaf-files-final-1796568191862-2918707.log`): whole surviving leaf suite in the leaf worktree, 37 pass / 0 fail across 7 files, 980 expect calls, on the group-C head.

## Plant records (criterion 2)

**Classification correction (review-B F3):** the first classification wrongly excluded eight spend-boundary/accounting outcomes; redone per case, each is retained rather than cut (no defect exists under which a surviving catcher anywhere in verify turns red for their runner-ledger, quota-branch or plan-cap outcomes — the ahrefs-client library tests cover client boundaries only), so no additional plant records are owed: the plant obligation attaches only to cases actually deleted in risk areas, and after the restorations exactly two such deletes remain, both covered by the plants below.

Risk-area deletes per G5, plants executed in a scratch `git worktree` of the leaf head `799adb03c2` (worktree removed after; leaf branch untouched):

- **Plant 1 — ahrefs quota halt (covers the two redundant quota-arithmetic deletes).** Defect: `run-ahrefs-pull.ts` `preflightQuota` halt block removed (`if (quota.kind === "bounded" && quota.remaining < projected) throw ...` deleted). Named catcher: `runner halts when remaining quota is below the projected need`. Run: `check plant-ahrefs-quota-halt: 1` — `implementation/check-plant-ahrefs-quota-halt-1796568278085-2927407.log`, catcher red (`Expected promise that rejects / Received promise that resolved`), sibling case green.
- **Plant 2 — plan-audit serp task shape (covers the task-transport delete).** Defect: `plan-audit.ts` serp task emission drops `location_code`. Named catcher: `serp.json holds one desktop depth-10 task per distinct (term, location_code)`. Run: `check plant-plan-audit-task-shape: 1` — `implementation/check-plant-plan-audit-task-shape-1796568294539-2931963.log`, 1 fail / 7 pass (the fail is the named catcher; every other kept case stays green under the defect).

## Counts (criterion 7)

Post-repair state (head after check.fix repairs; refreshed against the final head below):

- Files: 12 listed. Deleted 4 (analysis-instructions, 3× data-led). Kept-trimmed 7. Kept whole 1 (blueprint-checkpoint, restored). Gone 0.
- Cases at base: 159 (live-site 77, journey 27, data-led 55 — journalist-pitch 29 = 7 direct + 22 generated `expectDraftReject` calls, press-release 9, research-article 17). Kept after check.fix: 49 (plan-audit 9, e2e 4, evidence-pack 9, evidence-pages 5, evidence-records 2, blueprint-checkpoint 3, ahrefs-pull-runner 8, diffusion-scorer 9). Deleted: 110 = 49 trimmed away inside kept files (plan-audit 19, e2e 6, evidence-pack 4, evidence-pages 4, evidence-records 6, ahrefs 3, diffusion 7) + 61 removed with whole files (analysis-instructions 6, data-led 55). Reconciled with the runner-visible count: `check-fix-final-leaf-suite` reports exactly 49 pass cases across the 8 surviving files.
- Fixtures: 2 kept, 0 deleted, 0 trimmed.
- Script lines: 1 deleted with its lane token (`test:data-led-pr-campaign` — every file it ran is deleted); all other lines and lane tokens unchanged after the group-E verdict correction.

## check.fix repair pass (2026-12-06, review-B findings F1–F3)

Input: review-B.md `Handed to A` — F1/F2/F3 as recorded model-choice corrections; F4 repaired by B. Prior reviewed base `f956524bd72d45a98939780177030eda6d566a4e`, prior reviewed head `a4484783714948b634f25a0ae929a00a26b629f8`.

- **F1** — verdict corrected: `blueprint-checkpoint.test.ts` restored whole, byte-identical to base. Parse/selectable case judged separately under the keep rule as ordered: kept as the companion surface (the refusal machinery consumes the parsed `approval_required` property; no surviving case proves this blueprint's selectability/phase order). Commit `d6b8355bb0` (pre-rebase id).
- **F2** — verdict corrected: the charge-snapshot case restored byte-identical, marked C. Leaf-record source check performed for all 67 originally-deleted titles (scan record under Criterion 4): exactly one real defect/probe pairing exists — this case itself — plus pass-transcript noise and planning-era deliberate-break proofs. Commit `d6b8355bb0`.
- **F3** — classification redone per case: the eight spend-boundary/accounting outcomes (6 ahrefs runner cases + evidence-pack no-manifest zeros + plan-audit plan values) are retained — no defect exists under which any surviving catcher in verify turns red for those outcomes, so plants were not available and retention is the only honest verdict. Restored byte-identical from base. Commits `d6b8355bb0` (plan-audit + evidence-pack) and `f58f315955` (ahrefs, pre-rebase ids). The two 3200-projection arithmetic variants and the missing-env case remain deleted: the former are covered by plant 1 whose scope review-B accepted, the latter is redundant with the shared library MISSING_ENV boundary case.
- Helper repair: the trimmed file lacked the `settings()` reader and `SETTINGS_FILE` constant the restored plan case uses; both restored byte-identical from base.

Repair-run evidence:
- `check-fix-f123-leaf-suite` (`implementation/check-fix-f123-leaf-suite-1796571421128-264698.log`): first assembly, 50/1 — caught my own incomplete restore (`settings` helper missing), corrected.
- `check-fix-f123-leaf-suite2` (`implementation/check-fix-f123-leaf-suite2-1796572607074-321109.log`): 51/0 before the two-variant correction.
- `check-fix-final-leaf-suite` (`implementation/check-fix-final-leaf-suite-1796572795208-1481000.log`): 49 pass / 0 fail, 1031 expects, across the 8 surviving files on the pre-refresh repaired head.
- `check-fix-ahrefs-line` (`implementation/check-fix-ahrefs-line-1796572802974-1486319.log`): `bun run test:ahrefs-client` 25/0 across the shared library and restored runner.
- `check-fix-wiring` (`implementation/check-fix-wiring-1796572804020-1486888.log`): verify-aliases 40/0 — the restored checkpoint file rides the directory-rooted `test:audit-live-site`, no script-line change needed.
- Refresh before proof: rebase onto `origin/main` `f924592564df5026e0decb0b150de260e14c94bd` clean, no conflicts. Handed-off base `f924592564df5026e0decb0b150de260e14c94bd`, handed-off head `caacb35ac91c7571127cbda0db5c0d38147dfc04` (7 commits rebased).
- `check-fix-refresh-leaf-suite` (`implementation/check-fix-refresh-leaf-suite-1796572933831-1527063.log`): same 49/0 on the refreshed head.
- `akrogon verify` on the committed repaired head: **green** — `verify leaf caacb35ac91c7571127cbda0db5c0d38147dfc04: green`, setup 0, cheap 0 (`implementation/check-cheap-1796572991570-1528946.log`).

Wall time: leaf-suite runs 1–2 s each (plus run-check overhead); verify ≈ 8 min wall. No live or paid operations; all transport is stubs and committed recordings. No merge checks run — reserved for the land run.

## Implement-end refresh

- Base moved `925860536b820668133e6610f5d559eeded2c95a` → `f956524bd72d45a98939780177030eda6d566a4e` (origin/main advanced: technical-seo size-exception leaf); rebase clean, no conflicts. Prior head `799adb03c2` → new head `fc0eb9afe3`. All leaf proofs rerun on the new head below.

## Changed files (leaf branch diff vs base `f924592564df5026e0decb0b150de260e14c94bd`)

7 commits: groups A–E as before plus the two check.fix restore commits (live-site restores incl. blueprint-checkpoint/e2e/plan-audit/evidence-pack, then the ahrefs restore). Pre-rebase restore ids `d6b8355bb0` and `f58f315955`; the final rebased head is `caacb35ac91c7571127cbda0db5c0d38147dfc04`.

Files net after repair: 7 test files modified (trims incl. restorations), 4 test files deleted (analysis-instructions + 3 data-led), blueprint-checkpoint unchanged vs base, `package.json` (one script line + one lane token deleted net), `data-led-pr-campaign/README.md` (three stale rows). `Test-Change` trailers: script-generated per G10 — one per modified or deleted test file on the commit touching it, each citing `implementation/report.md` with the verdict; the two repair commits carry theirs for the four restored files. package.json/README need none (not test files).

## Commands run with results

| Command | Commit | Result | Log/artifact |
|---|---|---|---|
| implement-start C-scan + R-scan (python over `issues/verify-runs.jsonl`, 4266 rows) | base `925860536b` | 137 titles extracted; 5 hits, 1 C-flagged regression case, 0 rescues | scan section above |
| `bun test` per trimmed file during groups | pre-commit | green per file (8/3/8/5/2/2/9 cases) | terminal, folded into leaf-files-final |
| `akrogon run-check --name leaf-files-final -- bun test --isolate ./.claude/skills/test-audit-live-site/test/ ./.claude/skills/test-audit-journey-strategy/scripts/test/` | `799adb03c2` (pre-rebase) | 37 pass / 0 fail, 980 expects | `implementation/check-leaf-files-final-1796568191862-2918707.log` |
| `akrogon run-check --name ahrefs-line-after -- bun run test:ahrefs-client` | `799adb03c2` | 17/0 | `implementation/check-ahrefs-line-after-1796568206655-2920932.log` |
| `akrogon run-check --name ahrefs-reader-before` (base file shape restored inside the command, reverted before exit) | `799adb03c2` | 28/0 across the 2 files | `implementation/check-ahrefs-reader-before-1796568213825-2922394.log` |
| 512 KB sweep scan + foreign-reader greps (`git ls-files` sizes) | group C head | 4 files, 18,224 B, none over 512 KB | sweep section above |
| plant 1: scratch worktree of `799adb03c2`, quota halt removed — `akrogon run-check --name plant-ahrefs-quota-halt` | scratch of `799adb03c2` | catcher RED as required (`Expected promise that rejects`), sibling green | `implementation/check-plant-ahrefs-quota-halt-1796568278085-2927407.log` |
| plant 2: scratch worktree of `799adb03c2`, serp location_code dropped — `akrogon run-check --name plant-plan-audit-task-shape` | scratch of `799adb03c2` | 1 fail = the named catcher, 7 pass | `implementation/check-plant-plan-audit-task-shape-1796568294539-2931963.log` |
| implement-end refresh: rebase onto `f956524bd7` | — | clean, no conflicts | refresh section above |
| `akrogon run-check --name leaf-files-rerun` (same command as leaf-files-final) | `fc0eb9afe3` | 37/0, 980 expects | `implementation/check-leaf-files-rerun-1796568473116-3016473.log` |
| `akrogon run-check --name ahrefs-line-rerun -- bun run test:ahrefs-client` | `fc0eb9afe3` | 17/0 | `implementation/check-ahrefs-line-rerun-1796568478587-3025147.log` |
| first `akrogon verify` | `fc0eb9afe3` | RED: cheap exit 137 — verify-aliases wiring failure (leaf-caused, repaired in group E) plus SIGKILLed `test:satellite-fixture-network` and release-drop 137 (load contention, green on retry) | `implementation/check-cheap-1796568641477-3031031.log` |
| `akrogon run-check --name cheap-retry -- <exact cheap command>` | `fc0eb9afe3` | exit 137 reproducing the wiring failure (confirming the leaf cause) with the same two SIGKILLs | `implementation/check-cheap-retry-1796568777381-3235895.log` |
| `akrogon run-check --name wiring-checks -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` | `a448478371` | 40/0 | `implementation/check-wiring-checks-1796568930244-3475984.log` |
| `akrogon run-check --name cheap-rerun -- <exact cheap command>` | `a448478371` | green exit 0 (incl. wiring-closure, satellite-fixture-network, release-drop) | `implementation/check-cheap-rerun-1796569002501-3499104.log` |
| final `akrogon verify` | `a448478371` | **green** — `verify leaf a4484783714948b634f25a0ae929a00a26b629f8: green` | `implementation/check-setup-1796569013426-3564290.log`, `implementation/check-cheap-1796569091962-3564290.log` |

Wall time for minute-sized commands: verify 1 ≈ 23 min wall; cheap-retry ≈ 4.5 min; wiring-checks ≈ 6 s of test plus setup; cheap-rerun ≈ 4 min; verify 2 ≈ 9 min wall. No slow/live runs; no grant use; no paid sessions (every dataforseo/ahrefs contact is a stub or committed recording).

## Done-criterion proof mapping

1. Per-file end states — the twelve verdict sections above (updated for the check.fix restorations); consistent with the branch diff. ✔
2. Plants — plant records above; after the F3 retention correction exactly two risk-area deletes remain, both covered: the two redundant ahrefs quota variants (plant 1) and the plan-audit task-transport case (plant 2). ✔
3. R-files — vacuous, fresh scan recorded above. ✔
4. Protected surfaces — both C cases byte-identical (evidence-records plan-route + restored e2e charge-snapshot), blueprint-checkpoint restored whole, leaf-record scan recorded in the Criterion 4 section. ✔
5. Area sweep — verdict list above; reader-parity runs recorded (the ahrefs-line rewrite the sweep first made was itself reverted in group E; final state changes no surviving reader's coverage: `leaf-files-rerun` 37/0 and `ahrefs-line-rerun` 17/0 green on the final tree); size scan clean; no orphaned foreign fixtures. ✔
6. Group commits — five group commits A–E in order; this report's completed-scope entries. ✔
7. Counts — counts section above. ✔
8. Test-Change lines — 12 trailers over groups A/B, script-generated (the loop itself recorded as `/tmp` one-shot python over `git diff --cached --name-status`, G10); group C/D/E touch no test file, hence no trailers there. The phase gate is the mechanical proof.

## Checks

`checks.cheap` green inside the final `akrogon verify` receipt on the committed head `a448478371` (base `f956524bd72d45a98939780177030eda6d566a4e`). No advisory checks configured. `merge_checks` not run — reserved for the land run.

## Known limitations and unverified criteria

- The earlier red cheap runs' two SIGKILLs (`test:satellite-fixture-network`, release-drop) reproduced only under the double-loaded first verify; both went green in cheap-rerun and the final verify receipts. Judged load contention, no leaf cause, consistent with the deploy-core-waits flake classification of this lane.
- The keep/delete verdicts are model choices re-judged once already; the reviewing seat judges the corrected verdicts (nothing mechanical remains unproven).
- `evidence-run.ts` stays as long as any consuming case survives; all three evidence files survive, so no deletion run was owed for it.
