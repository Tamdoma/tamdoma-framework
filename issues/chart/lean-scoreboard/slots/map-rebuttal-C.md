# Rebuttal: lean-scoreboard map (slot C)

Disagreements, factual corrections, and challenged recommendations against `issues/chart/lean-scoreboard/slots/map-merged.md`:

## 1. F7 — `verification-gate` is not missing from the ledger (B hit P8); only 2 hooks bypass it (C self-correction)

- **B's claim is false**: Scanning all 1,354 JSONL files under `~/.claude/projects/-home-ivan-Work-personal-*` (94 top + 1,260 subagents) finds **0** occurrences of `[tamdoma][BLOCK][verification-gate]` inside real Claude Code hook-refusal envelopes (`^(PreToolUse|PostToolUse|Stop|SubagentStop|UserPromptSubmit)(?::[A-Za-z0-9_-]+)? hook error:`). All **6** `tool_result` hits are `hooks:selftest` stdout inside `Bash` calls in `personal#09` (the P8 echo/stdout trap). In code, `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts` (`id: 'verification-gate-failure'`) runs through `.claude/hooks/pretool/pretool-skill.ts`, which exits via `exitBlock()` (`pretool-skill.ts` lines 537, 605, 629) -> `appendLedgerLine()`. Confirmed on disk: `personal#09`'s `.git/tamdoma-blocks.jsonl` already contains 5 real rows with `rule: 'verification-gate-failure'`.
- **Self-correction on C's 3-hook list**: `.claude/hooks/infrastructure/session-lease.ts` is a library helper whose `{decision: 'block'}` return is passed into `exitBlock()` by both `pretool-skill.ts` and `pretool-bash-lease.ts` (confirmed: `personal#09`'s `.git/tamdoma-blocks.jsonl` already contains 5 real `('hook', 'session-lease', 'owned-by-other')` rows). Only **2** live hooks actually bypass `block-ledger.ts`: `.claude/hooks/pretool/pretool-personal-browser.ts` (`writeHookSpecificOutput` with `permissionDecision`) and `.claude/hooks/userprompt/typed-entry.ts` (`console.log(JSON.stringify({decision: 'block', ...}))`).
- **Effect on K4**: With `verification-gate` and `session-lease` already in the ledger and only 2 hooks bypassing it, C drops its push for a dedicated K4 leaf; fold the ~6-line fix into the chart-1 script leaf or defer it to `lean-check-classes` (B).

## 2. F8 — Oldest transcript date

