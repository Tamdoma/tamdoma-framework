# Cut procedure and recommendations (slot C)

Answer to `issues/chart/lean-tests/slots/cut-brief.md`. Covers Q1 (pure classes) and Q2 (mixed files) from `forks/cut-rule.md`.

---

## 1. Repo measurements (how measured, 2026-12-04)

Repo walk over all `*.test.*` / `*.spec.*` files (excluding `.git`, `node_modules`, `issues`, `.temp`, `dist`), joined against `package.json` (`framework:verify` closure), `git log`, and `issues/verify-runs.jsonl` (`2026-11-12..2026-12-04`):

- **Total test estate today:** **1,000** `*.test.*` / `*.spec.*` files (**408,061 LOC**), plus **103** non-`bun test` verify scripts (**31** `--self-test`, **37** fixture runners, **35** static/scans), plus **12** `run-*-proof.ts` files (**408 KB**).
- **Catch history:** Only **168 / 1,000 (16.8%)** test files failed even once in `issues/verify-runs.jsonl` since `2026-11-12`; **832 (83.2%)** never failed once. Yet **479 (47.9%)** were edited in **5+ commits** (high-churn tax), **345** in 2–4 commits, and **176** write-once (`git log --name-status`).
- **A's 9 pure classes tested by script (mutually exclusive first-match on the 1,000 files):**
  - **7 truly pure classes (safe to classify by script):**
    1. Pure wording pins (`readFileSync` on `.md`, zero prod imports, zero CLI spawns): **38 files (7.3k LOC)**
    2. Pure source-shape pins (`readFileSync` on `.ts`/`.js`, zero prod imports, zero spawns): **8 files (1.1k LOC)**
    3. Self-tests repeating `bun test` / meta-wiring: **5 files (1.6k LOC)** + redundant `--self-test` scripts (among **31** in `package.json`)
    4. One-off `run-*-proof.ts` (**12 files, 408 KB**) + proof test files (**17 files, 4.8k LOC**)
    5. Tests of deleted/dead modules (`effort-preflight`, `phase-precondition`, `validate-handoff-fixtures`, browser-packs): **3+ files** (grows after N1)
    6. Unwired orphans: **59** files lack a `bun test` verify path, **but 11** are Playwright specs run via `node run.js` (`lead-trigger`, `mpa-navigation`, `hero-small-h1`, `action-activation`) and **4** are intentional manual `live`/`real-cloudflare` smokes — leaving **44 true orphans (9.0k LOC: 25 workflow proofs/unwired e2e, 6 `_shared` `collect-all.test.ts`, 13 other)**.
    7. Double runs: **1 file** (`dev-build-astro/test/emdash-kit/e2e.spec.ts` under both `test:emdash-kit` and `test:e2e:emdash-kit`).
  - **2 trap classes in Q1 that are NOT pure (massive false-positive risk):**
    - **`criterion-named one-leaf proofs`:** **339 files (139,413 LOC)** match `criterion \d` / `plan D\d`, and **234 of 339** touch auth, secrets, spend, data loss, or outside contracts. Under akrogon's old `plan-issue` rule, almost every real feature and security test carries a `criterion` title. Bulk-deleting by title will immediately fail the 10-file sample (>2/10 unguarded) or strip real guards.
    - **`byte-freeze pins`:** **108 files (127,751 LOC)** match `byte-identical` / `sha256` / `closure.json`, including real spines (`ia-spine.test.ts`, `dev-build-emdash/test/spine.test.ts`, `deploy-core.test.ts`) and crash/backup integrity checks. Only **historical git-checkout parity** (e.g., `body-binding` checking out an old commit) and **non-contract formatting snapshots** are pure cuts.
- **All 1,000 test files by area (showing where the weight sits):**
  - `hooks`: **420 files (183.0k LOC)**, 61 ever failed
  - `satellite` (`satellite-other` 141 + `satellite-render` 44): **185 files (88.3k LOC)**, 55 ever failed
  - `cloudflare-deploy`: **31 files (30.1k LOC; `deploy-core.test.ts` alone 15.4k)**, 5 ever failed
  - `dev-build-emdash` + `admin-emdash-fleet`: **79 files (25.5k LOC)**, 17 ever failed
  - `other-skills` + `backlink` + `workflow-scripts` + `other`: **99 files (31.8k LOC)**, 11 ever failed
  - `integrations` + `_shared`: **78 files (30.5k LOC)**, 6 ever failed
  - `dev-build-astro` + `design-and-verify`: **108 files (18.9k LOC)**, 13 ever failed

---

## 2. Recommendations (and position changes)

