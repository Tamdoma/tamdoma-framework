# Routing akrogon door's lean-review proposals L1–L7 (slot C)

Verified read-only on `origin/main` (`3b481fb0de`), `issues/config.yaml`, `issues/verify-runs.jsonl`, installed akrogon (`7b8e06f54d`), and `/home/ivan/.akrogon/config.yaml`.

## Measurements

- **M1 (`L1`):** `issues/config.yaml` sets `implement: subagents`. Installed akrogon `src/config.ts` already accepts `implement: z.enum(['subagents', 'inline'])`. `git grep` over `.claude/hooks/` and `.claude/workflow/` confirms zero framework skills or checks depend on akrogon leaf subagents (all `subagent*` hooks guard Claude Code consumer skill dispatches).
- **M2 (`L2`):** Latest merge verify (`2026-12-05T06:53Z`, `satellite-render-test-audit/implementation/check-verify-1796454253573-3835749.log`): `test:emdash-conversion` **611.0s** (59 files / 667 tests; touched by 6% of merges, 31/521, `lean-review-B.md`), `hooks:selftest` **~221s**, `test:variant-parity` **~188s**, `test:sb-hero-first-paint` **~180s**. `renderer-sweep-gate.ts` (`origin/main`) fails closed on missing/unreadable `runtimes.json` Bun entry, unset `AKROGON_BASE`, failed `git diff`, or diff matching `renderers/`, `renderer-expectations/`, or the TypeScript static import closure of `record-expectations.ts` — note `scanNotes` (unresolvable dynamic imports / spawned CLIs) do **not** trigger runs.
- **M3 (`L3`):** `issues/verify-runs.jsonl` begins `2026-10-14T17:46Z`, but `bun test` failing case titles begin **`2026-11-12T12:37Z`**. A naïve pre-Nov-12 git grep (`git log --before="2026-11-12" --name-only --grep="fix\|regress\|repro" -i -- "*.test.*" "*.spec.*"`) hits **808 files** (too broad).
- **M4 (`L4`):** `.claude/settings.json` binds both `pretool/pretool-read.ts` (already calls `refreshLease(hookData.sessionId, leaseNow())`) and `posttool/posttool-read.ts` (21 lines; solely calls `refreshLease` again). `580/581` completed Reads finish within 1 min (`lean-review-D.md`).
- **M5 (`L5`):** `/home/ivan/.akrogon/config.yaml` launches `pi` directly (`pi --model {model} --thinking {effort} -a --exclude-tools request_user_input`), so `.claude/settings.json` Claude hooks never run on `pi` seats.
- **M6 (`L6`, `L7`):** Latest merge verify log confirms `.claude/workspaces/seo/satellite-network/test/chain-timeout.test.ts` spent **62.5s** (`the recorded-pass chain test enforces its measured deadline`) + **14.5s** (`site-nav-routes.test.ts`) sleeping `limitMs + 2500ms`. `.claude/skills/_shared/libraries/browser-owner/index.mjs` (`launchTestBrowser`) spawns a fresh `chromium.launch()` across **20+ callers**.

---

## Routing proposals P1–P7