- The oldest top-session JSONL in `~/.claude/projects/-home-ivan-Work-personal-*` is **`2026-09-14`** (`personal#06`, 9.59 MB), not `2026-10-06`. `2026-10-06` (`personal#02`) is the oldest session that fired framework hooks. (Agree with A that B's 30-day deletion was not observed.)

## 3. F12, K3, Q2 — `RELEASE_DROPS` is not `issues/` only; this solves Q2

- **Fact correction to F12**: `.claude/skills/admin-factory-update/scripts/release-build.ts` (line 15) defines `RELEASE_DROPS` as a 3-path list, not only `issues/`: `["issues", ".github/workflows/release-branch.yml", ".claude/skills/admin-factory-update/test/framework-history"]`.
- **Update to C's K3 path & resolution of Q2**: Confirmed `akrogon/src/next.ts` (line 338) checks out leaf worktrees with `sparse-checkout set --no-cone /* !/issues/`, so a code leaf cannot write under `issues/`. C therefore retracts `issues/scoreboard/measure.ts`. Instead, place the read-only scoreboard reader in a code path (e.g., `tools/scoreboard/` or `.claude/workflow/scoreboard/`) and add that path to `RELEASE_DROPS` in `release-build.ts`. Leaves can edit and test it normally, consumer releases strip it automatically with zero `lean-ship-deletions` debt, and the frozen baseline record lives under `issues/chart/lean-scoreboard/` (written by the chart door, not a leaf).

## 4. K1 — Challenge to B's single-step bench and "non-overlapping ranges" rule

- **Single-step bench misses the largest false-stop source**: B's 3 single-step cases never cross a phase boundary or invoke `advance-phase.ts`, `handoff-schema`, `phase-sequence`, `checkpoint-gate`, or `progression-tuple`. Yet in the strict consumer transcript census (F8), top-session orchestrator blocks are led by `handoff-schema-invalid` (23), `session-lease` (5), `phase-sequence` (3), `orchestrator-write` (3), `handoff-invalid` (3), `user-phase-write` (2), and `checkpoint-ambiguous` (2). A single-step bench cannot measure chart 5 (`lean-walk-control`, signposts 6a: "largest false-stop source") or chart 8 (`lean-website-blueprint`). Keep at least one 3–5 phase seeded slice covering phase advance plus one parallel batch fan-out phase.
- **"Ranges do not overlap" at n=5 rejects real wins**: Requiring disjoint min-max ranges across 5 runs per side is a two-sided $p \approx 0.008$ test on unpaired extremes. Given B's own F9 observation of **2x swings** on identical runs, one tail outlier makes min-max ranges overlap even on a real 25–30% token or latency improvement. Evaluate **paired runs** on identical seeds by median + IQR / paired deltas (and `pass^k` for reliability), not disjoint min-max ranges. (C accepts raising $k$ from 3 to 5 on noisy steps if scored by paired median/IQR.)

## 5. K2 — Challenge to B's one-fixed-class-per-code rule (`false stops = form + crash`)

- Forcing every block code into one permanent class (`protection | objective contract | form | crash`) misclassifies the **mixed codes** that make up ~47% of all 324 strict consumer blocks:
  - `spec-bash-write` (123/324 = 38%): mixes pure tool-choice friction (`Bash` writing a normal `.spec` file instead of `Write`) with genuine state-protection catches (`Bash` mutating `.spec/orchestrator/state.md`).
  - `handoff-schema-invalid` (24/324, #1 `Skill` block): mixes missing required input files with strict `verified_inputs` bookkeeping refusals observed in `personal#09`.
  - `session-lease` (5/324 in 3 seconds across `meta-batch-slot-7..10` in `personal#09`): real protection across two separate sessions, false stop when one session's own parallel fan-out slots collide.
- Marking these all-valid hides the biggest real friction; marking them all-false hides genuine protection catches. Keep a `mixed` class beside `crash`, `form`, and `protection`, and calibrate `mixed` codes via the 30–50 block sample + binary rubric on bench runs.

## 6. K3 — Challenge to deferring the fix-loop reader to an akrogon seed (A, B)

- Pasting raw ad-hoc queries into the baseline markdown until an upstream akrogon seed lands invites metric drift across charts 2–5 (the exact bugs in F2, F3, F5: reading `fix_rounds` instead of repair cycles, ignoring `rerun`, or counting `timings.jsonl` legs). Because K3 already builds one small reader script in a `RELEASE_DROPS`-excluded path for client runs, including a ~100-line `fix-loop` subcommand in that same script costs almost nothing, guarantees identical formulas on every chart report starting at chart 2, and can be deleted once the akrogon seed ships (8a: one implementation per job).

## 7. K5 — Challenge to B's `2026-11-25`-only window, missing `non-satellite` split, and ±9pp band

- **Missing `non-satellite` stratification**: Operator message 2 (`issues/chart/framework-lean/INTAKE.md`) explicitly excluded `satellite-network` when evaluating recent issue hotspots. In `issues/log.jsonl` (`2026-11-03..12-03`), satellite leaves averaged `2.12` `fix_rounds` vs `1.02` non-satellite; in `issues/verify-runs.jsonl` (`2026-11-25..12-03`), first-try merge red is `54.5%` all vs `57.2%` non-satellite. Always emit both `all` and `non-satellite`.
- **Single 8-day window catches a local spike and discards valid 30-day data**: `issues/log.jsonl` and `issues/merge-attempts.jsonl` schemas did not change on `2026-11-25`, yet `2026-11-25..12-03` sits on a short-window spike (`1.84` repair cycles vs `1.52` over 30d; `54.5%` first-try verify red vs `48.5%` since `2026-11-23` and `49.6%` since `2026-11-12`). Keep 30 days (`2026-11-03+`) for repair cycles and merge red, and `2026-11-23+` for verify (`2026-11-25T05:33:09Z+` only for `attempt`-linked attribution: 124 attempts, 35 red — which also explains F4's `37-43` range: 43 red from `2026-11-25T00:00Z`, 35 from the first `attempt` stamp at `05:33:09Z`).
- **Two-sample error bar math**: B's "about ±9 points at n=130" is a *one-sample* 95% CI ($\pm 8.5\text{pp}$ at $p=0.50$). Comparing a new window of $n=130$ against a baseline of $n=130$ has a 95% difference CI of $\pm \sqrt{2} \times 8.5 \approx \pm 12\text{pp}$. Require two-sample significance (two-proportion CI / Fisher exact) before claiming a rate drop.
