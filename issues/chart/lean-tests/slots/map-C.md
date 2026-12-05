# Territory map: lean-tests (slot C)

Chart 3 of 13 (`issues/chart/framework-lean/forks/split.md`, `## Taken`). Goal: move the main proof to a small set of fast, cheap headless end-to-end tests; keep minimal objective deterministic checks (4a); delete wording/source-shape pins and one-off proofs; shrink big fixtures; take the frozen satellite renderer sweep out of verify while leaving renderers and pins on disk (split 3a); fix the ~50% first-run merge red rate; stop regrowth. Full verify at merge stays (4a).

---

## 1. Live baseline and two factual corrections

Inspected surfaces: `package.json`, `bunfig.toml`, `issues/config.yaml`, `issues/verify-runs.jsonl`, `issues/timings.jsonl`, `.claude/hooks/selftest-timings.json`, `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/skills/dev-render-satellite/`, `git log --since=2026-10-03`, `akrogon flaky`, and `/home/ivan/Work/infra/akrogon/` (read-only).

### Test estate size today
- **Test files:** **985** `*.test.*` / `*.spec.*` files (**402,558 LOC**). `framework:verify` covers **926** (14 in `cheap`, 912 in `core`); **59** are orphans (10 under `dev-build-astro/test/lead-trigger` and `mpa-navigation` run indirectly through `node run.js`).
- **Custom runners:** **~90** non-`bun test` commands inside `framework:verify` (`node ... --self-test`, `bun ... run-fixtures.ts`, `verify-*-fixtures.ts`), plus **12** unreached `run-*-proof.ts` files (**408.4 KB**) under `.claude/workflow/scripts/`.
- **Test cases:** One archived green merge log (`inline-markdown-refuses-blocks`, 2026-11-23, `akrogon log`) ran **11,271** Bun tests across 42 `bun test` calls (before `test:emdash-conversion` split into its own lane).
- **Scripts:** **235** total in `package.json`; **188** start with `test`; **201** are reached by `framework:verify` (26 `cheap`, 175 `core`-only); **23** test/replay/proof scripts sit outside verify. Only **8** of the 188 `test:*` names appear in any non-test doc or skill (`.claude/hooks/AREA.md`, `satellite-network/runbook.md`, `emdash-runtime-guide.md`, `toxicity-tiering.md`).
- **Fixtures and frozen renderers (~357 MB total):**
  - `.claude/hooks/tests/fixtures/`: **244.77 MB**, 8,702 files (`118.75 MB` `.jsonl`, `56.60 MB` `.json`, `48.70 MB` `.png`, `3.41 MB` `.mp4`), holding **3,760 byte-identical duplicate copies (44.78 MB wasted)**.
  - `.claude/skills/dev-render-satellite/renderers/`: **50.56 MB**, 869 files.
  - `integrations/tests/`: **17.70 MB** (`9.92 MB` `locations-us.json` + `5.52 MB` `keyword-ideas-live.json` = 15.44 MB DataForSEO dumps).
  - `.claude/skills/test-audit-technical-seo/kit/fixtures/`: **16.71 MB** (Screaming Frog CSVs + 2.65 MB transcripts).
  - `.claude/skills/dev-build-astro/scripts/fixtures/`: **10.72 MB** (**9.92 MB** is one file: `sitemap/social-oversize/dist/og-image.jpg`).
  - `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/`: **7.59 MB**; `.claude/workspaces/seo/satellite-network/test/fixture-network/`: **6.96 MB**; `.claude/skills/test-verify/kit/fixtures/`: **2.39 MB**.

### Two corrections to earlier intake numbers
1. **52 frozen satellite renderer versions, not 26.** `.claude/skills/dev-render-satellite/renderers/` holds **52** version dirs (`1.0.0`–`1.19.0`, `50.56 MB`), each with `render.js`, `assets/`, and a matching JSON in `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/` (52 files). `test:renderer-expectations` (`record-expectations.ts`, **34.88s** in the 2026-11-23 green merge log) checks all 52 on every verify. `RENDERER_VERSION` is `1.19.0`; `PACKAGE_MIN_RENDERER` is `1.12.0` (`render-sites.ts`).
2. **The `akrogon flaky` items in `INTAKE.md` are stale pre-Nov-13 entries.** `akrogon flaky` shows `(log gone)` (35, last `2026-10-26`), `test:variant-parity` (7, last `2026-11-08`, fixed `c1fafe0978`), font-gate browser tests (7 & 5, last `2026-11-11`), capture goto wait (10, last `2026-11-11`), and `test:remote-image` (13, last `2026-11-13`, external `moshi-hook serve`). Active merge reds (`2026-11-23..2026-12-03`) come from EmDash, `deploy-core.test.ts` Playwright service-worker tests, satellite recorded-audit tests, and `unit-verdict-blocks.test.ts`.

### Speed and red-rate baseline (`2026-11-23..2026-12-03`)
- **`cheap` (leaf check):** median **22.3s**, p90 **28.3s**, max 68.0s (n=462 green runs, `issues/timings.jsonl`). Core static checks run fast: `lint` 2.41s, `contracts:verify` 2.26s, `skills:typecheck` 8.08s, `fingerprint:typecheck` 1.93s, `skills:scan` 0.48s, `sections:scan` 0.03s, `validators:verify-secret-env*` 1.12s.
- **`verify` (merge check):** median **447.0s (7.5 min)**, p90 **723.2s (12.1 min)**, max **1,265.0s (21.1 min)** (n=235 completed merge runs, `issues/verify-runs.jsonl`).
- **Merge red breakdown (n=235; matches `fix-loop.md`):**
  - Green first run: **121 (51.5%)**.
  - First-run red, green on rerun (proven flake): **52 (22.1%)** — non-satellite **47 / 201 (23.4%)**.
  - Final red: **62 (26.4%)** — non-satellite **55 / 201 (27.4%)**.
  - **Hidden noise inside the 62 final-red runs:** **21** later passed green on the **exact same `patch_id`** without code edits (persistent flake or main-red), plus **4** EmDash/browser timeout or env failures. Only **~37 / 235 (15.7%)** were real leaf breaks. Roughly **two-thirds of all first-run reds (~77 of 114)** are noise.

