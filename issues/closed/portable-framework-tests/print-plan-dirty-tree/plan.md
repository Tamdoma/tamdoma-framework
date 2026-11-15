# Plan: print-plan-dirty-tree

Synthesis from `brief.md` + `design.md`, verified against the live checkout
(worktree `/home/ivan/.akrogon/worktrees/framework/print-plan-dirty-tree`,
leaf branch `print-plan-dirty-tree`, base `AKROGON_BASE`).

## Read-first

- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `ReplayConsumerOptions` (:44), `DirtyWorktreeError` (:62), the `git status --porcelain` gate (:184-185), the four-file builder.
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — header comment :1-45; the four `createReplayConsumer` calls (:1575 `runReplay`, :2189 `runTrial` `{ revision }`, :2333 `recordTrialSnapshot`, :2434 print-plan branch); `DirtyWorktreeError` -> exit 2 in `main` (:2445) and `import.meta.main` (:2458); `freshEvidenceDir` creates the evidence dir before consumer build (:2021).
- `.claude/hooks/tests/satellite-live-replay-cases.test.ts` — "print-plan builds the recorded research inputs before planning" (:118), unchanged; `cwd: repoRoot` means the check applies to whatever checkout hosts the test.
- `.claude/hooks/tests/satellite-replay-consumer.test.ts` — existing refusal case (:106), `makeSourceRepo`/`makeBunShim` helpers; holds the new `allowDirtySource` case (committed on the leaf branch).
- `docs/reference-index.md` — grounding index; no doc names the dirty-tree refusal (grep `dirty` in `docs/` empty; header comment is the only spec of the modes).
- `learnings/LESSONS.md` — relevant mechanism: 2026-09-13 leaf artifacts belong to the authoritative checkout's `issues/` tree (this file lives there); 2026-10-24 `Test-Change:` trailers one line per touched test file.

## Decisions

