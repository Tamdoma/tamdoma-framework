# Fixtures and Wiring (slot C)

Answer to `issues/chart/lean-tests/slots/last-brief.md` for open forks `forks/fixtures.md` and `forks/wiring.md`, aligned with taken forks (`kept-set`, `regrowth`, `flaky`, `cut-rule`).

---

## Fixtures

### 1. Live measurements (repo walk + reader grep, 2026-12-04)

Walking all fixture/recording paths (excluding `.git`, `node_modules`, `issues`, `.temp`, `dist`, and production `renderers/`):

- **Total fixture bloat:** **280.8 MB (11,581 files)** inside `fixtures`/`recordings`/`snapshots`/`recorded` directories, rising to **311.9 MB (14,903 files)** including non-code test data (chiefly a **20.0 MB** negative test image: `.claude/skills/dev-build-emdash/test/negative/build-seed/IMAGE_TOO_LARGE/files/public/images/gallery-1.jpg`).
- **Breakdown by folder (top 10):**
  - `hooks/tests/fixtures/ia-spine`: **66.3 MB** (928f: `.json` 41.9 MB, `.jsonl` 21.0 MB, `.yaml` 2.6 MB)
  - `hooks/tests/fixtures/unit-outcome`: **64.6 MB** (4,177f: `.png` 45.2 MB, `.jsonl` 8.7 MB, `.json` 5.0 MB, `.woff2` 3.1 MB)
  - `hooks/tests/fixtures/client-voice-spine`: **46.5 MB** (1,795f: `.jsonl` 42.9 MB, `.json` 1.5 MB, `.md` 1.2 MB)
  - `skills/dev-build-emdash`: **20.2 MB** (216f; 20.0 MB is `gallery-1.jpg`)
  - `skills/test-audit-technical-seo/kit/fixtures`: **15.6 MB** (`modernmedicalfl-g2b-full` CSVs 8.9 MB + `recordings` 6.7 MB)
  - `integrations/tests/fixtures/dataforseo`: **14.8 MB** (9f: `locations-us.json` 9.7 MB / 62,872 rows; `keyword-ideas-live.json` 5.4 MB / 1,636 rows)
  - `hooks/tests/fixtures/backlink-audit-spine`: **10.5 MB** (324f: `.jsonl` 5.2 MB, `.json` 4.5 MB)
  - `hooks/tests/fixtures/composition-spine` (**6.8 MB**), `finished-site-review` (**6.4 MB**), `test-audit-backlink-portfolio/kit/fixtures/recordings` (**6.1 MB**)
- **By content type (280.8 MB fixture tree):** `.jsonl` **128.4 MB** (237f); DataForSEO/API answers **50.1 MB** (39f); images **46.7 MB** (1,006f); other JSON **30.0 MB** (5,867f); crawl CSVs **12.1 MB** (323f); text/YAML/MD **8.0 MB** (3,522f); videos/traces **3.9 MB**.
- **Exact byte duplicates (SHA-256):** **5,311 extra copies wasting 42.8 MB** (e.g., 4× 275 KB `findings.json`, 2× 610 KB `intro-clip-f91f0815.mp4`, 10× 65 KB `home-1440-header.png`).
- **What tests actually read:**
  1. **`unit-outcome` PNGs (45.2 MB, 940 files): ZERO tests read PNG bytes.** `check-unit-outcome-proof.test.ts` reads `home-1024-header.json`; `unit-outcome-spine.test.ts` reads `taskstop-worker.json`; `satellite-review-spine.test.ts` reads `07-build/dist/*.png`. Deleting all 940 PNGs keeps walk-control replays green.
  2. **`.jsonl` transcripts (128.4 MB): 70–85% wire/base64 bloat.** Kept spines (`ia-spine`, `client-voice-spine`, `backlink-audit-spine`, `composition-spine`, `finished-site-review`) open `transcript-child.jsonl` only for `checkChildTier` (already in `meta.json`) or tool-token greps. Yet `finished-site-review` (2,567 KB) is **1,800 KB base64 PNGs**; `unit-outcome` `agent-a629...jsonl` (3,683 KB) is **3,132 KB base64 PNGs**; `ia-spine/reads/buffalo` (3,696 KB) is **1,803 KB `attachment` + `api-request-*` wire dumps**.
  3. **`step-bench` scripts (`capture-seo-planning.ts`, `capture-website.ts`, `session-trace.ts`):** Read only **~2.8 MB** of compact seeds (`ia-spine/{buffalo,national,ecommerce}/business`, `office-coordinates.yaml`, `evidence/*/scope.yaml`, `wireframes/buffalo/{inputs,run}`, `client-voice-spine/website/inputs`, `research-after.md`, `ecommerce/records`, `composition-spine/live/design-system/tokens.yaml`). None read transcripts or DataForSEO dumps.
  4. **Untrimmed API answers:** `pagespeed/recorded-psi-200.json` (761.2 KB) holds **550.5 KB** of base64 screenshots (`fullPageScreenshot` 322 KB, `screenshot-thumbnails` 197 KB, `final-screenshot` 31 KB). DataForSEO `keyword-ideas-ef02...json` is **12.2 MB** (4,353 rows); `locations-us.json` is **9.7 MB** (62,872 rows).