---

## 2. Material forks

### Fork 1 (Q1): What "headless E2E" means here, and which spines stay

In an ordinary backend (Peter Albert's X post), headless E2E calls service APIs without UI. Here, a blueprint walk feeds hooks, scripts, and an LLM. Merge verify cannot call live paid models; a fake model cannot prove prompt quality.

**Options:**
- **1a (Two-tier split — Recommended):**
  - **Tier 1 (in merge verify, $0 tokens, deterministic, target < 90s wall):** **Headless plumbing spines.** Scripted drivers run real CLI, hook, build, and validator boundaries on tiny seeded clients using minimal recorded/seeded model outputs. No live models, no live APIs, and headless Chromium only where HTML/CSS render is the deliverable.
  - **Tier 2 (out of verify, 3a records on touching charts):** **Live model walks.** Run the `lean-scoreboard` 3-job step-bench (`page brief`, `seo-planning-national`, `3-page parallel`, 5 runs/side, 70–100 session cap) plus 1 thin real walk per touched blueprint (`lean-walk-control`, `lean-astro-lane`) only when a chart changes model-read text or dispatch plumbing.
- **1b (Live model walks in merge verify):** Rejected. Costs minutes and paid tokens on every leaf (487 merged leaves/month), adds model nondeterminism to merge, and breaks 3a/4a.
- **1c (Keep all 13 existing spine files untouched):** Keeps 25k+ LOC of bloated multi-stage suites (`ia-spine.test.ts` 7,432 LOC, `client-voice-spine.test.ts` 3,488 LOC, `composition-spine.test.ts` 2,768 LOC).

**Kept Tier-1 headless E2E set (8 compact spines, ~45–75s parallel wall time):**

| # | Spine | Existing base to keep or shrink | Outcome proven | Est. wall |
|---|---|---|---|---|
| 1 | **Walk-control lifecycle** | `phase-advance-replays.test.ts` (13.6s) + key race/lease/outcome cases (`lost-receipt`, `pruned-child`, `session-lease`, `fork-terminal-stop`, `unit-outcome-spine`) | Admission → dispatch → gate verdict → approval → step-commit → `advance-phase` → stop. **Survives until chart 5.** | 12–18s |
| 2 | **Website build + gates** | Replace `thin-build` (147s), `meta-content-coverage` (133s), and ~40 `--self-test` scripts with **1** minimal Astro build → real `dist/` → real architecture/schema/sitemap/CSP checks + 1 fast Chromium check | `local-business` / `national-brand` / `ecommerce` static build emits valid HTML, routes, sitemap, JSON-LD, CSP, and clean render | 15–25s |
| 3 | **SEO planning & IA** | Slim `ia-spine.test.ts` (7,432 LOC → 1 fast case/stage on tiny seeds); keep `capture-seo-planning.ts` | Records → phrases → IA → wireframe → `check-seo-plan` | 5–8s |
| 4 | **Client-voice batch writing** | Slim `client-voice-spine.test.ts` (8.8s, 3,488 LOC → 1 local + 1 website batch path); keep `capture-website.ts` | Batch prep → parallel slot handoff → validation → assembly | 4–6s |
| 5 | **Backlink audit** | Trim `backlink-audit-spine.test.ts` (6.8s, already in `cheap`) to 1 canonical pull → analysis → disavow/report path | `backlink-portfolio-audit` deterministic pipeline | 3–5s |
| 6 | **Satellite network v2 (current renderer)** | 1 compact multi-site pipeline (plan → assembly → current `RENDERER_VERSION` `1.19.0` render → verify-network), replacing 433s `test:satellite-network` + 232s `satellite-network-plan` + 140s `audit-satellite-network:unit` + 96s `render-satellite` | `satellite-network-v2` renders and verifies a multi-site network on current renderer | 15–25s |
| 7 | **Formspark stateful wiring** (new) | 1 headless `provision → wire → submit → doctor` test on a ~120 LOC `Bun.serve` twin (replaces 156 KB `run-formspark-build-wiring-proof.ts` + 6 orphan tests) | Form provisioning, wiring, submission, and doctor check | 1–2s |
| 8 | **Factory update consumer** | Slim `test:factory-update` (5x final-red) to 1 temp-consumer upgrade + rollback/conflict check with no full git-history walk | `admin-factory-update` safely updates consumers (needed for `lean-ship-deletions`) | 3–5s |

**Uncovered outcomes today:**
- **Website trio (`local-business-website` — #1 consumer blueprint, 16–25 repos):** No single fast build-to-verify spine exists today; Spines #2–#4 close this.
- **`technical-seo-fix` (#2 blueprint, 11–15 repos) & `advertising-landing-page`:** No dedicated E2E spine; add a small smoke only if N1 keeps them active and they regress.
- **Portal deliverable record & outbox (`7a`):** Built in `lean-deliverable-record` once N8 API exists.
- **EmDash:** Handled in Fork 8 (depends on N1).

**Constraint (`lean-scoreboard/CHART.md`, `## Off route`):** Keep `.claude/workflow/scripts/lib/session-trace.ts`, `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts`, and `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` runnable in place (or move with step-bench in the same leaf).

**Cost & pitfall:** 2–3 leaves (~1–2 days). **Pitfall:** deleting micro-tests before the replacement spine exercises the real path hides breaks (`LESSONS.md` 2026-09-29 *last-leaf integration serial defects*). Prove every kept spine catches a deliberate planted break before deleting what it replaces.

---

### Fork 2 (Q2 / X5): Recorded transcripts and big fixtures (~307 MB excl. frozen renderers)

Where the **307 MB** sits:
- **`.jsonl` transcripts:** **118.75 MB** in `.claude/hooks/tests/fixtures/` (`client-voice-spine` 45.0 MB, `ia-spine` 22.1 MB, `unit-outcome` 9.1 MB, `composition-spine` 6.4 MB, `backlink-audit-spine` 5.4 MB, `finished-site-review` 4.9 MB, `context-delivery` 4.2 MB, `schema-spine` 3.1 MB, `fork-terminal-stop` 2.3 MB) + ~4.5 MB in skill fixtures. Most bytes are unread thinking traces and full file reads.
- **DataForSEO JSON dumps:** **59.44 MB** (`44.0 MB` in `fixtures/ia-spine/phrases/` + `15.44 MB` in `integrations/tests/fixtures/dataforseo/`).
- **Media & screenshots:** **48.70 MB** `.png` in hooks fixtures (**47.4 MB** inside `unit-outcome/rendered-review/` with 6x–10x duplicate header PNGs), **9.92 MB** single `og-image.jpg` (`dev-build-astro/scripts/fixtures/sitemap/social-oversize/dist/`), **3.41 MB** `.mp4` (`mockup-video`).
- **Screaming Frog CSVs:** **~10 MB** (`test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/`).
- **Duplicates:** **3,760 byte-identical extra copies (44.78 MB)** inside `.claude/hooks/tests/fixtures/`.

**Options:**
- **2a (A's pure goldens now):** Delete all transcripts immediately and write hand-crafted JSON goldens. Rejected now: breaks walk-control replays before chart 5 (`lean-walk-control`) and drops real CLI hook envelopes (`LESSONS.md` 2026-10-07, 2026-10-17).
- **2b (Hybrid B+C now, transition to A after chart 5 — Recommended):**
  1. Keep all walk-control replay fixtures green through chart 5 (`fork-terminal-stop`, `analytics-apply`, `agent-ledger`, `context-acceptance`, `subagent-stop-completion`, `gate-route-binding`, `outcome-spine`, plus 1 minimal `unit-outcome` case) while stripping unread thinking/tool blobs and deleting 47.4 MB of duplicate `unit-outcome` PNGs.
  2. Replace 59.4 MB DataForSEO dumps, 10 MB Screaming Frog CSVs, and 9.92 MB `og-image.jpg` with tiny seeds (<50 KB total; generate the oversize image buffer in memory).
  3. Trim spine recordings to 1 minimal replay per kept spine and dedupe 44.78 MB identical copies by script. Shrinks repo fixtures from **~307 MB → <15 MB** (>95% reduction).
  4. After `lean-walk-control` lands, retire old hook transcripts into compact state-transition goldens (A's model).
- **2c (Keep raw transcripts or move to Git LFS):** Adds LFS friction without fixing staleness.

**Keeping recordings reproducible as models change:**
- **Assert invariants, never model prose or byte-identical snapshots.** Stop pinning exact Chromium revisions or 1-byte `chrome.json` hashes (`chain-recorded-audit.test.ts` caused repeated unrelated merge reds).
- **Stamp provenance** (`model`, `effort`, `claude_code_version`, `schema_version`, `recorded_at`, `capture_cmd` — already in `capture-seo-planning.ts` `meta.json`).
- **Re-record only on contract or major model shifts** as part of 3a paired runs, never on routine commits (aligns with Husain & Shankar 2026-09-22).

**Pitfall:** Aggressive JSONL trimming can break `log-facts` or `effort-from-transcript` readers (`LESSONS.md` 2026-10-21). Run all walk-control replays immediately after trimming, and keep the 3 `lean-scoreboard` capture scripts compatible.

---

### Fork 3 (Q3): Cut classes by rule (5a/4a) vs kept objective deterministic checks

**Options:**
- **3a (Approve 7 cut classes once + minimal objective keep-list + 3a Cut Ledger — Recommended):** Matches 5a (classes approved once, outcome checks by name, protection checks never).
- **3b (Approve every file by name):** Unworkable across 985 test files; violates 5a.
- **3c (Drop all unit tests — strict Albert/Schmalbach):** Loses sub-second protection negative tests that E2E spines rarely hit (`LESSONS.md` 2026-09-19 `..` path traversal, 2026-09-16 `operation-input-all-accounts`); contradicted by Broadbent (2026-11-16) and Vaccari (2026-11-11).

**Cut classes to approve once:**

| Class | Measured size | Examples & why it goes | Surviving catcher (3a) |
|---|---|---|---|
| **C1. Pure doc / wording / lesson pins** | **39** pure files (**7,572 LOC**) + wording checks inside **369** mixed files | `skills-typecheck-switch` (**60 historical reds** pinning a `LESSONS.md` line!), `repair-rule-text.test.ts`, `photo-gate-doc.test.ts`, `workflow-forbidden-phrases.test.ts`, `residue-close-docs` | `contracts:verify` (YAML/routes) + 3a paired runs when model text changes |
| **C2. Source-shape pins** (regex/text scans on `.ts`/`.js`) | **23** pure files (**7,035 LOC**) + mixed checks | `teardown-timeout.test.ts` (`LESSONS.md` 2026-10-21), `wrangler-spawn-scan.test.ts`, `test:sb-arch-source-checks` | `tsc`, `lint`, and behavioral spines calling real code |
| **C3. Meta / wiring / `bun test`-spawning self-tests** | **39** files (**11,576 LOC**) | `verify-aliases.test.ts` (**1,260 LOC**, 57 churn commits, 18 reds), `test:sb-*-meta`, `selftest-no-copies`, `selftest-reruns`, `parallel-selftest-exit`, `verify-history-free` | Folder-root discovery (Fork 4) + one ~40-line `verify-wiring.test.ts` |
| **C4. One-off proof runners & tests** | **12** `run-*-proof.ts` (**408.4 KB**) + **26** proof test files (**6,807 LOC**) | `run-formspark-build-wiring-proof.ts` (156 KB) + 6 orphan tests; `run-internal-gate-function-proof.ts` (43 KB); `fixture-weave-recorder-repair.test.ts` (8 final-reds) | 3a: proofs are records, not permanent code; Formspark moves to Spine #7 |
| **C5. Frozen satellite renderer sweep (out of verify; files & pins stay — split 3a)** | **52** frozen versions (`1.0.0`–`1.19.0`, 50.56 MB); `test:renderer-expectations` (34.9s) + ~8 frozen `.test.ts` files | `record-expectations.ts` (1,170 LOC), `render-frozen-*.test.ts`, `frozen-contact-package.test.ts`, `package-freeze.test.ts`, `render-pinned-runtime.test.ts` | On-demand `bun run satellite:verify-frozen` (run on freeze or Bun upgrade); current `1.19.0` stays in Spine #6 |
| **C6. Dead / unreached / N1-deleted parts** | **4** dead-by-filename (**704 LOC**) + **39** mentioning dead modules + N1 removals | `effort-preflight.test.ts`, `phase-precondition.test.ts`, `validate-handoff-fixtures.test.ts`, browser-packs tests; pitch / live-site-audit / journey-strategy / emdash per N1 | Obsolete (8a: guard goes with its part) |
| **C7. Redundant per-gate `--self-test` & byte-snapshot parity tests** | **~50+** `node ... --self-test` / `run-fixtures.ts` in `rest-a..d`; ~400+ granular skill tests | `test:sb-h1-meta`, `test:sb-markdown-leak`, `test:variant-parity`, `chain-recorded-audit` chromium/1-byte pins, `body-binding` historical checkout parity (61s timeout, `unnamed-verify-reds` C6) | Kept headless E2E spines (#2, #6) running real gates; gates also shrink in charts 4 & 7 |

**Kept objective deterministic core (~15–20s in `cheap`):**
- **Static:** `lint` (2.4s), `hooks:typecheck` + `skills:typecheck` + `fingerprint:typecheck` (~10s), `contracts:verify` (2.3s; trim hardcoded historical `EFFORT_ORACLE` date maps later in `lean-check-classes`), `skills:scan` (0.5s), `sections:scan` (0.03s), `hooks:verify-mojibake`, `test:schema-version-bumps` (0.1s), `integrations:verify`.
- **Protection negatives (N3 — never cut by class):** `validators:verify-secret-env*`, `path-security.test.ts`, `spec-sandbox-paths.test.ts`, `validate-spec-path.test.ts`, `validate-partner-identity.test.ts`, `file-read-scope-outside` / `business-read-undeclared` / client-original write guards, Cloudflare account-mismatch & destructive-action refusals (`access-gate.test.ts`, `pick-hosting-account.test.ts`).
- **Core schema & contract boundaries:** `validate-handoff-schema.test.ts`, `blueprint-resolution.test.ts`, `log-facts.test.ts`, `schema-plan.test.ts`, and walk-control replays until chart 5.

**Naming the survivor (3a rule):** Every cut leaf adds a 3-column **Cut Ledger** (`Removed file/class | Failure mode guarded | Surviving proof or "4a/obsolete"`) in its brief/report, verified by slot B. Mixed files (369 files mixing behavior and wording) are not regex-deleted blindly; clean them only when their spine replaces them or their chart touches them.

---

### Fork 4 (Q4): Test wiring — collapse 188 scripts and hand-balanced lanes to folder roots?

**What `/home/ivan/Work/infra/akrogon` actually requires (`src/verify.ts`, `src/flaky.ts`, `src/run-check.ts`, `docs/reference/checks.md`):**
- `issues/config.yaml`: `checks` (`cheap`), `merge_checks` (`verify`), `merge_covers: [cheap]`, `rerun` (`verify: bun run framework:rerun`).
- Output parsing (`scanBunOutput` in `src/flaky.ts`): reads standard Bun `(pass)` / `(fail)` titles, timeout carets, and `prefix | Exited with code N`.
- **Custom non-`bun test` scripts hurt akrogon:** They print no `(fail) <title>`, so akrogon marks them `(script) <name>` / `(no test name)` (`nameless()` in `flaky.ts`, `named()` in `verify.ts`), breaking `mainRedCover`, cross-tree `akrogon flaky`, and single-test reruns.
- `rerun-named-failures.ts` scans `package.json` scripts reachable from `framework:verify` that end in a single `bun test` (no `&&`). Fewer directory-scoped `bun test --isolate` scripts make rerun **simpler**.
- `akrogon` has **zero** dependency on `rest-a..d`, `core-lane-a..c`, `verify-aliases.test.ts`, or the 188 `test:*` names.

**Options:**
- **4a (Collapse to ~5 folder-root commands + replace `verify-aliases.test.ts` — Recommended):**
  - Keep `issues/config.yaml` keys unchanged (`cheap`, `verify`, `merge_covers: [cheap]`, `rerun`).
  - **`framework:verify:cheap`** (~15–20s): static checks (`lint`, `typecheck`, `contracts:verify`, `skills:scan`, `sections:scan`, `hooks:verify-mojibake`, `validators:verify-secret-env`, `test:schema-version-bumps`, `integrations:verify`) + `bun test --isolate` on the small protection/wiring set.
  - **`framework:verify:core`** (~45–90s, capped via `TAMDOMA_VERIFY_JOBS=4` in `run-verify-stages.ts`): **4–5 folder-root `bun test --isolate --timeout=30000` commands** (`test:hooks`, `test:skills`, `test:integrations`, `test:e2e`, plus optional `test:satellite`), excluding `*.live.test.*` and `test/manual/`. Put frozen renderers on an explicit non-verify command (`satellite:verify-frozen`).
  - Delete `core-lane-a/b/c`, `rest-a/b/c/d`, and ~175 single-skill `test:*` scripts; update the 8 doc references.
  - Replace 1,260-LOC `verify-aliases.test.ts` with a ~40-line `verify-wiring.test.ts` checking only: (1) every `bun test` script uses `--isolate`; (2) no bare `.claude/...` arg without `./`; (3) no file runs twice across `cheap` and `core`. **Drop `orphaned`, `missingNames`, and pinned lane lists.**
- **4b (Keep 188 named scripts and rebalance `rest-a..d`):** Retains 100+ lines of fragile `package.json` boilerplate and custom `(script)` blind spots.
- **4c (One flat `bun test --isolate ./.claude ./integrations`):** Too coarse; pulls in live/manual/frozen-renderer tests and mixes `cheap` with `core`.

**Cost & pitfall:** Must land in Leaf 1 because `verify-aliases.test.ts` blocks deleting or unwiring any test until its base-ratchet goes. Also fold/wrap any surviving Playwright `run.js` specs (`lead-trigger`, `mpa-navigation`) into a single browser E2E entry or Spine #2.

---

### Fork 5 (Q5): Why merge verify is red ~50% on first run — and which leaf cuts the most

Over `2026-11-23..2026-12-03` (n=235 merge runs): **48.5% all / 50.7% non-satellite** failed first run (**114 / 235**). **52 (22.1%)** passed on immediate rerun; **21** of the 62 final-red runs later passed on the **same `patch_id`**; **4** hit hard timeouts/env errors. Only **~37 (15.7%)** were real leaf breaks.

**Active noise sources (`issues/verify-runs.jsonl`, `2026-11-23..2026-12-03`):**

| Source | Flaky runs (of 52) | Final-red runs (of 62) | Wall-clock cost | Mechanism |
|---|---|---|---|---|
| **1. EmDash local-server & conversion** (`dev-build-emdash/test/*`, `emdash-kit/local-dev*.test.ts`) | **18** (`add-offer-sitemap` 6, `static-parity` 4, `emdash-routes` 3, `spine` 2, `local-dev*` 2) | **11** (`local-dev-deadline` 5, `add-offer-sitemap` 3) | **12 of top 20 slowest tests** (60–244s each); `emdash-kit` 446s + `emdash-routes` 224s+ | Spawns live Astro/EmDash dev servers + `bun install` + port restarts under heavy load; hits 30s/240s deadlines (`LESSONS.md` 2026-12-01). |
| **2. Playwright SW & browser races** (`dev-cf-workers-deploy/test/deploy-core.test.ts`, `chain-capture-private-browser`, `sb-hero-first-paint`) | **10+** (`deploy-core.test.ts` SW settle tests alone: **10**) | **7+** (`site-capture-reuse` 3, `private-browser` 2, `deploy-core` 2) | `deploy-core.test.ts` (15,421 LOC!): **214s**, SW tests **150s median** (300s timeout); `private-browser` **55s** | Launches real Chromium inside CF deploy tests, monkey-patches `globalThis.setTimeout` (`driveSettleBound`) + `page.evaluate`, races SW registration under load. |
| **3. Satellite recorded-audit & fixture-weave** (`chain-recorded-audit`, `chain-evidence*`, `fixture-weave-recorder-repair`) | **13** (`chain-recorded-audit` 6 runs / 9 fails, `chain-evidence` 2, `rework` 2, `fixture-weave` 2) | **26** (`fixture-weave` 8, `chain-evidence` 6, `chain-evidence-replay` 5, `chain-recorded-audit` 5) | `satellite-network` **433s**; `satellite-network-plan` **232s**; `audit-satellite-network:unit` **140s** | Pins exact Chromium revision & 1-byte `chrome.json` hashes; spawns tool chains with tight 15–30s timeouts. |
| **4. Hooks & CF Pages reconcile flakes** (`unit-verdict-blocks`, `redeploy-reconcile`, `stop-excluded-worker`, `test:factory-update`) | **13** (`unit-verdict-blocks` **8**, `redeploy-reconcile` **5**) | **17** (`redeploy-reconcile` 8, `factory-update` 5, `stop-excluded-worker` 4) | `hooks:selftest` **296s** (5,668 tests); `cf-pages-deploy` **67s** | `unit-verdict-blocks` runs 3x full gate+git lifecycles in one test; `redeploy-reconcile` loops 4 crash stages hitting 30s limit; `factory-update` walks git repos. |
| **5. Uncapped 16-lane parallel overload** (`framework:verify:core`) | Amplifies all 4 | Causes cascade timeouts | Median **447s** (p90 **723s**) | Spawns 16 lanes whose children spawn `--parallel=8/4/4/4/3` (**30+ concurrent Bun/Astro/Chromium workers**); `TAMDOMA_VERIFY_JOBS` in `run-verify-stages.ts` is unset. |

**Options:**
- **5a (Cut top flake clusters + cap concurrency — Recommended):**
  1. **Biggest single leaf:** Remove/shrink EmDash per N1 (Fork 8) + replace `deploy-core.test.ts` Playwright SW-settle timing tests with pure state-machine unit tests. Removes **~35–45% of flaky reds** and **>3 min** wall clock.
  2. **Second leaf:** Retire brittle `chain-recorded-audit` / `chain-evidence-replay` / `fixture-weave` byte/Chromium pins and move 52-version `test:renderer-expectations` out of verify. Removes **~25–30%** of reds.
  3. **Third leaf:** Fix/simplify `unit-verdict-blocks.test.ts` (8 flakes), `redeploy-reconcile.test.ts` (5 flaky + 8 final-red), and `test:factory-update` (5 final-red), and cap core parallelism (`TAMDOMA_VERIFY_JOBS=4`).
- **5b (More reruns or a quarantine list in akrogon):** Masks broken tests, adds merge-queue delay, and violates `verify-revisit` Q5 (fix or delete flakes, never quarantine).

**Target outcome:** First-run merge red rate drops from **48.5% (50.7% non-sat)** toward **~15–20%** (matching real breaks), and merge verify drops from **7.5 min** to **< 2 min**.

---

### Fork 6 (Q6): Digital twins — where a stateful fake pays for itself

Per the operator's 12th message (*"only when needed so tokens aren't wasted for non-important things"*) and MockBench (`arXiv:2610.14629`: agent-built mocks pass while silently diverging in behavior; verified locally by `LESSONS.md` 2026-10-10 *Formspark pagination contract*, where a stub validated the client's wrong query param):

| Outside service | Footprint (prod / test) | Existing seam / fake | Decision | Reason & token payoff |
|---|---|---|---|---|
| **Formspark** (`integrations/formspark/`) | 9 prod / 23 test + 156 KB proof runner + 6 orphan tests | 3 local-server tests; endpoint configurable | **BUILD TINY TWIN (~120 LOC `Bun.serve`)** | Small 4-route stateful API (`create`, `update`, `submit`, `list/doctor`). Replaces 156 KB proof runner + 6 orphan tests + 5 unit files; powers Spine #7. Pair with 1 manual live smoke against drift. |
| **Portal** (`integrations/portal/`) | 14 prod (rebuilding under N8) | Base URL seam in 8 commands | **DEFER → BUILD AFTER N8** | We own both sides (`7a`). Don't build against dead API; add a tiny twin once new portal API lands to test outbox push & idempotency. |
| **DataForSEO** (`integrations/dataforseo/`) | 7 prod / 8 test + **59.44 MB** dumps | `baseUrl` seam in 6 prod files | **SKIP TWIN → TINY FIXTURES (<20 KB)** | Stateless request/parse API. Five small JSON fixtures replace 59.4 MB at near-zero code cost. |
| **Cloudflare** (`dev-cf-*`, `cf-transport`, EmDash) | 53 prod / 83 test | 16 `Bun.serve`/Miniflare tests; 15 seams; wrangler shims | **SKIP CUSTOM TWIN** | Vast drifting API (`LESSONS.md` 2026-10-02 versions vs deployments, R2 errors). Use official **Miniflare** (with `MF-Original-URL`, `LESSONS.md` 2026-11-25) only for kept runtime Worker tests, plus stateless stubs for account-safety guards (N6). |
| **Google APIs** (GA4/GTM/GSC/PSI) & **Chrome SERP** | 8 prod / 19 test; SERP uses operator Chrome | PSI seam; GA4/GTM payload stubs | **SKIP TWIN** | Huge OAuth/API surface; SERP risk is real DOM + CAPTCHA (N7), which a twin cannot simulate. Keep tiny payload fixtures + real readback (N6/N7). |
| **Lens** (`integrations/lens/`) | 14 prod / 13 test | Base URL seam; 2 local HTTP stubs | **KEEP THIN STUB** | Low red rate (2 final-reds); no extra twin needed unless promoted to a spine. |
| **Ahrefs** | 4 prod / 5 test | `baseUrl` seam | **SKIP TWIN** | Stateless read API; tiny fixtures suffice. |
| **Browser / Chrome / blepsis / Playwright** | 52 prod / 107 test | Real Chromium | **NO FAKE TWIN — LIMIT REAL BROWSER TO SPINE #2** | Cannot fake CSS/DOM; stop spawning Chromium in 107 files (especially `deploy-core.test.ts`). |
| **Model CLIs (`claude`/`codex`/`gemini`)** | 36 prod / 67 test | `session-trace.ts` + `.jsonl` | **NO LLM TWIN** | Fake LLM proves zero prompt quality; use trimmed recordings (Tier 1) + pinned `claude` step-bench (Tier 2). |

**Options:** **6a (Selective: Formspark twin now, Portal after N8, tiny fixtures/Miniflare elsewhere — Recommended)** vs **6b (Full Digital Twin Universe)** (high token burn + MockBench drift) vs **6c (Zero twins)** (keeps Formspark proof bloat and leaves future Portal outbox untested).

---

### Fork 7 (Q7): Stopping regrowth — framework leaves vs akrogon seeds (8a)

Four earlier charts — `verify-speed` (Oct 8), `test-cost` (Oct 13), `suite-reshape` (Oct 19), `suite-regrowth` (Nov 21) — failed to stop growth. Over `2026-10-03..2026-12-03`, the repo added **+21,689** test/fixture files and deleted **-7,466** (**+14,223 net**), emitting **41,024 `Test-Change:` trailers**. Top churned files (Broadbent's metric): `verify-network.test.ts` (133 commits), `deploy-core.test.ts` (109), `ia-spine.test.ts` (99), `validate-handoff-schema.test.ts` (95), `client-voice-spine.test.ts` (85), `network-plan.test.ts` (73), `verify-aliases.test.ts` (57).

**Why it always regrew — two one-way ratchets:**
1. Every earlier chart locked *"every existing check still runs"*, shuffling lanes while leaves kept appending files.
2. **In `framework`:** `verify-aliases.test.ts` blocks removing any test/script while forcing every new test into `framework:verify`; there is no fixture-MB cap, max-file-size cap, or proof-runner ban.
3. **In `/home/ivan/Work/infra/akrogon` (separate repo — seeds only per 8a):**
   - `skills/plan-issue/SKILL.md` (`## plan.synthesis`): mandates writing and committing new permanent tests for every done-criterion before product code.
   - `skills/check-issue/SKILL.md` (`## check.review`, `## check.repair`): mandates a permanent regression test per bug fix; states *"A new test needs no cited source"* while deletions require a cited brief outcome; treats *"wording coupling that does not fail today"* as a non-blocking Nit.
   - `src/verify.ts` (`decideSlow`): auto-accepts any 14-day/20-run slowdown as the *"new normal"* (`close: 'accepted'`), ratcheting the wall-time alarm upward.

**Options:**
- **7a (Hard budgets in `framework` + 4 seeds in `akrogon` — Recommended):**
  - **Leaves in `framework`:**
    1. Gut `verify-aliases.test.ts` base-ratchet (Fork 4).
    2. Add a <0.2s `verify-budget.test.ts` in `cheap`: enforces **total test fixtures ≤ 25 MB** (excluding `dev-render-satellite/renderers/`), **no single fixture file > 500 KB** (blocks another 9.92 MB `og-image.jpg` or 12.4 MB JSON dump), and **zero `run-*-proof.ts` files** (enforces 3a).
    3. Print a clear `OVER BUDGET (>120s)` warning line in `run-verify-stages.ts` without flaking the exit code.
  - **Seeds for `/home/ivan/Work/infra/akrogon` (8a — NOT leaves here):**
    1. **Seed A (`plan-issue` & `check-issue` proof policy):** Honor a repo `test_policy` (matching 3a/4a) so `plan.synthesis` proves criteria via existing spines or one-off `run-check` records rather than mandating a new permanent test per leaf, and `check.repair` may extend a spine case or record proof instead of creating a new test file per fix.
    2. **Seed B (`check-issue` asymmetry flip):** Require any *new* permanent test file or >100 KB fixture to justify why no existing spine/static check catches the failure; promote pure doc-wording and source-shape pins from Nit to blocking Fix.
    3. **Seed C (`src/verify.ts` hard `budget_ms` + `akrogon flaky --since`):** Support a static `budget_ms` cap in `issues/config.yaml` that never auto-accepts creep, and add `--since <ISO>` to `akrogon flaky` so fixed historical flakes don't pollute triage.
    4. **Seed D (`src/phase.ts` `Test-Change:` cut-class glob):** Keep `Test-Change:` against silent builder test-weakening (Vaccari, Tornhill, ExecCritic), but accept a directory/glob citation referencing an approved cut-class chart decision so cleanup leaves don't need 500 single-line trailers.
- **7b (Fix `framework` only, no akrogon seeds):** Charts 4–13 will immediately regrow hundreds of permanent leaf tests under `plan-issue` / `check-issue`.
- **7c (Remove `Test-Change:` completely):** Invites coding agents to silently weaken/delete failing tests to get green.

---

### Fork 8 (Surfaced by live data): EmDash (`dev-build-emdash`) before `N1` lands

`dev-build-emdash` is reached only by two extensions (`emdash-cms`, `emdash-add-offer`, `map-merged.md` E5) and awaits mark `N1` in `lean-removals`, yet owns **100 test files (30,934 LOC)**, **12 of the 20 slowest tests (60–244s)**, **18 of 52 flaky runs (34.6%)**, and **11 of 62 final-red runs**.

**Options:**
- **8a (Ask operator in this chart's fork round to take EmDash out of default verify pending N1, or collapse to 1 fast smoke if kept — Recommended):** Freeze/delete under N1 removes 35% of flakes and >3 min wall clock immediately; if N1 keeps EmDash, collapse all 100 files in `lean-tests` to **1** headless conversion smoke (~15–20s, no 240s dev-server restart races).
- **8b (Leave all 100 EmDash files in verify until chart 7):** Keeps the #1 wall-time and flake drag running across every leaf of charts 4, 5, and 6.

---

## 3. Practitioner research (August–December 2026)

Starts from `practitioners-B.md` (P1–P8), `practitioners-C.md` (#9–#13), and `practitioners-C-2.md` without repeating them; adds only new August–December 2026 primary sources closing gaps for `lean-tests`.

**Key session points applied here:** Broadbent (2026-11-16, cut by commit churn vs bug-catch history); Schmalbach (2026-10-06, 6,000 → 63 tests + <1 min budget) and Callaway (Oct 2026, -811k unit LOC); Vaccari (2026-11-11, customer tests as read-only data + thin unit layer + twins); Husain & Shankar (2026-09-18/22, black-box task evals, minimal objective deterministic checks, real traces over stale recordings); MockBench (`arXiv:2610.14629`, Oct 2026, agent mocks pass while diverging); TestSuiteBench (`arXiv:2610.13065`), ExecCritic (`arXiv:2609.09133`), Tornhill (2026-09-03), and Ding et al. (`arXiv:2610.14460`, Oct 2026, re-execution/cache flips).

### New sources in the window (2026-08-03 to 2026-12-03)

1. **Shuyang Xie, Shuxiao Xie, Feng Zhu, Yanli Ji, Wangmeng Zuo** — Software-testing researchers evaluating coding agents as test-suite auditors.
   - *Coding Agents as Test-Suite Auditors: Finding What Official Suites Miss While Approaching What They Catch* (`arXiv:2608.01715`, **2026-08-03**).
   - **Finding:** Target-blind coding agents auditing slim suites uncovered hundreds of verified "accepted-but-buggy" programs missed by official suites, certified with legality validators and consensus oracles.
   - **Agreement & flip:** Supports keeping a **small permanent E2E suite** backed by targeted adversarial audits / deliberate-break proofs (3a) instead of hoarding 11,000 unit tests. Flips when no spec or oracle exists to certify findings.
   - **Moves:** Forks 1 & 3.

2. **Binhang Qi, Yiming Liu, Yun Lin, Jin Song Dong** — Empirical SE researchers studying agent test generation from requirements.
   - *Req2Test-Bench: Benchmarking LLM Agents for Behaviorally Adequate Test Generation from Software Requirements* (`arXiv:2610.36584`, **October 2026**; 5,086 BDD instances across 8 OSS repos and 5 languages).
   - **Finding:** Agents reliably generate tests that compile and pass, yet score poorly on behavioral kill-completeness against real faults.
   - **Agreement & flip:** Reinforces TestSuiteBench, Dan Luu (Sep 2026), and Pasternak et al. (Nov 2026): forcing agents to write new tests on every leaf (`akrogon` `plan-issue`) grows volume without catching bugs. Flips only when tests target high-leverage behavioral contracts with deliberate breaks.
   - **Moves:** Fork 7 (Akrogon Seeds A & B).

3. **Erin Son & Kaiyi Li (Shopify Engineering)** — Engineers running Shopify's autonomous coding agent (`River`, co-authoring ~1 in 8 merged PRs) in Shopify's monorepo.
   - *How River takes security work from a fix to merge* (`shopify.engineering`, **2026-09-02**; follow-up to Libbey & Moreno, May 2026).
   - **Finding:** Moving an autonomous agent's fixes through a freshness-gated merge queue required fast, deterministic local checks and cutting CI/drift stalls, lifting merge pass rates from **~10% to ~80%**.
   - **Agreement & flip:** Confirms merge-queue speed and flake rate gate total agent throughput across charts 4–13. Flips only in low-churn repos where human retries are cheap.
   - **Moves:** Forks 4 & 5.

### Out-of-window background (not counted in Aug–Dec 2026)
- Mitchell Hashimoto (*The Pragmatic Engineer*, early 2026: serial merge queues break under 10x–100x agent churn), StrongDM / Justin McCarthy (*Software Factory*, early 2026), Birgitta Böckeler (*Maintainability Sensors*, May 2026).

### Searches that found nothing stronger in the window
- `site:engineering.fb.com OR site:dropbox.tech OR site:netflixtechblog.com OR site:stripe.com OR site:datadoghq.com OR site:ramp.com OR site:buildkite.com OR site:graphite.dev "flaky" OR "quarantine" OR "merge queue" August..November 2026`: **0 matching posts**.
- `"recorded" OR "replay" OR "VCR" OR "cassettes" LLM agent evals drift stale models 2026` and `"digital twins" OR "fake" OR "recorded" agent evals August..November 2026`: returned vendor summaries (`joinloop.co.in`, `testmuai.com`, `galtea.ai`, `devops.com`) which were discarded; cassette-drift advice therefore rests on Husain & Shankar (Sep 2026), Ding et al. (Oct 2026), and our own `verify-runs.jsonl` and `LESSONS.md` (2026-10-08).

---

## 4. Practitioner questions and lifetime pitfalls

1. **Will Leaf 1 deadlock on `verify-aliases.test.ts` and `Test-Change:`?** Yes unless Leaf 1 replaces `verify-aliases.test.ts` first. Until Akrogon Seed D lands, bulk-deletion leaves must script one single-line `Test-Change: <path> <reason>` per removed test/fixture file in the final trailer block (`LESSONS.md` 2026-10-24).
2. **Will fixture cuts break `lean-walk-control` (chart 5) or `lean-scoreboard`?** High risk if cut blindly. Keep every walk-control replay passing through chart 5 (trim only unread blobs and duplicate PNGs), and keep `session-trace.ts`, `capture-seo-planning.ts`, and `capture-website.ts` intact for step-bench.
3. **Will taking 52 frozen satellite renderers out of verify hide Bun-upgrade breaks?** Controlled risk (split 3a). `LESSONS.md` 2026-10-23 documents `RENDERER_RUNTIME_UNTESTED` after host Bun upgrades; moving `record-expectations.ts` to `bun run satellite:verify-frozen` keeps the tool ready for Bun upgrades and new freezes without taxing every merge.
4. **Will folder-root `bun test` runs resurrect env/process leak flakes?** Yes without `--isolate` and `afterAll` cleanup (`LESSONS.md` 2026-09-26, 2026-09-28, 2026-10-15, 2026-10-17, 2026-11-21 `expect().rejects` 50–100x browser slowdown, 2026-12-01 `NODE_ENV=test` leak into Vite/Astro builds). Keep `--isolate` enforced by `verify-wiring.test.ts` and keep `bunfig.toml`'s `spec-sandbox-preload.ts`.
5. **Can a lean suite miss silent twin drift or protection breaks?** Guard Formspark (and later Portal) twin drift with 1 manual live contract smoke command. Put N3 protection negative tests in a dedicated folder under `cheap` explicitly off-limits to class cuts.
6. **Do leftover custom scripts cripple `akrogon`?** Yes: any non-`bun test` verify command logs `(script) <name>` (nameless in `akrogon/src/flaky.ts`), disabling `mainRedCover` and single-test reruns. Convert every kept check (except `lint`, `tsc`, `contracts:verify`) to `bun test`.
7. **Will charts 4–13 immediately regrow the suite?** Guaranteed if Akrogon Seeds A & B are skipped: `plan-issue` and `check-issue` will keep generating new permanent test files per leaf. File the 4 seeds right away alongside the local budget test.
8. **How do we prove the win against `lean-scoreboard`?** Re-run `python3 issues/chart/lean-scoreboard/baseline/fix-loop.py` and require movement beyond the two-sample ± margin (`±6.4%` all / `±6.9%` non-sat on first-run red; baseline median 447s).

---

## 5. Suggested leaf sequence

1. **`unlock-wiring-and-frozen-renderers`**: Replace 1,260-LOC `verify-aliases.test.ts` with ~40-line `verify-wiring.test.ts`; move 52-version `test:renderer-expectations` (35s) and frozen-version tests out of verify into `satellite:verify-frozen` (split 3a); set `TAMDOMA_VERIFY_JOBS=4` on `framework:verify`.
2. **`cut-top-flakes-and-emdash`**: Remove or collapse EmDash verify tests per N1 (Fork 8); replace `deploy-core.test.ts` 150s Playwright SW-settle tests (10 flakes) with pure state-machine tests; fix/simplify `unit-verdict-blocks.test.ts` (8 flakes), `redeploy-reconcile.test.ts` (5 flaky + 8 final-red), and `test:factory-update` (5 final-red). *(Largest red-rate and wall-time cut.)*
3. **`cut-classes-and-proof-runners`**: Run approved 5a/4a class cuts with a 3a Cut Ledger — delete C1 pure doc pins (39 files), C2 pure source-shape pins (23 files), C3 meta self-tests (38 files), C4 `run-*-proof.ts` (12 files, 408 KB) + proof tests (26 files), C6 dead-module tests, and brittle satellite `chain-recorded-audit` / `fixture-weave` byte/Chromium pins.
4. **`shrink-fixtures-and-formspark-twin`**: Build the ~120 LOC Formspark `Bun.serve` twin + Spine #7; replace 59.4 MB DataForSEO dumps, 10 MB Screaming Frog CSVs, and 9.92 MB `og-image.jpg` with tiny seeds/in-memory generation; dedupe 44.78 MB and strip unread JSONL blobs + 47.4 MB `unit-outcome` screenshots while keeping walk-control replays and `lean-scoreboard` capture scripts green (`~307 MB → <15 MB`).
5. **`consolidate-spines-and-folder-roots`**: Consolidate kept Tier-1 headless spines (#1–#8, replacing Astro `--self-test` and satellite micro-suite sprawl); collapse 188 `test*` scripts and `core-lane-*`/`rest-*` into ~5 folder-root `bun test --isolate` commands; update the 8 doc references; add `verify-budget.test.ts` (25 MB fixture cap, 500 KB max file, zero `run-*-proof.ts`) and 120s wall-time readout.
6. **Akrogon seeds (filed via `seed-issue`, not leaves here — 8a):** Seed A (`plan-issue` / `check-issue` proof policy), Seed B (review asymmetry flip + doc/source-pin Fix), Seed C (hard `budget_ms` + `akrogon flaky --since`), Seed D (approved cut-class `Test-Change:` glob).