- **Q1 (Pure classes): Recommend 1a-narrowed (HOLD core approval-once stance, refine the 9 classes).** Approve **7 truly pure classes** once right now (wording pins, source-shape pins, self-tests repeating `bun test`, `run-*-proof.ts` + proof tests, deleted-part tests, **true** unwired orphans excluding `run.js` Playwright specs and manual `live` smokes, double runs) plus only the **narrow slice** of byte-freeze pins (historical pre-extraction git-checkout parity & non-contract prose/format snapshots). **Move `criterion-named one-leaf proofs` and general `byte-freeze pins` into Q2's area audit** so the 10-file sample guard does not blow up on Leaf 1.
- **Q2 (Mixed files): Recommend 2a-phased (CHANGE my earlier 2b position).** Round 3's operator words (*"check them as well, we need a detailed test and removal of all the crap that's redundant"*) rule out leaving mixed files untouched. **Audit mixed files NOW, area by area in parallel leaves**, with two cost-saving changes to A's proposal:
  1. **Pre-triage by free script first and batch by subsystem (10–25 files per worker), never "2 agents per individual test case"** across 11,000+ cases.
  2. **Skip two areas that later charts delete/rewrite wholesale:** leave walk-control replays and walk-control-only hook unit tests intact until `lean-walk-control` (chart 5) replaces the 10.5k lines of walk control, and leave N1-pending dead blueprints (`live-site-audit`, `pitch`, `journey-strategy`) for `lean-removals` once N1 lands. Audit every other area (including all 79 `emdash` files, per Round 3) right now.

---

## 3. Step-by-step procedure

### Phase 0 — Unblock and pre-triage (Leaf 0, serial first)
- **Owner:** Slot A (direct or serial-solo leaf).
- **Does:**
  1. Small `verify-aliases.test.ts` unlock (`flaky.md` `3a`: allow files to leave verify while staying on disk) + gate the 52 frozen satellite renderers on `renderers/` or Bun version changes (`3a`, fail-closed to run whenever diff classification is uncertain), keeping newest `1.19.0` in the satellite E2E spine.
  2. Add one small read-only triage script (run locally in `lean-tests/scratch/` or `issues/chart/lean-tests/`, not permanent product code) that outputs a per-file JSON/CSV manifest for all 1,000 files: `area`, `loc`, `pure_class_match`, `git_commits`, `ever_failed_since_Nov12`, `rescued_count`, `risk_tags` (regex for auth/login/access, secrets, spend/money/purchase, data-loss/rm/rollback, races/lock, external API contracts), and `verify_scripts`.
  3. Generate the **exact candidate lists + 10-file random samples** for the 7 pure classes so the operator approves all 7 **once** in one short table before any deletion leaf merges.
  4. Build the new `technical-seo-fix` headless spine (`kept-set.md` `1a`) here or as a parallel prerequisite before Wave B cuts `other-skills` tests.

### Phase 1 — Pure-class bulk cut (Leaf 1, runs right after Leaf 0)
- **Owner:** Leaf A + up to 3 parallel workers (`implement: subagents`), reviewed by blind A + B (`check-issue`).
- **Scope:** The 7 approved pure classes (~120–145 files + 12 `run-*-proof.ts` + duplicate scripts).
- **Steps:**
  1. Workers run the 10-file sample check per class first: for each sampled file, name the failure it could catch and prove a surviving test/static check still catches it (or mark obsolete under 4a). If **>2 of 10** lack a surviving catcher, narrow that class's rule before touching files.
  2. For every candidate file carrying a `risk_tag` (auth/access, spend/money, data loss, races, outside contracts), **slot B acts as the mandatory second reader** before deletion.
  3. Write one **Cut Ledger** file (`issues/chart/lean-tests/ledgers/pure-classes.md`: `class | removed paths | failure guarded | surviving catcher or accepted gap`), emit one scripted `Test-Change: <path> <class + ledger>` line per deleted file (required until akrogon `#187` lands), and run `akrogon verify`.

### Phase 2 — Area-by-area mixed-file audits + flaky fixes (Leaves 2–7, 2 waves of 3 parallel leaves)
Respects `issues/config.yaml` (`max_active: 3`). **Wave A runs the three highest-flake, slowest areas first**, cutting merge verify from ~7.5 min toward ~2 min and dropping rescued flakes before Wave B even hits the merge queue!

