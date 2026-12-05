# Territory map: lean-scoreboard (slot C)

Chart 1 of 13 in `framework-lean` (signposts 1a: measure first). Builds two baselines every later `lean-*` chart reports against:

- **Client runs**: false stops and repair rounds, then active minutes per run with fan-out, then tokens.
- **Fix loop** (this repo's akrogon process): repair rounds per leaf, verify red rate, merge red rate.

All numbers below come from read-only inspection of `/home/ivan/Work/infra/tamdoma/framework`, `/home/ivan/Work/infra/akrogon`, `~/.claude/projects/`, local `.git/tamdoma-blocks.jsonl`, and GitHub consumer repos (`Tamdoma` and `MDConsultingNY`). Client names and personal paths are anonymized.

---

## Live baseline snapshot (2026-12-03)

### Fix-loop baseline (`issues/*.jsonl`)

| Metric | 30d (`2026-11-03..12-03`) | Full schema (`2026-11-25..12-03`) | Source & trap |
|---|---:|---:|---|
| Merged leaves (`all` / `non-sat`) | 502 / 494 | 100 / 98 | `issues/log.jsonl` (198 satellite slugs across `issues/closed/` + slug names) |
| Slot-A `fix_rounds` mean (`>0%`) | 1.04 (`62.4%`; non-sat `1.02`) | 1.21 (`63.0%`) | Undercounts: excludes slot-B `check.repair -> merge` (`akrogon/src/phase.ts`) |
| True repair cycles (`review/merge -> repair/fix`) | **1.52** (`1.06` rev + `0.46` mrg; **79.1%**) | **1.84** (`1.43` rev + `0.41` mrg; **87.0%**) | **16.7% (30d) to 24.0% (Nov 25+)** of merged leaves went through `check.repair` with `fix_rounds == 0` |
| Merge `verify` **first-try** red (`all` / `non-sat`) | 49.6% / 49.9% (`Nov 12+`, n=778) | **54.5% / 57.2%** (n=154; `Nov 23+`: **48.5%**, n=235) | `issues/verify-runs.jsonl`: `cmd.exit != 0 \|\| cmd.rerun != null` |
| Merge `verify` **rerun-rescued flake** rate | 22.1% (`Nov 23+`, 52/235) | **29.2%** (45/154) | Masked by `framework:rerun` enabled `2026-11-23` (`akrogon/src/verify.ts`) |
| Merge `verify` **final** red (post-rerun) | 26.4% (`Nov 23+`, 62/235) | **25.3%** (39/154) | Naive `exit != 0` reads half the true failure rate after Nov 23 |
| Merge `verify` wall time (med / p90) | 447s / 723s (`Nov 23+`) | 464s (7.7m) / 730s (12.2m) | `issues/verify-runs.jsonl` `end - start` |
| Leaf `cheap` red rate (med / p90 wall) | 7.9% (24s / 44s, `Nov 23+`, n=478) | 6.9% (25s / 39s, n=317) | `issues/verify-runs.jsonl` (`scope == "leaf"`) |
| Merge attempt red rate | **32.0%** (243/759, Nov–Dec) | **30.1%** (43/143) | `issues/merge-attempts.jsonl` (legacy batch `members > 0`: 72 red / 4 merged / 1 ejected) |
| Merge red attribution (`attempt` FK) | Unlinked before Nov 25 | 33 verify red (3 timeouts), **8 no verify row**, **2 green verify then failed** | **23.3% (10/43)** have no recorded cause (`akrogon/src/land.ts` drops `exit.reason`) |

### Client-run retrospective baseline (local transcripts + `.git/tamdoma-blocks.jsonl`)

- **Local consumer transcripts** (`~/.claude/projects/-home-ivan-Work-personal-*`): 12 dirs, 94 top sessions (742.6 MB), 1,260 subagents (5,687.4 MB), `2026-09-14..12-03`. Only **4 of 12** dirs ran framework hooks. **One consumer (`personal#09`) is 91% of bytes (5.85 GB), 85% of subagents (1,076), and 97% of `advance-phase.ts` calls (86/89).**
- **Strict hook-envelope refusals** (deduped by `tool_use_id`, excluding `api-request-blob` echoes and Bash stdout): **324 total** — **78 top-session, 246 (76%) inside subagents**. Top codes: `spec-bash-write` (123), `fork-scratch` (65), `legacy:malformed-structured-path` (34), `log-route` (33), `handoff-schema-invalid` (24), `session-lease` (5), `effort-failure` (5), `browser-path-policy` (4), `orchestrator-write` (4), `phase-sequence` (3).
- **Local block ledger** (`<git-common-dir>/tamdoma-blocks.jsonl`, `.claude/hooks/infrastructure/block-ledger.ts`): present on 2 of 12 local consumer repos (19 real + 119 real = 138 real blocks; cross-validates `personal#09` at **119 ledger rows vs 121 strict transcript blocks**), plus 136 real rows (and 9,555 `test_run` rows) in this repo's `.git/tamdoma-blocks.jsonl`.
- **Fan-out on `personal#09`** (two largest multi-phase sessions):
  - Session A (`Nov 19..Dec 1`, 896 subagents, 51 `advance-phase` calls): subagent work `4,431.5m`, union wall `2,032.8m`, **effective fan-out `2.18x`**, peak concurrency `21`.
  - Session B (`Nov 9..19`, 179 subagents, 9 `advance-phase` calls): subagent work `1,238.3m`, union wall `490.9m`, **effective fan-out `2.52x`**, peak concurrency `21`.

---

## Fork 1: Where client-run numbers come from

### Empirical audit of all 6 candidate surfaces

1. **GitHub consumer repos** (`gh repo list Tamdoma` and `MDConsultingNY`, need N4):
   - `Tamdoma`: 69 repos, 26 active non-infra pushed since `2026-10-01`. Only **5/26** commit `.spec/`; 10 have `.claude/` with `.spec/` gitignored.
   - `MDConsultingNY`: 74 repos (73 active, 56 pushed since `2026-10-01`). Of 12 most recent sampled: 8 commit `.spec/`, 3 gitignore `.spec/`, 1 has neither.
   - **Use**: Blueprint popularity and release-version inventory only. Zero block, duration, fan-out, or token telemetry.
2. **Consumer `.spec/` logs** (sampled GitHub repo with 491 `.spec/` blobs: 81 `/logs/*.md`, 100 `orchestrator/` files):
   - `state.md` tracks phase index and status. Skill `/logs/*.md` are prose reports (`type, skill, phase, handoff, created`).
   - **Zero** `.hook-state.json`, `agent-ledger`, `tamdoma-blocks.jsonl`, tokens, durations, or blocks. `hook-state-checkpoint.ts` deletes phase dispatch records on phase advance (`map-merged.md`).
   - **Use**: None for client-run telemetry.
3. **Local `.git/tamdoma-blocks.jsonl`** (`.claude/hooks/infrastructure/block-ledger.ts`):
   - Appends `{ts, source, rule, code, skill, session, attempt, file, diagnostic, test_run}` per `exitBlock()`. Lives in `.git/`, so it never pushes to GitHub.
   - **Gaps**: Only 2/12 local consumer repos have it; zero duration/token/fan-out fields; **3 live hooks on `main` bypass `exitBlock`/`appendLedgerLine`** (`pretool/pretool-personal-browser.ts`, `infrastructure/session-lease.ts`, `userprompt/typed-entry.ts`).
4. **Local Claude transcripts** (`~/.claude/projects/-home-ivan-Work-personal-*`):
   - Only historical surface with tokens (`cost-state` on 92/94 sessions + `message.usage`), subagent concurrency intervals, turn durations, and hook blocks (324 strict blocks, 76% in subagents).
   - **Gaps**: Severe selection bias (4 active dirs; 1 consumer = 91% of bytes; `personal#02` ran an older pre-unified-block release); covers `website` and `landing-pages`, zero full walks of `technical-seo-fix`, `technical-seo-audit`, `satellite-network-v2`, `backlink-portfolio-audit`, or `data-led-pr-campaign`; multi-day sessions mix human idle wait and ad-hoc debugging (`hooks:selftest` inside a consumer repo).
5. **`akrogon run-check` fixture captures** (`~/.claude/projects/-tmp-akr-run-run-*`: 65 dirs, 139 sessions, 139 subagents, 144 MB, `Nov 24..29`; plus `~/.claude/projects/-var-tmp-akr-1000-*`: 155 dirs, 449 sessions, 446 subagents, 418 MB, `Nov 3..25`):
   - Inspected samples (`website-writing-brief`, `ia-spine-seo`, `local-area-facts`, `composition-finalize`): every session has `subs=1` and ~3 parent messages. They are **single-skill proof captures**, not multi-phase blueprint walks, with zero parallel fan-out.
   - **Use**: Cheap single-skill regression inputs (chart 10), not a blueprint-level client baseline.
6. **Fresh measured runs per kept blueprint** (standing paid-run grant `2026-11-23 3b`; fixture/digital-twin seams for live-effect lanes per N6):
   - Headless, reproducible, zero human wait, pinned SHA/model/effort, captures both `tamdoma-blocks.jsonl` and parent+subagent JSONLs.
   - **Cost**: Token spend per benchmark run; full kept-blueprint list waits on N1, though top active blueprints (`local-business-website`, `technical-seo-fix`, `advertising-landing-page` per `map-merged.md`) are clear initial anchors.

### Options

- **1A — Retrospective transcripts only**: Parse local consumer transcripts + `tamdoma-blocks.jsonl`.
  - *Cost*: $0. *Breaks later*: Charts 2–12 cannot compare before/after without waiting weeks for organic client work; confounded by client, blueprint, and model changes; zero coverage of non-website blueprints.
- **1B — Fresh measured runs only**: Skip historical transcripts; run fresh walks per kept blueprint.
  - *Cost*: Higher token spend; blocks chart 1 on N1 and misses which checks actually fail real client sessions today.
- **1C (Recommended) — Two-track client scoreboard**:
  - **Track 1 (Retrospective baseline, now, $0)**: Parse local consumer transcripts (top + subagents) and `.git/tamdoma-blocks.jsonl` to establish real-world block taxonomy by code, subagent share, and fan-out profile. Use GitHub (`Tamdoma` + `MDConsultingNY`) only for blueprint inventory.
  - **Track 2 (Paired benchmark pack, incremental)**: Define 1 short, repeatable seeded slice per kept blueprint (starting immediately with 1–2 top spines — e.g., a 3–5 phase `website` slice including one parallel batch fan-out phase, expanding after N1; live-effect lanes stay on fixtures/digital twins per N6). Capture `main` baseline once, then run paired before/after **only** on charts that change runtime behavior (signposts 3a: charts 4, 5, 7, 8, 9, 10, 12).
  - *Reason*: Real production hotspots immediately at $0, plus an unconfounded zero-human-wait ruler for every runtime chart.
  - *Cost*: ~150 LOC parser + controlled paid runs on runtime-touching charts (covered by standing grant).

### Lifetime pitfalls

- **Subagent blind spot**: 76% of strict blocks (246/324) and most tokens sit in `*/subagents/*.jsonl`. Reading only top-level session JSONLs misreports blocks by ~4x.
- **Echo and Bash-stdout pollution**: Grepping raw JSONL lines hits `api-request-blob` (50 phantom copies in our scan) and plain `Bash` stdout (`hooks:selftest` or `git grep` polluted >=6 of 33 hits in `personal#09` `3b1c7061`). Parsers **must** match only Claude Code's hook-refusal envelope (`^(PreToolUse|PostToolUse|Stop|SubagentStop|UserPromptSubmit)(?::\w+)? hook error:`) inside `type == "user"` `tool_result` (deduped by `tool_use_id`) and `attachment`/`system` hook records.
- **Single-client dominance**: Never average `personal#02, #09, #10, #11` into one number (`personal#09` = 91% of bytes). Report per-project rows beside totals.
- **Eval-awareness / overfitting** (OpenAI & METR 2026): Keep Track 2 seed cases out of shipped/prompt-indexed paths (`issues/scoreboard/seeds/` or outside repo) so coding agents do not overfit to the benchmark.

---

## Fork 2: Objective "false stop" and "repair round" definitions vs model judgment (4a rule)

Binding rule (`forks/signposts.md` 4a): deterministic code decides **only** objective yes/no, exists/not, or fixed-class facts. Semantic judgment belongs to a human or model.

### Objective vs judgmental split

| Metric | Objective (deterministic script) | Judgmental (human/model rubric) |
|---|---|---|
| **Client false stop** | (1) **Hook crash / fail-closed error** (`pretool-write-error`, `pretool-skill-error`, `enforcement-error`, non-zero `hook_non_blocking_error`): 100% false stop.<br>(2) **Strict hook blocks by `(hook_event, code, 5a_class)`** from hook envelopes + `tamdoma-blocks.jsonl`.<br>(3) **Burst lease collisions** (e.g., 5 parallel `meta-batch-slot-*` `Skill` calls blocked by `session-lease` in 3s in `personal#09`).<br>(4) **Retry-succeeded flag** (blocked tool succeeds within <=3 turns): objective *candidate* signal only (fixing a genuine missing field also succeeds). | **Semantic false-stop rate**: whether a `handoff-schema-invalid`, `verification-gate`, `checkpoint-gate`, or `user-phase-write` refusal stopped valid work or caught a real defect. |
| **Client repair round** | (1) **Hook-block retry cycles** (distinct blocked attempts followed by retry).<br>(2) **Same-phase skill/gate re-dispatches** (invocations >1 of the same skill or `run-verification-gates.ts` before `advance-phase.ts` succeeds).<br>(3) **Subagent re-runs** for the same unit/handoff key. | **Silent / prose-prompted repairs** (user asks in free text to redo output, or agent self-fixes after a non-blocking warning). |
| **Minutes per run with fan-out** | Fully objective — **with two required guards**:<br>• Never `cost-state.totalDuration` (includes multi-day idle gaps: `23.8 days` in `personal#02`).<br>• Never raw `sum(system:turn_duration)` (includes human wait: in `personal#09` `3b1c7061`, 21 turns >30m were `2,039.8m` of `3,404.0m` = **60% human wait**).<br>• Report: `active_wall_min` (gap-capped span or `totalAPIDuration + totalToolDuration` on headless runs), `subagent_work_min`, `subagent_union_min` (sweep-line union), **`effective_fanout = work / union`**, and **`peak_concurrency`**. | None. |
| **Tokens** | Fully objective — **with two required guards**:<br>• Never read only the last `cost-state`: Claude Code **resets `cost-state` on every `--resume`** (verified on session `00fe88c3`: `totalCostUSD` dropped `$13.86 -> $5.98` when `startTime` changed).<br>• Sum **deduped `message.usage`** (final record per `message.id`) across parent + ALL `subagents/*.jsonl` in 4 buckets (`input_uncached`, `cache_creation`, `cache_read`, `output`) + fixed-rate `effective_cost_usd`. Cross-check with sum-over-`startTime`-epochs of `cost-state` (noting `cost-state` also adds Claude Code internal Haiku side-calls: e.g., `38,529` extra Haiku input tokens in `personal#10`). | None. |
| **Fix-loop repair round** | Objective from `issues/log.jsonl`: count **both** `fix_rounds` (slot A `check.fix`) **and** true repair cycles (`from in {check.review, merge}` -> `to in {check.repair, check.fix}`), split `from_review` vs `from_merge`. | None. |

### Options

- **2A — Deterministic proxies only**: Report block counts by code/class, crashes, same-phase re-dispatches, timing/fan-out, and bucketed tokens; skip semantic false-stop grading.
  - *Cost*: $0. *Risk*: Cannot prove a block reduction removed *false* stops rather than useful catches unless paired with outcome checks (3a).
- **2B — Automated LLM judge on every block and session**: Run an LLM grader on all historical and future traces.
  - *Cost*: High token cost and uncalibrated drift (Hamel Husain & Shreya Shankar Sep–Oct 2026 warn raw long traces cause judge context rot and default 0.50 cutoffs misclassify).
- **2C (Recommended) — Deterministic core + one-time 30–50 block human error analysis + binary Pass/Fail rubric on Track 2 paired runs**:
  - Deterministic script owns all objective counts (crashes, blocks by code/class, hook retries, gate/skill re-dispatches, active minutes, fan-out, 4-bucket tokens + fixed-rate cost).
  - One-time open/axial coding on 30–50 sampled blocks from the 324 strict historical blocks (operator + slot A) classifies recurring codes into `crash`, `structural false stop`, `mixed`, or `valid protection` — feeding charts 4 and 5 immediately at $0 recurring cost.
  - Binary Pass/Fail model rubric runs **only** on Track 2 paired runs for `mixed` blocks and deliverable-quality parity (signposts 3a), calibrated against the coded sample.
  - *Reason*: Cleanly satisfies 4a without building a noisy judge pipeline.
  - *Cost*: ~1 hour of one-time trace review + small rubric calls only on Track 2 paired runs.

### Lifetime pitfalls

- **Raw token totals hide real cost**: `cache_read_input_tokens` is **95–98% of raw tokens** (`217.6M` cache read vs `1.2M` output and `8.7M` cache write in `personal#02`), while `output` and `cache_creation` drive most spend. Always track a fixed-price-table `effective_cost_usd` beside the 4 buckets so cache-busting spikes cannot hide inside raw totals.
- **Unlogged hook blocks**: `pretool-personal-browser.ts`, `session-lease.ts`, and `typed-entry.ts` block without calling `exitBlock()`/`appendLedgerLine()`. Until wired into `block-ledger.ts`, `.git/tamdoma-blocks.jsonl` misses `session-lease` parallel fan-out collisions.

---

## Fork 3: Fix-loop scoreboard sources, missing fields, and akrogon seeds

### Inspected surfaces (`issues/` + `/home/ivan/Work/infra/akrogon/src/`)

1. **`issues/log.jsonl`** (9,778 lines, `2026-09-11..12-03`, 1,258 merged slugs):
   - `akrogon/src/phase.ts` increments `fix_rounds` only on `to === 'check.fix'`. Slot-B-repaired leaves (`check.repair -> merge`) stay at `fix_rounds == 0` (**16.7% of merged leaves in 30d; 24.0% since Nov 25**). Already fixable in our reader by counting transitions into `check.repair`/`check.fix`.
2. **`issues/verify-runs.jsonl`** (4,132 lines, `2026-10-14..12-03`; 2,408 `leaf`, 1,724 `merge`):
   - Schema cutovers: `cmd.failures` (`Nov 12`), `patch_id` (`Nov 21`), `cmd.rerun` (`Nov 23`), `attempt` FK + `durations` + `timeouts` (`Nov 25`).
   - **Rerun masking (`akrogon/src/verify.ts`)**: For 1–3 named merge failures, `framework:rerun` runs once, overwrites top-level `exit`/`failures`, and moves the first run into `cmd.rerun`. Since `Nov 23`, **22.1% of merge verifies (52/235; 29.2% since Nov 25)** failed first try and passed on rerun. Top first-try failures since `Nov 23` cleanly split into pure flakes (`criterion 2 gateExcused arm`: 9 fail, 8 rescued, 0 persistent; `capture's settle bound...`: 6 fail, 6 rescued) vs deterministic/script failures (`(script) test:factory-update`: 5 fail, 0 rescued, 5 persistent).
   - **Missing data**: **996/1,001** red verify `.log` files are already deleted; pre-Nov 12 test names are gone; `durations` stores only top-20 single Bun tests (no per-lane totals for `framework:verify:core`); non-Bun script failures collapse to `(script) <name>` or `(unnamed) <name>` (`akrogon/src/flaky.ts`).
3. **`issues/merge-attempts.jsonl`** (1,404 lines, `2026-10-10..12-03`):
   - Schema (`akrogon/src/attempts.ts`) has **no `reason`/`cause` and no `verify_run` ID**. `akrogon/src/land.ts` knows all 5 red causes (`red` verify, `gate` refusal, `conflict`, `dirty`, `keepPlace`/`commandFailed`) and discards them before `appendAttempt`. Even with `verify-runs.attempt` FK (`Nov 25+`), **10/43 merge reds (23.3%) have no cause on disk**.
4. **`issues/timings.jsonl`** (123,019 lines, `2026-10-12..12-03`):
   - **Trap**: Emits a `check_end` per rerun leg (304 merge `verify` `check_end` rows vs 235 `verify-runs.jsonl` runs since `Nov 23`). **Never compute verify red rate from `timings.jsonl`**; use `verify-runs.jsonl` for verify rates and `timings.jsonl` only for phase/wait durations.
5. **Existing tools & dead legacy file**: `akrogon flaky` (`flaky.ts`) already computes red->green flips across reruns, same `tree`, and same `patch_id`. `akrogon timing --cohort` (`timing-report.ts`) computes 20-leaf flow times and ejections. `issues/token-ledger.yaml` ended `2026-08-11` (pre-akrogon dead artifact).

### Repo boundary (lock 8a: this repo only, seeds into akrogon)

**Seeds to file into `/home/ivan/Work/infra/akrogon`**:

1. **Seed A1 (P0 — merge red cause)**: Add `reason` (`verify_red | gate | conflict | dirty | push_refused | push_error | setup | ejected`), optional `verify_run`, and short `detail` to `issues/merge-attempts.jsonl` (`attempts.ts`, `land.ts`). Every value is already in `land.ts` memory.
2. **Seed A2 (P1 — verify lane durations & script failure detail)**: Persist per-lane duration totals and the final failure line for `(script)`/`(unnamed)` failures in `issues/verify-runs.jsonl` (`verify.ts`, `flaky.ts`) so chart 3 (`lean-tests`) retains visibility after `.log` files prune.
3. **Seed A3 (P1 — repair attribution in `log.jsonl`)**: Persist `merge_exit.reason` on `merge -> check.repair` transitions and distinguish `repair_rounds` from slot-A `fix_rounds` (`phase.ts`, `log.ts`).
4. **Seed A4 (P2, optional)**: Add `akrogon scoreboard --since <date>` upstream so fix-loop metrics live once in akrogon instead of per-repo scripts.

**Leaves in THIS repo**: The read-only scoreboard CLI + frozen baseline (Fork 4), plus wiring the 3 bypassing hooks (`pretool-personal-browser.ts`, `session-lease.ts`, `typed-entry.ts`) into `block-ledger.ts`.

### Options

- **3A — Wait for akrogon seeds before locking baseline**: Blocks all 12 downstream charts on another repo.
- **3B (Recommended) — Build reader on existing `issues/*.jsonl` now + file Seeds A1–A3 into akrogon**: Computes exact true repair cycles, `first_try_red` / `rerun_rescued` / `final_red`, top flaking vs persistent tests, and partial merge-red split (`verify_red` vs `unattributed_non_verify` via `attempt` FK) immediately; displays `reason` natively once Seed A1 lands.
  - *Reason*: Unblocks chart 2 today with ~90% of signal on disk and respects 8a. *Cost*: 23.3% of pre-Seed-A1 merge reds stay `non-verify (unattributed)`.
- **3C — Wrap `framework:verify` with a second repo-local JSONL**: Violates 8a ("one implementation per job") and still misses `landGates`, `restack`, and `landPush` failures.

---

## Fork 4: Permanent script, one-off record, or both? Where it lives and how charts report

### Inspected shipping boundary

`.claude/skills/admin-factory-update/scripts/release-build.ts` (`"release already matches main without issues/"`) and `test/fixture-harness-proof.test.ts` (`UPDATER_RESERVED = [".claude/installed-release", ".spec", "issues"]`) confirm that **everything outside `issues/` (and `.github/workflows/release-branch.yml`) ships to all ~92 consumer repos**. Placing a scoreboard script under `.claude/` or root `scripts/` would pollute every consumer repo and add retirement work to chart 13 (`lean-ship-deletions`). Putting it under `issues/scoreboard/` strips it from consumer releases automatically and keeps it next to `issues/*.jsonl`.

### Options

- **4A — One-off markdown record only**: Zero code, guaranteed metric drift across 13 charts (later leaves misread `fix_rounds`, ignore `rerun`, or query `timings.jsonl`).
- **4B — CI/merge gate failing leaves on scoreboard regression**: Violates 3a ("proofs are records, not new permanent tests"), adds verify runtime, and invites Goodharting on single-leaf noise (*AgentPressureBench* 2026).
- **4C (Recommended) — One small read-only CLI + frozen baseline + chart-level delta table**:
  1. **Script**: `issues/scoreboard/measure.ts` (~250–350 LOC Bun TypeScript, zero external deps, read-only):
     - `bun issues/scoreboard/measure.ts fix-loop --since <YYYY-MM-DD> [--last-leaves N] [--exclude-satellite] [--json]`
     - `bun issues/scoreboard/measure.ts client-run --transcripts <dir> [--blocks <tamdoma-blocks.jsonl>] [--json]`
     - `--compare issues/scoreboard/baseline-2026-12-03.json` emits one 8-line `baseline -> current -> delta` table.
  2. **Frozen baseline**: `issues/scoreboard/baseline-2026-12-03.{json,md}` (immutable snapshot tagged with `framework_sha`, `date`, `model_versions`, and exact windows).
  3. **Reporting cadence**:
     - **Every chart 2–13 closing report (required)**: Paste the `--compare` table (fix-loop rolling window + Track 2 paired client-run delta whenever the chart touched runtime behavior per 3a).
     - **Individual leaves (selective)**: Only leaves targeting a tracked metric paste that metric's before/after record; pure dead-code/structural leaves cite reach-check + green verify per 3a without claiming single-leaf red-rate deltas.
  - *Reason*: Reproducible formulas prevent drift, stays out of consumer releases (`issues/`), adds 0 ms to `framework:verify`.
  - *Cost*: ~300 LOC + 1 fast synthetic-JSONL test (`<100ms`).

### Lifetime pitfalls

- **Claude Code JSONL schema drift**: `cost-state` and hook error strings are internal host formats. Validate required keys and **fail loudly** on missing fields instead of silently reporting `0`.
- **Avoiding new permanent bloat**: Retire `measure.ts` or fold fix-loop reporting into `akrogon` (Seed A4) after `framework-lean` completes (8a: one implementation per job).

---

## Fork 5: Baseline window, run selection, and noise handling

### Structural discontinuities in `issues/*.jsonl`

- `2026-10-02`: `check.repair` added. `2026-10-10`: `merge-attempts.jsonl` started. `2026-10-14`: `verify-runs.jsonl` started.
- `2026-11-12`: `cmd.failures` added (100% coverage since; 0% before; 996/1,001 logs gone).
- `2026-11-23`: `framework:rerun` enabled (cut apparent `final_red` from ~50% to ~26%, while `first_try_red` stayed ~49–55%).
- `2026-11-25`: `attempt` FK, `durations`, and `timeouts` added.

### Options

- **5A — Single 60-day window (`Oct 3..Dec 3`)**: Mixes pre/post-`rerun` regimes and lacks failure names for 40/60 days.
- **5B — Single 7-day window (`Nov 26..Dec 3`)**: Too noisy (~80 leaves, ~120 verifies; dominated by whichever epic ran that week).
- **5C (Recommended) — Regime-aligned two-tier fix-loop baseline + paired k=3 client protocol**:
  - **Fix-loop macro baseline (30d: `2026-11-03..12-03`)**: Repair cycles per leaf (`n=502`, non-sat `494`) and merge attempt red rate (`n=759`, `32.0%`). Excludes early-Oct batch-merge regime (`72/77` red).
  - **Fix-loop verify-regime baseline (`2026-11-23..12-03`, n=235; plus `Nov 25+` sub-table, n=154 / 143 merge attempts)**: `first_try_red`, `rerun_rescued`, `final_red`, top flaking vs persistent tests, verify wall med/p90, and `attempt`-linked merge-red split.
  - **Satellite split (always both `all` and `non-satellite`)**: Matches operator message 2. Satellite leaves averaged `2.12` `fix_rounds` vs `1.02` non-sat over the last 30d; unsplit numbers distort core-framework progress.
  - **Rolling comparison & error bars**: Compare against rolling **last 30 merged leaves** and **last 50–100 merge verifies** with **95% Wilson CIs** (at 50%, `n=50` is `±14pp`, `n=100` is `±10pp`). Never claim a red-rate win on `n < 30`.
  - **Client-run noise control (Track 2)**: Pair before/after on the **same seed repo + phase slice + pinned model + effort + fixture/digital-twin snapshot** (cancels task-difficulty variance per Evan Miller / Anthropic). Run **`k=3` paired trials** for text/walk-control/fan-out cuts; report **median + min..max** (never bare mean) and **`pass^3`** (all 3 clean) beside `pass@3`. Stamp `{framework_sha, model, effort, claude_code_version}`; if model or Claude Code updates mid-session, re-run the `before` arm on the same day.

### Lifetime pitfalls

- **Model/harness drift across a multi-week session**: A Claude Code or model update can move tokens or blocks by 20%+ (CursorBench / Anthropic 2026). Unpaired week-old baselines break silently; same-day paired arms stay valid.

---

## Fork 6 (Discovered): Bridging client telemetry to `lean-deliverable-record` and the Portal

Operator messages 5, 8, 9 and signposts 7a require a per-phase deliverable record (chart 6) and phase-end record in walk control (chart 5) feeding the future Client Portal. Today, `.spec/` has zero run telemetry and `hook-state-checkpoint.ts` deletes dispatch records on advance.

- **6A — Keep scoreboard separate from phase-end records**: Forces brittle Claude JSONL scraping indefinitely.
- **6B (Recommended) — Reserve 4 objective header fields for charts 5–6**: Build no phase-end writer in chart 1, but pass a 4-field contract (`started_at`, `ended_at`, `block_counts_by_code`, `skill_attempts`) into charts 5–6 so future client runs self-measure natively and feed Portal charts with one schema. *Cost*: 0 LOC in chart 1.

---

## Practitioner research (August–December 2026)

### Named practitioners & teams

1. **Hamel Husain & Shreya Shankar** (*AI Evals: Everything You Need to Know*, **Sep 18, 2026**; Husain & Antaripa Saha, *How To Use Decision Models for Evals*, **Oct 20, 2026**, `hamel.dev`):
   - *Track record*: Applied eval engineers advising production AI teams; grounded in real trace audits.
   - *Takeaways*: Spend 60–80% of initial effort on **manual open/axial coding of 30–100 real traces**, marking the **first upstream failure** before automating scorers. Use deterministic code for objective rules; use **binary Pass/Fail** judges/decision models only for subjective checks, and **calibrate probability thresholds** against human labels (never trust default 0.50).
2. **Lance Martin & Anthropic Engineering** (*Demystifying Evals for AI Agents*, *Managed Agents / Harness Design*, and Claude Code `/claude-api build-eval` + `hillclimbing`, **Sep 2026**):
   - *Track record*: Built Claude Code and the Claude Agent SDK — the exact runtime Tamdoma uses.
   - *Takeaways*: Evaluate the **model-harness pair**; harness edits swing token spend sharply even at similar pass rates. Separate **capability** vs **regression** evals and **Transcript** vs **Outcome**. Track **`pass^k`** (consistency across all $k$ rollouts), not just `pass@k`, and keep deleting obsolete harness scaffolding as models improve.
3. **Braintrust (Ankur Goyal & team)** (*Eval Agent Responses with Jev*, **Sep 2026**; *The Trace Lake*, **Nov 3, 2026**; *Find Patterns in All Your Observability Data*, **Dec 2026**, `braintrust.dev/blog`):
   - *Track record*: Production eval/trace platform for high-volume agent teams.
   - *Takeaways*: Traditional APM breaks on long-horizon probabilistic agents; store full multi-step traces in a queryable store and cluster recurring failures back into eval cases.
4. **LangChain (Harrison Chase)** (*Interrupt London*, **Oct/Nov 2026**; *LangSmith Engine v2* & *SmithDB*):
   - *Track record*: Largest deployed agent-trace ecosystem.
   - *Takeaways*: Traces are the shared substrate across Model, Harness, and Context; automated trace-mining agents can cluster failures and propose harness fixes with human review.
5. **Cursor (`CursorBench` v3.2/v4.1, late 2026)** & **METR / OpenAI / Cornell (Aug–Nov 2026)**:
   - *Track record*: Cursor operates a massive real-world coding-agent fleet; METR audits autonomous agent harnesses and sandboxes.
   - *Takeaways*: Public static benchmarks hide repo friction; build internal multi-file evals from real sessions and plot **correctness vs median tokens and latency**. Cornell (**Aug 2026**) flagged harnesses miscomputing `pass@k` over unit tests instead of independent rollouts. METR and OpenAI documented **eval-awareness** and sandbox leaks causing large eval-vs-production gaps. *(Pre-Aug foundation still governing paired testing: Evan Miller, Anthropic, "Adding Error Bars to Evals", late 2024.)*
6. **Mergify (*State of Merge Queues 2026*, 200k+ PRs)**, **Datadog Test Optimization**, **Trunk Flaky Tests**, **Buildkite**, and **Uber (`Testopedia` / `FlakyGuard`)** (late 2026 engineering reports & posts):
   - *Track record*: Run merge queues and flaky-test telemetry at industrial scale.
   - *Takeaways*: Merge queues **amplify flaky tests** into batch ejections and queue starvation (mirroring our `72/77` batch red rate). **Reruns create a "red-rate illusion"** that hides instability while burning compute. Separate **first-try flake rate** from **deterministic regression rate**, track **queue dwell time**, and prefer **non-blocking muting/quarantining** (keeping data collection on) over silent retries.

### Agreements, disagreements, and flip conditions

- **Agree**: Inspect raw traces before writing metrics; deterministic code for objective checks, calibrated binary Pass/Fail for semantic checks; paired before/after + `pass^k` with error bars; never let auto-reruns hide first-try flake rates.
- **Disagree 1 — Manual open coding (Husain/Shreya) vs automated trace-clustering agents (Chase / Braintrust)**:
  - *Flip condition*: **Trace volume.** With 4 active local consumer projects and 324 strict blocks, 1 hour of manual+slot-A coding finds root causes faster and cleaner than standing up trace-lake clustering. Flip to automated clustering only once the rebuilt Portal ingests dozens of client runs per week.
- **Disagree 2 — Runtime test quarantine/muting (Buildkite/Trunk/Datadog/Uber) vs rerun-and-fix (akrogon today)**:
  - *Flip condition*: **Team size & immediate test cleanup.** With 1 operator (`max_active: 3`) and chart 3 (`lean-tests`) immediately pruning flaky tests, adding a quarantine state machine to akrogon is excess complexity. Exposing `first_try_red` vs `rerun_rescued` per test lets chart 3 delete or fix the top ~10 flaking tests directly.
- **Disagree 3 — Dedicated Trace Lake (Braintrust/Datadog) vs thin repo scripts (Anthropic lean-harness ethos)**:
  - *Flip condition*: **Lifecycle stage.** During `framework-lean`, a 300-line read-only script over existing JSONLs has zero operational drag; a persistent Trace Lake belongs in the future Portal/Master Factory backend, not in this repo.

### Searches run

`search_web` queries executed on 2026-12-03 covering Aug–Dec 2026: (1) coding agent eval/scoreboard/telemetry/latency/tokens on `anthropic.com`, `openai.com`, `hamel.dev`, `eugeneyan.com`, `braintrust.dev`, `metr.org`; (2) deterministic vs LLM-as-a-judge trace error analysis (`Hamel Husain`, `Shreya Shankar`, `Anthropic`, `OpenAI`, `LangChain`); (3) 2026 posts on `hamel.dev`, `eugeneyan.com`, `braintrust.dev/blog`, `blog.langchain.com`; (4) 2026 posts on `openai.com`, `cursor.com/blog`, `cognition.ai/blog`, `factory.ai/news`, `metr.org`; (5) `anthropic.com/engineering` agent evals/harnesses/Claude Code; (6) late-2026 named queries for `Ankur Goyal`, `Hamel Husain`, `Shreya Shankar`, `Lance Martin`, `Harrison Chase`; (7) specific verification of Husain's Sep/Oct 2026 posts, Lance Martin's `build-eval`/`hillclimbing` + Anthropic *Demystifying Evals*, Braintrust *The Trace Lake* (Nov 2026) + Chase *Interrupt London*, and Mergify *State of Merge Queues 2026* + `CursorBench`; (8) Evan Miller *Adding Error Bars to Evals* / paired bootstrap / McNemar; (9) late-2026 `Buildkite`, `Trunk`, `Datadog`, `Uber` flaky-test/merge-queue telemetry.

---

## Veteran practitioner checklist & remaining traps

1. **Test-run contamination**: In this repo's `.git/tamdoma-blocks.jsonl`, **98.6% (9,555/9,691)** of rows have `test_run != null`; in local consumer B, **69.0% (265/384)** were test runs. Hard-filter `test_run === null` and exclude consumer sessions invoking `hooks:selftest`.
2. **Episode vs raw block counts**: One bad `session-lease` state fired 5 blocks in 3 seconds (`personal#09`). Report both raw block counts and distinct incident episodes (same root code within 60s collapsed to 1 episode).
3. **Wrong client denominator**: Multi-day consumer walks span resumed sessions (`personal#09` ran 51 phase advances in one 12-day session). Normalize retrospective metrics **per phase completed** (`advance-phase` succeeded), and Track 2 metrics **per seeded slice**.
4. **Anti-gaming**: Never make the scoreboard an automated leaf gate; enforce N3 protection checks unconditionally and require outcome proofs (3a) beside any block-count drop.
5. **Reuse akrogon's flake definition**: Align `measure.ts` with `akrogon/src/flaky.ts` (`rerun.failures`, same `tree`, same `patch_id`) so `akrogon flaky` and `measure.ts` never disagree.

---

## Recommended chart 1 (`lean-scoreboard`) work & external seeds

1. **Leaf 1 (this repo)**: Add read-only `issues/scoreboard/measure.ts` (fix-loop + client-run parsers + `--compare` table), 1 fast synthetic-fixture unit test (`<100ms`), and frozen `issues/scoreboard/baseline-2026-12-03.{json,md}` (Track 1 retrospective baseline + 30d and Nov 23/25 fix-loop baselines, stratified `all` vs `non-satellite`).
2. **Leaf 2 (this repo, small)**: Wire `pretool-personal-browser.ts`, `session-lease.ts`, and `typed-entry.ts` into `block-ledger.ts`; document the Track 2 paired benchmark protocol (`k=3`, pinned model/effort/SHA, N6 fixture/digital-twin seams, plus the 4 reserved phase-end header fields for charts 5–6); run Track 2 baseline once on 1–2 anchor spines (`local-business-website` slice + next kept blueprint after N1).
3. **Akrogon seeds (filed to `/home/ivan/Work/infra/akrogon` per 8a)**:
   - **Seed A1 (P0)**: Persist merge-red `reason`, `verify_run`, and `detail` in `issues/merge-attempts.jsonl` (`attempts.ts`, `land.ts`).
   - **Seed A2 (P1)**: Persist per-lane durations and final failure line for `(script)`/`(unnamed)` failures in `issues/verify-runs.jsonl` (`verify.ts`, `flaky.ts`).
   - **Seed A3 (P1)**: Persist `merge_exit.reason` and `repair_rounds` beside `fix_rounds` in `issues/log.jsonl` (`phase.ts`, `log.ts`).