### 2. What goes, what stays, and how trims are proven safe

- **Goes:**
  - Orphan fixture folders (deleted inside the same Step 1 or Step 2 cut leaf that deletes their tests).
  - Unread PNGs (all 940 in `unit-outcome`, 45.2 MB; unread capture PNGs in `finished-site-review`).
  - Static 20.0 MB `gallery-1.jpg` (replaced by generating a 20 MB temp buffer in `tmpdir` inside `build-seed.test.ts`).
  - Duplicate copies (dedupe repeated `findings.json`, `digests.yaml`, and `.mp4` assets; keep one recorded case per kept spine outcome).
  - Transcript bloat: delete `.jsonl` files no kept test reads; on the few kept spines that check tool invocation or hook `SubagentStop`, strip `attachment`, `api-request-*`, and base64 image payloads down to a compact **<20 KB** tool-event JSONL (and read model/effort provenance from `meta.json`, not raw transcripts).
  - Untrimmed service answers and crawls: trim DataForSEO fixtures to the ~20–30 rows tests assert (<25 KB); strip base64 screenshot blocks from `recorded-psi-200.json` (~210 KB); trim `modernmedicalfl-g2b-full` and `technical-seo-crawl` CSVs to representative rows (<50 KB); replace duplicate 610 KB `.mp4` clips in `mockup-video` with a single tiny valid clip (<150 KB).
