# Leaf review: lean-scoreboard (slot C)

Disagreements only, grouped by leaf, each with inspected evidence and smallest fix.

---

## `block-ledger-codes`

1. **Unfulfillable Done-criterion 4 inside owned surfaces (`framework:verify:cheap` runs none of these hooks' tests)**
   - *Evidence*: `package.json` `framework:verify:cheap` does **not** run `hooks:selftest` or any boundary test for `index.ts`, `validate-spec-path.ts`, `pretool-personal-browser.ts`, `typed-entry.ts`, or `block-ledger.ts` (the only `.claude/hooks/tests/` files in `cheap` are `backlink-audit-spine.test.ts`, `verify-aliases.test.ts`, `validate-handoff-schema.test.ts`, and `blueprint-resolution.test.ts`). All four hooks' boundary tests live in `hooks:selftest` (`framework:verify:core`), and `package.json` is not in `design.md` Owned surfaces.
   - *Smallest fix*: Change `bun run framework:verify:cheap` in Criterion 4 to `bun run hooks:selftest`.

2. **Wrong code fact in Done-criterion 2 (`validate-spec-path.ts` branches) + unowned cross-leaf code-name promise with `stop-census`**
   - *Evidence*: `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath` L561–611; `protectedCoreViolation` L504–534) has **three** `allowed: false` returns: (i) L569 `Path traversal segment ".."`; (ii) L586 `Unregistered category "<cat>" in log path`; (iii) L609 `protectedCoreViolation()`, which returns 5 strings: `Malformed workspace runtime namespace path` (L500), `Malformed framework-owned <family> path` (L516), `Malformed structured <family> path` (L522), `Known structured-path typo` (L526), `Category-first workspace runtime layout` (L530). There is no distinct 4th "protected core" branch separate from `protectedCoreViolation`. Also, `block-ledger-codes` and `stop-census` both have `blocked-by: []` (parallel) and neither names the exact `spec-path-<family>` strings, so leaf 1 and leaf 2 can pick different slugs and drop rows to `unlabelled`.
   - *Smallest fix*: Pin the exact 4 code strings in both `block-ledger-codes` and `stop-census` mapped to the real branches: `spec-path-traversal` (L569, protection), `spec-path-framework-owned` (L500/L516, protection), `spec-path-unregistered-category` (L586, form), and `spec-path-malformed` (L522/L526/L530, form).

3. **Wrong code fact in `design.md` (`contracts-verify.ts` is a writer, not a reader)**
   - *Evidence*: `.claude/workflow/scripts/contracts-verify.ts` (L22, L1054) only calls `appendLedgerLine`; it never reads `tamdoma-blocks.jsonl`. Only `.claude/workflow/scripts/run-satellite-live-replay.ts` (L2475) reads the ledger.
   - *Smallest fix*: Remove `contracts-verify.ts` from the ledger-reader `Open for the plan`.

4. **Missing `Open for the plan` on exit-0 JSON hook protocol + Write/Edit mismatch (Criteria 1, 3, `What`, `design.md`)**
   - *Evidence*: `.claude/hooks/pretool/pretool-personal-browser.ts` (L39–42) and `.claude/hooks/userprompt/typed-entry.ts` (L33–36) exit **`0`** after printing JSON (`writeHookSpecificOutput` / `console.log(JSON.stringify({ decision: 'block', reason }))`), emitting `[tamdoma][BLOCK][<code>]` only on stderr (not in the JSON `reason`/`permissionDecisionReason`). Calling `exitBlock()` exits **`2`** and changes their protocol; adding `[tamdoma][BLOCK][<code>]` to JSON `reason` changes an existing precondition for tests. Also Criterion 1 names `"A Write"` while `index.ts` handles both `Write` and `Edit` (`What` says `Write/Edit`).
   - *Smallest fix*: State in `design.md` that those two hooks call `appendLedgerLine` directly (never `exitBlock`), add an `Open for the plan` on whether their JSON `reason`/`permissionDecisionReason` stays unchanged (prefix on stderr/ledger only) or gains the prefix, and change Criterion 1 `"A Write"` to `"A Write or Edit"`.