- D1 `ReplayConsumerOptions` gains `allowDirtySource?: boolean` (the design's example name, absent by default). `createReplayConsumer` keeps running `git status --porcelain` first and throws `DirtyWorktreeError` unless `options.allowDirtySource === true`. Nothing else in the builder changes (archive revision, `TRAP_SOURCE` copy, `rewriteInjectors`, `bun install`).
- D2 Only the `main` print-plan branch passes the option: `createReplayConsumer(scratchDir)` becomes `createReplayConsumer(scratchDir, { allowDirtySource: true })`. `runReplay` (:1575), `runTrial` (:2189), `recordTrialSnapshot` (:2333) and every other caller (~33 files importing/calling the module, plus `context-acceptance-consumer.ts`'s separate error) are untouched.
- D3 The driver header comment states which modes refuse: replay (default) and `trial` (`--kind`, `--record-snapshot`) exit 2 on a dirty worktree because recorded evidence must carry a revision label matching the code; `--print-plan` records no evidence and does not refuse.
- D4 No credential, grant or env need: `env_names` is empty, `akrogon status` reports no `Missing:` lines, print-plan launches no session.
- D5 Conflict note: none — brief and design agree; the design's "recorded questions" (`acceptConsumerTrust`, print-plan `bun install`) stay recorded questions, not scope.

## Checklist (waves)

- Wave 1, unit 1 (serial-solo; one unit total): A implements the plan itself.
  - Owns:
    - `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (D1)
    - `.claude/workflow/scripts/run-satellite-live-replay.ts` (D2 one call site, D3 header comment)
    - `.claude/hooks/tests/satellite-replay-consumer.test.ts` (new case — already committed: `91ace6eaa6`, `Test-Change:` trailer)
  - Shared test resource: none (scratch repos under `os.tmpdir()`; the dirty clone proof uses a throwaway `--shared` clone).
  - Land first: nothing.
  - Docs: `.claude/workflow/scripts/run-satellite-live-replay.ts` header comment (D3) is the only doc surface; `docs/reference-index.md` grep shows no doc names the refusal. No SKILL.md, AREA.md or operator doc affected.

## Per-condition reachability check

- C1 "only the dirty-tree refusal is bypassed; other input errors stay errors": the option gates exactly the `status !== ''` throw (:185). `--print-plan --fixture-root` is refused in `parseReplayArgs` before any consumer (:100 test proves); `--fixture-root` missing-file check in `main` precedes the consumer. Case: ad-hoc driver run `bun .claude/workflow/scripts/run-satellite-live-replay.ts --print-plan --fixture-root /tmp/x` on the dirty clone exits 1 naming the conflict. Traced: `allowDirtySource` is read only at the status gate; it cannot reach `parseReplayArgs` or `main`'s fixture preflight.
- C2 "refusal before building any consumer; direct call without the option still throws": violation shapes are (a) the default becomes opt-in, (b) replay/trial call sites gain the option. (a) is caught by the existing refusal test (:106, `createReplayConsumer(evidence, { root: src })` with no option — removing the default throws no error and the test fails). (b) is pinned by grep proof below — one call site changes; `git diff` shows it. Driver runs in replay and `trial --record-snapshot` on the dirty clone exit 2 with `dirty-worktree` while `$SCRATCH/evidence/consumer` is absent (`freshEvidenceDir` makes the dir but `consumer/` exists only after a successful build). These runs are criterion-2 proof commands, not committed tests — their red is observed at plan time only as the already-verified current behavior: replay mode refuses today (the same mechanism print-plan hit, exit 2 in the readiness proof), and the temp-edit red the skill asks for would need the option to exist first; the permanent guards are the committed default-refusal case plus the call-site grep.

## Done-criteria -> proof

- C1 `run-satellite-live-replay.ts --print-plan` exits 0 and prints the phase plan on the named dirty tree.
  - Observation: the driver process's exit code and stdout; before = exit 2 `dirty-worktree` (readiness proof), after = exit 0 with `phases (15 routed)`; catches the refusal reaching print-plan.
  - Test: existing `print-plan builds the recorded research inputs before planning` in `.claude/hooks/tests/satellite-live-replay-cases.test.ts`, run unchanged inside a scratch `--shared` clone of the leaf head, dirtied as the criterion states (untracked `<clone>/sentinel-print-plan.txt`; appended line in `<clone>/README.md`; appended line in `<clone>/.claude/README.md`; `bun install --frozen-lockfile --backend=copyfile` in the clone — the test imports the driver which imports `js-yaml`).
  - Command: `bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts -t "print-plan builds the recorded research inputs before planning"` (cwd = the dirty clone).
  - Plus the C1-condition ad-hoc run above (`--fixture-root` conflict still exits 1).
  - Size: minutes (test timeout 300 s, dominated by consumer `bun install`). Rerun trigger: any edit to `createReplayConsumer`, the driver, or the print-plan input set. No model or outside stage: print-plan launches no session, writes no recorded evidence — `evidenceDir` appears only as one printed line.
- C2 Replay mode and `trial --record-snapshot` still exit `dirty-worktree` before any consumer; direct call without the option still throws `DirtyWorktreeError`.
  - Observation: exit code 2 and `dirty-worktree` on stderr for both driver modes on the same dirty clone, with `consumer/` absent under the evidence dir (the `DirtyWorktreeError -> exit 2` mapping is the product's own behavior, locked: `main` catch + `import.meta.main` catch); the unit case asserts the thrown error's name and status lines.
  - Commands (cwd = the dirty clone): `bun .claude/workflow/scripts/run-satellite-live-replay.ts --evidence-dir $SCRATCH/evidence-replay` -> exit 2, stderr contains `dirty-worktree`, `ls $SCRATCH/evidence-replay/consumer` absent; `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --record-snapshot --evidence-dir $SCRATCH/evidence-snap` -> same.
  - Test: existing `dirty worktree throws stable dirty-worktree error naming status lines` (:106, unchanged) proves the no-option direct call: `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts -t "dirty worktree throws"`.
  - Call-site pin: `grep -n 'createReplayConsumer' .claude/workflow/scripts/run-satellite-live-replay.ts` shows exactly one call carrying `allowDirtySource` (the print-plan branch).
  - Size: seconds (unit) / seconds (driver runs — refusal precedes build). Rerun trigger: any edit to the status gate or the driver call sites.
- C3 The header comment says which modes refuse and that print-plan does not.
  - Observation: the driver's own comment block (the only spec surface for the modes; no doc names the refusal); before = "Exits 2 when the framework worktree is dirty" without mode distinction, after = replay + trial refuse, `--print-plan` does not.
  - Command: `sed -n '20,30p' .claude/workflow/scripts/run-satellite-live-replay.ts` (or grep the header for `print-plan` + `dirty`). Human doc surface: this comment is the doc.
  - Size: seconds. Rerun trigger: driver header edit or a new mode flag.

## Planned test status

- New case `allowDirtySource builds a consumer from a dirty source at committed bytes` (`.claude/hooks/tests/satellite-replay-consumer.test.ts`) — committed `91ace6eaa6` before product code.
- Intended red observed (run-check `allowdirty-red`): `(fail) allowDirtySource builds a consumer from a dirty source at committed bytes` — `dirty-worktree: refusing to build a replay consumer from an uncommitted tree: M package.json ?? dirty.txt` thrown at `satellite-replay-consumer.ts:185` because the option does not exist yet. Log: `implementation/check-allowdirty-red-1794607291781-2120314.log` (`check allowdirty-red: 1`).
- Existing tests proving criteria (`satellite-live-replay-cases.test.ts` print-plan case; the :106 refusal case) are run unchanged; the print-plan case runs inside the dirty clone, not the worktree.