- **Stays:**
  - Walk-control replay fixtures in `unit-outcome/` (JSONs + the 5 hook-replay `.jsonl`s) until `lean-walk-control` replaces walk control.
  - `step-bench` scripts (`session-trace.ts`, `capture-seo-planning.ts`, `capture-website.ts`) and their ~2.8 MB seed inputs (verified by running each capture script's dry/input-prep validation after trim).
  - Frozen satellite renderers (production assets under `renderers/`, not fixtures).
- **Proof a trim is safe:** Before and after trimming a fixture, run its kept spine and confirm identical semantic outcomes (gate verdicts, finding codes, required fields — never raw file hashes), plus run one planted-defect break against the trimmed input to prove the test still goes red on a real regression.

### 3. Single-file size limit for `cheap` (measured basis)

After trimming transcripts, unread PNGs, `gallery-1.jpg`, raw DataForSEO/PSI screenshots, and crawl CSVs, the largest kept non-walk-control fixture files are: `modernmedicalfl-g2b-full/01-ingest/output/findings.json` (**448.6 KB**), `technical-page-inventory/.../findings.json` (**416.4 KB**), `lighthouse-12.8.2-noindex.json` (**345.7 KB**), `backlink-audit-spine/.../findings.json` (**326.9 KB**), `composition-spine/oversized/manifest.yaml` (**305.3 KB**), screenshot-stripped `recorded-psi-200.json` (**~210 KB**), and `ia-spine/buffalo/business/facts/local.md` (**192.2 KB**).

**Recommended limit: `512 KB` (`524,288` bytes)** per single file in `cheap` across fixture/test-data paths (`fixtures/`, `recordings/`, `snapshots/`, `test/`, `tests/`), excluding production `renderers/` and temporarily allowlisting ONLY the 5 `unit-outcome/` walk-control `.jsonl` files until `lean-walk-control` lands. No total-MB cap (`regrowth` `2a`). Zero false positives on kept data; blocks every multi-MB transcript, raw API dump, crawl CSV, or static huge image.

### 4. Reproducibility when models change (provenance + fail-closed staleness)

- **Existing provenance today:** Over 130 recording folders already commit `meta.json` (`ia-spine` 60, `client-voice-spine` 46, `backlink-audit-spine` 26) with `capture_command`, `recorded_at`, `claude_version`, and model/effort, but field names drift (`source_revision` vs `revision`, `parent_pin` vs `parent` vs `launch`) and nothing checks whether committed inputs or outputs still match current code.
- **Provenance stamp:** Standardize one small `meta.json` schema for every kept spine recording: `capture_command`, `source_revision`, `recorded_at`, `claude_version`, `model`, `effort`, `stage_contract_version`.
- **Re-record rule:** Verify never calls paid models or re-records. Re-record only inside the leaf that changes a stage's boundary contract (or adopt a fresh `step-bench` capture).
- **Stale replay fails closed, never skips:** `learnings/LESSONS.md` (`2026-11-20`, *capture inputs stranded by stamped page plan*) documents the exact failure already hit here: `website/inputs/page-plan.yaml` lacked a new required stamp, old output replays stayed green, and the next paid capture halted in prep. Fix: every spine replay runs today's real prep/schema validator against BOTH its committed capture inputs and its recorded stage output at test start; any schema/version mismatch fails immediately (never skips).

### 5. Options, leaf placement, guards, research, and position

- **Options:**
  - **(a, rec) Split cleanup + one Fixture Trim leaf:** Step 1/2 cut leaves delete orphan fixtures alongside their deleted tests. Then **one Fixture Trim leaf after Step 2** (before Wiring) deletes unread `unit-outcome` PNGs, replaces `gallery-1.jpg` with temp allocation, strips transcript wire/base64 bloat, trims DataForSEO/PSI/crawl CSVs, deduplicates copies, unifies `meta.json` + fail-closed input validation, and enables the `512 KB` check in `cheap`. Drops ~312 MB to **~15–25 MB** (~10 MB less after `lean-walk-control`). Cost: 1 leaf (~60–90 min).
  - **(b) Top-5 offenders + `1 MB` limit:** Cut `unit-outcome` PNGs, `gallery-1.jpg`, DataForSEO dumps, and raw transcripts only; skip `meta.json` unification and input-contract checks. Cheaper (~30 min), leaves ~80+ MB and leaves the `2026-11-20` stranded-input bug open.
  - **(c) Re-record/rewrite everything now (including `unit-outcome`) under `256 KB`:** High cost (3+ leaves + paid captures), breaks `lean-walk-control` boundaries, risks synthetic drift.
- **Objective vs judgment (`4a`):** *Objective:* `512 KB` scan, `meta.json` schema, live prep validation on inputs, planted-defect red/green exit, zero-reader check. *Judgment:* picking representative API/CSV rows.
- **Risks:** Over-trimming a CSV/API file can drop an edge branch (guarded by planted-defect proof); stranding `step-bench` seeds (guarded by pinning its ~2.8 MB seed list and running capture-prep checks in the trim leaf).
- **Research (Aug–Dec 2026):** Chawla & Koul (*Chronicle*, `arXiv:2609.20625`, 2026-09-17, Microsoft / EMNLP REALM 2026) records non-deterministic boundaries as compact immutable envelopes and runs downstream code live; cut-point tests caught 100% of tool-guard mutants while full-stub replays caught 0%. Confirms stripping raw wire transcripts to boundary envelopes and executing live prep/hooks over them. *Empty search note:* Aug–Dec 2026 searches for empirical CI fixture/VCR file-size caps returned only general blogs/libraries, no dated measurements.
- **Position vs map:** **HOLD** rebuttal R5 (delete 45.2 MB unread `unit-outcome` PNGs; keep walk-control replays green and `step-bench` seeds intact). **CHANGE** earlier `<15 MB` total cap (dropped per `regrowth` `2a` for `512 KB` single-file check) and refine "drop transcripts" to "drop unread transcripts, strip wire/base64 bloat on kept spines".

---

## Wiring

### 1. Live measurements (package.json, config, and consumer callers, 2026-12-04)

- **`package.json` sprawl:** **236** scripts total; **`framework:verify` closure = 202 scripts**: **10** orchestrators/lanes (`framework:verify*`, `framework:core-lane-a..c`), **83** `bun test` scripts (88 of 89 repo `bun test` scripts pass `--isolate`), **7** sub-aggregators, **10** static/type/lint/scan/secret checks, **31** `--self-test` scripts, **6** Playwright runners (5 `node .../run.js` + 1 `playwright test`), **6** `python3` backlink runners, **7** `node` fixture runners, and **42** `bun <script>` fixture runners.
- **Bun 1.4.5 runtime facts (measured via `bun --version` and `bun test --help`):** `--parallel=<N>` implies `--isolate` (fresh global per file in worker processes); `bun test` exits `1` on zero matching tests by default (only `--pass-with-no-tests` disables this), so folder roots fail closed on empty globs without extra wrapper code.
- **External & internal contracts (measured across non-test code):**
  - `issues/config.yaml`: calls `bun run framework:verify:cheap` (`checks.cheap`), `bun run framework:verify` (`merge_checks.verify`), `merge_covers: [cheap]`, `bun run framework:rerun` (`rerun.verify`). Also injects three `GOOGLE_OAUTH_*` env vars that only one test (`apply-gtm-api.test.ts`, using local mocks) mentions.
  - `.claude/skills/admin-factory-update/scripts/release-build.ts` (`dropScoreboardRefs`): **parses `package.json` key `framework:verify:cheap` and strips token `test:stop-census`** when publishing `origin/release`. Breaking that key or token silently breaks release stripping.
  - `.claude/skills/admin-factory-update/scripts/root-files.ts` (`planPackage`): cleanly removes retired framework `package.json` script keys in consumer repos during `bun run framework:update` unless the consumer locally edited that key.
  - `.claude/hooks/scripts/rerun-named-failures.ts`: walks `package.json` from `framework:verify`, maps Bun test titles to any script ending in `bun test ... <paths>` (honoring `--path-ignore-patterns=`), and reruns custom non-bun scripts whole via `(script) <name>`. Works unchanged on folder roots.
  - `.claude/workflow/scripts/contracts-verify.ts` (`collectFrameworkVerifyEvidence`): called **only** by `verify-aliases.test.ts` (zero other callers).
  - Docs/blueprints/skills reference `framework:verify` (35 non-test files), `framework:verify:cheap` (11), `framework:verify:core` (5), `framework:update`, `client:handover`, and `integration`. No external or consumer code calls `framework:verify:rest-a..d` or the ~180 individual `test:*` aliases.

### 2. Concrete wiring design

- **Keep top-level contract names, collapse internals to ~6–8 roots:**
  - Keep `framework:verify` (wrapped in `run-with-root-state-guard.ts` + `run-verify-stages.ts`), `framework:verify:cheap`, `framework:verify:core`, `framework:rerun`, and `test:stop-census` (as a direct token in `framework:verify:cheap` so `release-build.ts` keeps working).
  - **`framework:verify:cheap`:** Objective static checks (`hooks:typecheck`, `skills:typecheck`, `fingerprint:typecheck`, `lint`, `contracts:verify`, `skills:scan`, `sections:scan`, `validators:verify-secret-env*`, `hooks:verify-libraries`, `hooks:verify-mojibake`), `test:stop-census`, and `verify:hygiene` (combining the `512 KB` single-fixture-file check, no `run-*-proof.ts` check, and the small `verify-wiring.test.ts`).
  - **`framework:verify:core` (runs 5 clean members in parallel, replacing `core-lane-a..c` and `rest-a..d`):**
    1. `verify:unit:hooks`: `bun test --timeout=30000 --parallel=8 --path-ignore-patterns=... ./.claude/hooks/tests` (fast headless hook unit + spine tests).
    2. `verify:unit:skills`: `bun test --timeout=30000 --parallel=4 --path-ignore-patterns=... ./.claude/skills ./.claude/workspaces ./.claude/workflow integrations` (all surviving fast skill, integration, and emdash unit tests — **emdash stays in default verify** per `flaky` `2`).
    3. `verify:serial` (`flaky` `1a`): ONE sequential command running every surviving browser, local-server, or site-build test one at a time (surviving emdash server/kit tests, surviving Astro/Playwright `node run.js` specs, surviving Cloudflare deploy/Miniflare server tests, satellite build/capture tests), excluded from the parallel roots via `--path-ignore-patterns=` (e.g., `*.serial.test.ts` or explicit short list).
    4. `verify:runners`: the small surviving set of genuinely non-bun runners (surviving `python3` backlink scripts or `run-fixtures.ts` runners not cut in Step 2).
    5. `verify:renderers` (`flaky` `3a`): path-triggered frozen renderer sweep.
- **`verify-aliases.test.ts` and the `flaky 3a` unlock:**
  - **Before cuts (Leaf 0 unlock):** Add a narrow explicit `PATH_GATED_ALLOWLIST` in `verify-aliases.test.ts` solely for the frozen renderer sweep (`record-expectations.ts` + the frozen-version loop split out of `site-address-binding.test.ts`, keeping newest `1.19.0` in the satellite spine).
  - **After cuts (final Wiring leaf):** Delete the 1,260-line `verify-aliases.test.ts` (and unused `collectFrameworkVerifyEvidence`) and replace it with a **~60-line `verify-wiring.test.ts`** in `cheap` enforcing five objective invariants: (1) every `bun test` call uses `--isolate` or `--parallel`, never `--no-isolate` and never `--pass-with-no-tests`; (2) no test file is covered by two roots; (3) every tracked `*.test.*`/`*.spec.*` under `.claude/` and `integrations/` is covered by `framework:verify` or named in the tiny explicit manual/path-gated allowlist; (4) every spine in the named kept-E2E list (`regrowth` `2a`) is covered; (5) `test:stop-census` remains directly strippable from `framework:verify:cheap` for `release-build.ts`.
- **Custom non-bun runners (92 today):** Step 1 and Step 2 delete most `--self-test` and redundant fixture runners. For the few survivors: **do not rewrite working `python3` or Playwright `node run.js` runners into Bun just for neatness** (*"don't refix what's already fixed"*); run Playwright specs sequentially inside `verify:serial` and surviving `python3` scripts inside `verify:runners`. Convert trivial Bun fixture scripts to `*.test.ts` only where individual-case rerun via `framework:rerun` pays off (such as `test:factory-update` if it stays flaky).
- **Path-triggered renderer sweep (`flaky 3a`, fail closed):** One ~40-line Bun runner checks `git diff --name-only <base>...HEAD` + staged/untracked paths for `renderers/` AND compares `Bun.version` against a committed version stamp (or `package.json` `engines.bun`). **Fail closed:** any git error, shallow/missing base ref, or unclassified diff runs the full 52-version sweep (both `record-expectations.ts` and the frozen `site-address-binding` loop) and logs the reason.
- **`issues/config.yaml`:** Keep `checks.cheap`, `merge_checks.verify`, `merge_covers: [cheap]`, and `rerun.verify` unchanged. Drop the three unused `GOOGLE_OAUTH_*` entries from `env:` after verifying `apply-gtm-api.test.ts` passes without host OAuth vars. Revisit running full `framework:verify` in leaves only *after* final wiring proves merge verify is consistently fast (<120 s) and low-flake.
- **Order against cut leaves:** (1) **Leaf 0 (first):** narrow `verify-aliases.test.ts` unlock + fail-closed `verify:renderers` script (`flaky` `3a`). (2) **Step 1 + Step 2 cut leaves + Fixture Trim leaf:** delete tests, orphan fixtures, and dead `package.json` aliases cleanly without rewiring lanes mid-flight. (3) **Final Wiring leaf (last):** collapse surviving aliases to folder roots + `verify:serial`, swap `verify-aliases.test.ts` for `verify-wiring.test.ts`, verify `release-build.ts`, `framework:rerun`, and `framework:update` tests green.

### 3. Options, guards, research, and position

- **Options:**
  - **(a, rec) Split order — tiny unlock first, folder roots + ~60-line `verify-wiring.test.ts` last:** Unblocks `flaky 3a` upfront, avoids mid-cut churn, preserves `framework:verify*` and `release-build.ts` contracts, keeps surviving Playwright/`python3` runners without needless rewrites, keeps `checks.cheap` until full verify speed is proven. Cost: 0.5 leaf (in Leaf 0) + 1 final leaf (~60 min).
  - **(b) Collapse to folder roots first:** Cuts per-leaf `package.json` edits, but pulls 1,000 uncut files (including flaky servers/browsers) into shared roots immediately, spiking merge flakes during Wave A.
  - **(c) Keep named lanes and delete `verify-aliases.test.ts` with no replacement:** Zero wiring work, leaves ~100+ dead aliases, drops double-run/`--isolate`/unwired-file/kept-spine checks, invites silent rot.
- **Objective vs judgment (`4a`):** *Objective:* `--isolate`/`--parallel`, no `--pass-with-no-tests`, disjoint roots, tracked-file coverage, kept-spine membership, `release-build.ts` token check, fail-closed diff classification. *Judgment:* placing borderline tests in `verify:serial` and choosing when to retire `cheap`.
- **Risks:** Parallel root accidentally pulling a server/browser test (guarded by `*.serial.test.ts` + disjointness check); retiring ~180 `package.json` keys stops `framework:update` with exit 2 only on consumers that locally edited a retired key (`root-files.ts` `planPackage`, normal one-release adoption); `rerun-named-failures.ts` reruns `(script)` runners whole, so keeping `verify:runners` tiny keeps reruns fast.
- **Research (Aug–Dec 2026):** Fail-closed path gating matches rickylabs/netscript `#1152` (2026-08-03, `flaky.md` Findings: *"NEVER skips because it failed to classify"*); Bun 1.4.5's `--parallel` (implies `--isolate`) and default exit `1` on zero tests remove custom shims (`bun test --help`). *Empty search note:* Aug–Dec 2026 searches for practitioner `bun test` folder-root migrations or serial-group flake studies found only official Bun docs/issues and general CI guides, no dated before/after reports.
- **Position vs map:** **HOLD** rebuttal R4 (split wiring: tiny unlock first, folder roots + small wiring test last). **ADD** preserving `framework:verify:cheap` + `test:stop-census` for `release-build.ts`, dropping unused `GOOGLE_OAUTH_*` in `issues/config.yaml`, and deferring full merge verify in leaves until post-wiring wall time is measured.