- **Wave A (3 parallel leaves — disjoint folders, biggest flake/time cut first):**
  - **Leaf 2 (`emdash`):** 79 files (25.5k LOC) in `dev-build-emdash/` and `admin-emdash-fleet/` + `dev-build-astro/test/emdash-kit/`. Fulfills Round 3 (`flaky.md` `2`) test by test: delete redundant conversion/server variants covered by `spine.test.ts` + `static-parity.test.ts`, fix the remaining local-server deadline/sitemap flakes (`add-offer-sitemap`, `local-dev-deadline`), and move surviving server tests into the single serial heavy group (`flaky.md` `1a`).
  - **Leaf 3 (`cloudflare-deploy`):** 31 files (30.1k LOC) in `dev-cf-workers-deploy/`, `dev-cf-pages-deploy/`, `dev-cf-domain-purchase/`. Replace `deploy-core.test.ts`'s 150s Playwright SW-settle timing tests (10 flakes) with pure state tests, split/trim the 15.4k-LOC monolith, fix `redeploy-reconcile.test.ts` (5 flaky + 8 final-red), keep all account-mismatch/destructive protection negatives and Miniflare runtime checks.
  - **Leaf 4 (`satellite`):** 185 files (88.3k LOC) in `workspaces/seo/satellite-network/`, `write-satellite-*`, `arch-plan-satellite-network`, `test-audit-satellite-network`, `dev-render-satellite` (non-frozen only). Consolidate onto 1 fast current-renderer (`1.19.0`) spine, delete brittle `chain-recorded-audit` / `chain-evidence-replay` / `fixture-weave` byte/Chromium pins and duplicate unit matrices.