---

## `stop-census`

5. **Unfulfillable dedupe rule on real consumer ledgers (Criterion 2)**
   - *Evidence*: Local consumer ledgers under `/home/ivan/Work/personal/` have **10 real rows with `attempt: null`** (1/119 in consumer 1: `pretool-write-error`; **9/19** in consumer 2: 3 `spec-path`, 3 `log-route`, 2 `undeclared-agent`, 1 `contracts-verify`). In live code, `.claude/hooks/pretool/pretool-agent.ts:19` hardcodes `attempt: null`, `index.ts:258,281,366` writes `attempt: null`, and `UserPromptExpansion` (`typed-entry.ts`) has no `tool_use_id`. Deduping *only* by `tool_use_id == ledger.attempt` double-counts every `attempt: null` stop. Consumer ledgers also contain `source: "contracts-verify"` rows (not hook refusals).
   - *Smallest fix*: Filter ledger rows to `source === "hook"`, dedupe by `tool_use_id == ledger.attempt` when `attempt` is non-null, and add an `Open for the plan` for a deterministic fallback dedupe (`session + code + ±2s timestamp`) when `attempt` is `null`.

6. **Transcript envelope rule excludes non-tool hook refusals (Criterion 2)**
   - *Evidence*: `"a transcript stop counts only from a hook-refusal envelope in a tool_result"` excludes `UserPromptExpansion` (`typed-entry.ts`, which has no tool call) and `Stop`/`SubagentStop` refusals.
   - *Smallest fix*: Count hook-refusal envelopes from `tool_result` and non-tool hook events (`UserPromptExpansion`/`Stop`/`SubagentStop`), while keeping the exclusion of Bash stdout and echoes.

7. **Binding decision partially omitted in Criterion 5 (`forks/false-stop.md` `## Taken`)**
   - *Evidence*: `forks/false-stop.md` `## Taken` requires up to 30 sampled stops for `fork-scratch`, `handoff-schema-invalid`, `orchestrator-write`, and mixed `log-route` sub-codes, **plus reading whole every other mixed code under 10 real rows** (including `undeclared-agent`, `handoff-invalid`, `owned-by-other`, `phase-sequence`, `checkpoint-ambiguous`). Criterion 5's wording *"for `fork-scratch`, `handoff-schema-invalid`, `orchestrator-write` and the mixed `log-route` sub-codes, up to 30 sampled real stops each (all of them under 10)"* reads as covering only those 4 codes.
   - *Smallest fix*: Append *", plus all real stops for every other mixed code with under 10 real rows"* to Criterion 5.

8. **Criterion 6 names an existing test**
   - *Evidence*: Criterion 6 contains `(the existing release-build test reads RELEASE_DROPS)`, violating the criterion rule against naming tests.
   - *Smallest fix*: Remove the parenthetical; leave `"A release build drops scoreboard/."`

9. **Missing `Open for the plan` on resolving consumer git repos from transcript folders (Criterion 3)**
   - *Evidence*: `~/.claude/projects/-home-ivan-Work-personal-*` encodes both `/` and spaces as `-` (several local consumer paths are nested and contain spaces), so folder names cannot be inverted reliably to repo paths.
   - *Smallest fix*: Add `Open for the plan` in `design.md`: resolve each consumer's git root from the transcript `cwd` field (`git -C <cwd> rev-parse --show-toplevel`), falling back to the oldest/unmarked group when `cwd` no longer exists.

---

## `step-bench`