- **P1 (`L1` — flip `framework/issues/config.yaml` to `implement: inline`):**
  - *Fact:* Verified (M1). Already supported by installed akrogon; no framework check depends on leaf subagents.
  - *Placement:* **Separate operator decision in `lean-tests` (resume/config round)** — NOT automatically satisfied by `solo-leaf-implement` (which flips akrogon's own config and adds no leaf-size rule), and separate from the `cut-rule.md` `## Taken` `2` hold unless the operator opts to unpause using manual small leaves + `inline`. Needs operator answer (`Q1`).
- **P2 (`L2` — fail-closed path-gate heavy merge suites):**
  - *Fact:* Verified (M2), with one technical caveat: `renderer-sweep-gate.ts` tracks static TS imports only (`scanNotes` ignore dynamic imports and `spawnSync`), so gating spawn-heavy suites (`emdash-conversion`, `hooks:selftest`, `sb-hero-first-paint`, `variant-parity`) needs folder-prefix triggers plus fail-closed fallback on shared/config paths (`package.json`, `bun.lock`, `tsconfig*.json`, `.claude/skills/_shared/`, `.claude/hooks/infrastructure/`, `AKROGON_BASE` unset, diff failure).
  - *Placement:* **`lean-tests` — new fork (reopens `CHART.md` `## Destination` *"Full verify at merge stays"* and `flaky.md` `## Taken` item 2)**. Needs operator keep-or-change decision (`Q2`).
- **P3 (`L3` — whole-file cuts + pre-`2026-11-12` regression check):**
  - *Fact:* Whole-file cuts and `verify-runs.jsonl` catch matching are **already taken** (`forks/cut-rule.md` `## Taken` `1a`, 2026-12-05). The pre-`2026-11-12` gap is real (M3), but a repo-wide grep matches 808 files. Cheap targeted check: run `git log --before="2026-11-12" --diff-filter=A --format="%h %s" -- <delete-candidate>` only on files slated for deletion so the reviewer spots explicit bug-reproduction files (`fix(`, `#NNN`) in seconds.
  - *Placement:* **Finding in `lean-tests/forks/cut-rule.md`** (leaf review checklist detail). **No operator question** (covered by `1a`).
- **P4 (`L4` — drop redundant `posttool-read.ts`):**
  - *Fact:* Verified (M4). `session-lease` is walk state (`lean-check-classes` boundary) and an open N3 row (5/5 sampled wrong in `lean-check-classes/slots/map-merged.md`).
  - *Placement:* **`lean-walk-control` intake** (or `lean-check-classes` `split` if N3 drops `session-lease`; note deleting a shipped hook entry requires checking N5 mixed-install safety, though `posttool-read` has no `onFailure: block`). **No operator question now.**
- **P5 (`L5` — `pi` seats bypass `.claude/settings.json` hooks):**
  - *Fact:* Verified (M5), with a crucial boundary: `.claude/settings.json` guards **shipped Claude Code consumer runs**; `pi` runs **akrogon dev/consultant seats** on this repo.
  - *Placement:* **Split:** (a) dev-seat invariants that must bind `pi` too (secrets, destructive ops, test-tampering) -> **`lean-check-classes` N3 carry + akrogon seed** (`akrogon guard` / `framework:verify:cheap` / git hooks); (b) avoiding a heavy Claude-only walk state machine -> **`lean-walk-control` intake**. **No operator question now.**
- **P6 (`L6` — shrink `chain-timeout.test.ts` production deadline sleeps):**
  - *Fact:* Verified (M6: 62.5s + 14.5s = 77s of `sleep` + `Bun.sleepSync`).
  - *Placement:* **`lean-tests` `4a` lane-split / speed leaf** (probe real process-tree kill on a ~1–2s deadline + assert caller constant wiring in `chain-test.ts`, with deliberate-break proof). **No operator question** (leaf mechanism under taken `4a`).
- **P7 (`L7` — pool Chromium in `browser-owner/index.mjs`):**
  - *Fact:* Verified (M6: 20+ callers spawn fresh Chromium).
  - *Placement:* **Reject for `lean-tests` / defer to `lean-astro-lane` intake.** Pooling Chromium before `1a` cuts and `Q2` path-gating builds state-leak flake risk (shared cookies/crash cascades) for browser suites that may be deleted or gated off most merges. **No operator question.**

---

## Operator questions needed now (`lean-tests`)

### Q1 · Flip `framework/issues/config.yaml` to `implement: inline` (`L1`)
- **`1a` (rec):** Flip `issues/config.yaml` to `implement: inline` before unpausing `lean-tests` (keeps the hold until akrogon's smaller-leaf change lands, unless you want to unpause early with manual small leaves). *Cost/risk:* Single-seat implement can hit compaction on oversized leaves; smaller leaves remove that risk. *Still catches failure:* Same `akrogon verify` + slot B review.
- **`1b`:** Keep `implement: subagents` on framework until akrogon's inline trial reports back. *Cost:* Keeps multi-worker token spend on every framework leaf.

### Q2 · Path-gate heavy suites at merge (`L2`, reopens *"Full verify at merge stays"*)
- **`2a` (rec):** Allow **fail-closed path-gating** (same rule as `renderer-sweep-gate.ts`, extended with folder prefixes and shared/config fallbacks) for `test:emdash-conversion` (611s), `test:sb-hero-first-paint` (180s), `test:variant-parity` (188s), and `hooks:selftest` (221s). Always run `framework:verify:cheap` + kept E2E spines; fall back to full verify on `_shared/`, `.claude/hooks/infrastructure/`, `package.json`, `bun.lock`, `tsconfig*.json`, unset `AKROGON_BASE`, or diff failure. *Cost/risk:* An unmapped dynamic/string dependency could skip a gated suite until the next shared-path or release full run. *What still catches it:* Always-on `cheap` + kept spines + fail-closed shared fallback + full verify before release.
- **`2b`:** Keep *"Full verify at merge stays"* (`CHART.md` `## Destination`) and rely only on `1a` deletions + `4a` lane splits (~6 min). *Cost:* Unrelated merges still pay 611s for `emdash-conversion` (94% of merges never touch it) and browser suites.

---

## Research (2026-08 to 2026-12, new vs `lean-review-merged.md`)

- **S1 · *"Evaluating More with Less: Black-Box Test Selection for AI Agents"*, 2026-11-25, `https://arxiv.org/abs/2611.34617`:**
  > "Agentic software systems are increasingly used in development workflows, where changes to the model, prompt, scaffold, tools, or execution environment require repeated testing. Selecting a subset of tests can reduce testing costs while providing quick estimates of agent performance or exposing failures early to support failure analysis."