- **Wave B (3 parallel leaves — run after Wave A lands on a fast, clean merge queue):**
  - **Leaf 5 (`dev-build-astro` + `design-and-verify`):** 108 files (18.9k LOC) + ~31 `--self-test` scripts. Consolidate into 1 fast Astro build+gates spine (`kept-set`) with surviving browser checks in the serial heavy group (`flaky.md` `1a`), deleting redundant per-gate `--self-test` scripts and wording/snapshot duplicates.
  - **Leaf 6 (`_shared` + `integrations` + `backlink` + `other-skills` + `workflow-scripts`):** ~147 files (53.7k LOC). Keep objective library contracts (`secret-env`, `schema-plan`, `repo-paths`), trimmed `backlink-audit-spine`, `technical-seo-fix` spine, and slimmed `test:factory-update` (5 final-reds fixed); drop redundant matrices and unwired proof helpers (including Formspark runner per `kept-set.md` `2a`).
  - **Leaf 7 (`hooks` non-walk-control slice ONLY):** Audit ~200–250 non-walk-control files of the 420 hooks files (plus fix `unit-verdict-blocks.test.ts`'s 8 flakes). **Hard exclusions:** keep all walk-control replays untouched until `lean-walk-control`, keep all N3 protection negatives, and keep `session-trace.ts`, `capture-seo-planning.ts`, and `capture-website.ts` untouched for `lean-scoreboard`.

### Inside each area leaf — how per-test verdicts work (script + model + Devil's Advocate)
1. **Free pre-triage (`script`):** Partition the area's files into 3 buckets using Phase 0's manifest:
   - *Auto-protect (skip deletion):* kept spines, N3 protection negatives, walk-control replays, `lean-scoreboard` capture scripts.
   - *Low-risk batch candidates:* `ever_failed_since_Nov12 == 0` AND `risk_tags == empty` AND `covered_by_kept_spine`.
   - *Deep audit bucket:* `ever_failed > 0` OR `risk_tags != empty` OR high-churn (`>=5 commits`) mixed files.
2. **Worker audit (`implement-issue`, 3 parallel workers per wave, 10–25 files per brief):** For each file/test, answer OpenClaw's 4 questions (`test-audit/SKILL.md`: protected behavior? credible regression? can a kept E2E spine catch it through the real caller? test-only seam?) plus `cdowin`'s import check (*passes if imports return undefined?*), and assign one verdict: **Keep**, **Trim wording/noise**, **Fold step into kept E2E spine**, or **Delete (naming surviving catcher)**.
3. **Devil's Advocate pass (Margins PR #84 pattern):** Before committing deletions, an independent agent pass (slot B in review, or a dedicated challenger subagent in-leaf that sees ONLY the candidate deletions and production callers) argues **against** every proposed deletion in the *Deep audit* bucket (auth/access, spend, data loss, races, outside contracts) PLUS a **10-file random sample** of the *Low-risk* bucket. Any test where the challenger names a realistic failure mode no kept spine catches stays (or gets folded into the spine first).
4. **Planted-defect check (real caller boundary — OpenClaw `#205573` & Chen et al. `arXiv:2612.02421`):** For every area spine that replaces deleted unit tests, run **1 deliberate break per major outcome** (including 1 negative/error-contract break so swallowed errors cannot hide) and record that the kept spine goes red before deleting the replaced files.
5. **Commit & verify:** Script one `Test-Change: <path> <ledger ref>` line per deleted/edited file (working around unlanded akrogon `#187`), leave a per-area ledger, and run `akrogon verify`.

---

## 4. Guards: objective checks (4a) versus judgment

| Guard | Objective (script, fits 4a) | Judgment (agent / reviewing seat) |
|---|---|---|
| **Class pre-triage & exclusions** | Script verifies pure-class AST/import rules, excludes `run.js` Playwright specs, live smokes, walk-control replays, and `lean-scoreboard` scripts; checks `risk_tags`. | Whether a mixed test's remaining behavior is already covered by a kept spine. |
| **10-file sample gate** | Script draws a deterministic 10-file random sample per class/bucket and counts how many lack a catcher (`>2` halts the class). | Judging whether each sampled file's named catcher truly fails on that bug. |
| **Cut Ledger & `Test-Change:`** | Script verifies every deleted path appears in the leaf's ledger with non-blank columns and has a matching `Test-Change:` trailer (until `#187` lands). | Judging whether the ledger's "accepted gap" is genuinely minor. |
| **Devil's Advocate & second reader** | Script forces routing of every `risk_tag` file (login/access, money/spend, data loss, races, outside contracts) into the challenger queue. | Challenger and slot B arguing whether a realistic break would slip past kept tests. |
| **Planted-defect proof** | Script/run-check records exit code non-zero on the planted break and zero after revert. | Picking a realistic defect at the caller boundary (not a helper-only break). |

---

## 5. Cost estimate (wall time and tokens, with basis)

**Basis from live repo records:** `issues/log.jsonl` (`2026-11-20..12-04`, n=237 merged leaves) shows **90 min median** open-to-merged leaf time under the old 7.5 min / 50%-red merge queue; `issues/chart/*/USAGE.md` shows **40k–160k output tokens** per multi-pass leaf/chart. Running A's literal *"2 agents per individual test"* over 541 files (~6,000+ cases) would cost ~15–30M+ tokens and 12–20 leaves.

**Estimated cost of the pre-triaged, file-batched procedure (8 leaves total):**
- **Wall time:** **~6–8 hours total** at `max_active: 3` (Leaf 0: ~45m; Leaf 1: ~75m; Wave A of 3 parallel leaves: ~120m, dropping merge verify to ~2m; Wave B of 3 parallel leaves: ~90–120m).
- **Tokens:** **~1.2M–2.0M output tokens** (~15–25M cached input tokens across 8 leaves × A+B+workers), **$0 in test runs** (zero paid model calls inside tests). This directly honors *"Make the tests small but meaningful"* and *"you don't have to refix what's already been actually fixed"*: we delete redundant historical proofs once a kept spine covers the outcome instead of nursing or re-proving settled bugs, and save ~40% of audit tokens by skipping walk-control hook tests (replaced in chart 5) and N1-pending dead blueprints.

---

## 6. Practitioner additions changing this procedure (Aug–Dec 2026)

Additions beyond `slots/research-regrowth.md` and `slots/seed-B.md`:
- **Chen, Mo, He (`arXiv:2612.02421`, 2026-12-01 — *Green CI, Swallowed Errors*):** Plain CI accepted **85.8%** (strict linters **50.0%**) of error-swallowing fixes; executable boundary contract witnesses cut that to **0.0–6.0%**. **Procedure change:** Require at least one negative/error-contract planted break per area spine before deleting error-handling unit tests.
- **DorkOS (`dork-labs/dorkos`, `.agents/skills/pruning-tests/SKILL.md` & `ci/ledger/261201-034525`, 2026-12-01):** Prunes one package/area at a time in an isolated worktree against a written keep-rubric, proving nothing lost its guard before tightening the baseline. **Procedure change:** Confirms area-by-area leaves over repo-wide sweeps.

---

## 7. What this could break or invite later

1. **Akrogon `#187` not landed yet:** While `lean-tests` runs under old `plan-issue`/`check-issue`, planning seats may try to write *new* unit tests for the cut leaves themselves! **Guard:** Every cut leaf's brief explicitly invokes signposts `3a` (proof = recorded planted-break + green `akrogon verify`, zero new permanent tests except the planned `technical-seo-fix` spine) and scripts per-file `Test-Change:` trailers.
2. **Broken imports from deleted test helpers:** Deleting files across areas can leave dangling helper imports or `tsconfig` / `package.json` script targets. **Guard:** Keep `verify-wiring` / `tsc` in `cheap`, and delete `package.json` scripts only in the leaf that removes their last file (final collapse to folder roots runs in the wiring leaf after Wave B).
3. **Emdash / satellite / Astro over-cutting:** Removing flaky browser/server tests without checking whether the kept spine hits the same route/restart edge case can hide real consumer breaks (T3 Code restored 22, alphaXiv 39, Margins 57). **Guard:** Devil's Advocate on all high-risk + ever-failed files, plus planted-break proof through the real caller before deletion.
4. **Serial heavy group slowing Wave B:** Moving surviving browser/server/build tests into one serial group (`flaky.md` `1a`) only stays fast if Wave A actually cuts redundant EmDash/deploy/satellite bloat first — hence putting Wave A before Wave B and before final wiring.