10. **Unfulfillable Criterion 1 (`bench wrapper's marker is in the run-check log`) under `launchSkillSession`**
    - *Evidence*: `.claude/workflow/scripts/lib/session-trace.ts` spawns `claude -p --output-format json` (L171), captures both `stdout` and `stderr` into JS strings (L193), parses `stdout` as JSON (`parseSessionId`, L195), and **never echoes `stderr` on exit 0** (L194 uses `stderr` only on error). If the bench `claude` wrapper prints its marker to `stdout`, `parseSessionId(stdout)` crashes every trial; if it prints to `stderr`, `session-trace.ts` swallows it so it never reaches the `run-check` log.
    - *Smallest fix*: Have the bench wrapper append its marker to a bench-env stamp file (read and printed to stdout by the bench runner after `launchSkillSession` returns, so it lands in the `run-check` log without touching `claude`'s JSON stdout), and state that in `design.md` `Pin`.

11. **Unfulfillable Criteria 2 & 5 inside `step-bench` Owned surfaces (`capture-*.ts` overwrite fixtures, lack `maxBudgetUsd`, and fail on dirty worktrees)**
    - *Evidence*:
      - `.claude/hooks/tests/fixtures/ia-spine/scripts/capture-seo-planning.ts` (L219, L229, L251–265) accepts only `--case`, `--evidence-root`, and `--help`; `--evidence-root` moves only the temp consumer dir, while `dest = path.join(FIXTURE, 'seo-planning', name)` is **unconditionally deleted and overwritten inside `.claude/hooks/tests/fixtures/`**. Same in `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (L1194–1214; and `--prep-only` errors for non-`ecommerce` cases at L1206). Neither script is in `step-bench` Owned surfaces.
      - Neither `capture-seo-planning.ts` nor `capture-website.ts` accepts or passes `maxBudgetUsd` (`0` hits for `maxBudget`/`max-budget` in both scripts), so running them unchanged cannot fulfil Criterion 2's per-session spending limit.
      - `.claude/workflow/scripts/lib/satellite-replay-consumer.ts:188` checks `git status --porcelain` and archives `HEAD` (refusing a dirty worktree). Passing `--holder <results dir>` inside `scoreboard/` causes `akrogon/src/run-check.ts` (L422, L511) to write `.lock` and `check-<name>-<ts>-<pid>.log` into `scoreboard/`, and appending a tally row to the committed results file after Trial 1 dirties the worktree — breaking Trial 2's clean-worktree precondition!
    - *Smallest fix*:
      - Either have `scoreboard/`'s bench driver call `createReplayConsumer` + `launchSkillSession({ ..., maxBudgetUsd })` directly using the fixture inputs read-only (instead of spawning the fixture-overwriting `capture-*.ts` CLIs), OR add `capture-seo-planning.ts` and `capture-website.ts` to Owned surfaces with `--no-record` and `--max-budget-usd` flags.
      - Put `akrogon run-check --holder` in an external scratch/cache directory outside the repo worktree, and add an `Open for the plan` on keeping the worktree clean across trials (e.g., buffering trial tally rows externally during a `k`-trial run and appending to `scoreboard/` after the loop, or passing a clean-HEAD archive option that ignores `scoreboard/`).

12. **Unfulfillable Criterion 4 wording on job (c)'s committed prep input**
    - *Evidence*: Criterion 4 says *"holding deliverable files only (manifest, batch assignments of 1 page each, brief; no hook state)"*. `.claude/skills/write-content/SKILL.md` (L239, L268) requires `unit-specs/*.yaml` and business inputs for `write-batch` workers, and `.claude/workflow/orchestrator/parallel.md` + `pretool-skill.ts` require `.spec/workspaces/website/orchestrator/state.md` and the 3 batch handoff JSONs for `handoff-schema` and `phase-sequence` to admit `meta-batch-slot-<n>`.
    - *Smallest fix*: Reword Criterion 4 to *"holding pre-dispatch inputs only (manifest, batch assignments of 1 page each, unit-specs, business inputs, brief, `state.md` and the 3 batch handoffs; no `.hook-state.json` or `agent-ledger`)"*.

13. **Contradiction in `step-bench/readiness.yaml` (`bounds: none`)**
    - *Evidence*: `step-bench/readiness.yaml` sets `bounds: none`, contradicting `brief.md` Criterion 2 (per-session spending limit) and `design.md` (`maxBudgetUsd` + 100-run session cap).
    - *Smallest fix*: Populate `bounds` with the per-session `maxBudgetUsd` cap and the 100-run session cap.
