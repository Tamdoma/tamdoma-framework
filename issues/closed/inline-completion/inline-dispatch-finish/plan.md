# Plan: inline-dispatch-finish

Base: `aeb0b7f825`. Branch `inline-dispatch-finish`, worktree `/home/ivan/.akrogon/worktrees/framework/inline-dispatch-finish`. All edits are to `.ts` sources only; Bun runs them directly.

## Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/inline-completion/inline-dispatch-finish/brief.md` — contract and done-criteria.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/inline-completion/inline-dispatch-finish/design.md` — Taken f + K1–K9, L1–L6.
- `.claude/hooks/posttool/posttool-skill.ts` — the `!isAsyncSkill` completion path.
- `.claude/hooks/scripts/recheck-completion.ts` — `replayKind`, `eligibility`, `main` route order.
- `.claude/hooks/infrastructure/skill-registry.ts` (`isInlineSkill`, line 464).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`claimDispatch` :843, `replayCommand` :1940, `pruneSkillDispatches` slot exemption, `stampDispatchForked`).
- `.claude/hooks/posttool/skill-completion.ts` (`completeDispatchResult` claim gate :198–203).
- `.claude/hooks/infrastructure/verification-gates.ts` (`executeVerificationGates` runs before the lock).
- `.claude/workflow/scripts/advance-phase.ts` `decide` (`recordReplayHint` :323; checkpoint refusal; zero-completed refusal).
- `.claude/hooks/tests/{posttool-skill,lost-receipt-replay,phase-advance-decisions}.test.ts` — harness conventions.
- `.claude/hooks/workflow` AREA rules already grounded; `learnings/LESSONS.md` read.

## Decisions

- D1 (posttool): the inline short-circuit lives in `posttool-skill.ts` immediately after `stampDispatchForked`, before the pinned-deferral block — deferral exists only to hold a completion this path no longer runs. `captureSkillResponse` already ran; slot release already ran; `takeCompletionNotices` still drains and prints only when notices exist.
- D2 (recheck kind): selection predicate is `isInlineSkill(dispatch.skill) || dispatch.forked === false`. The second disjunct keeps pre-leaf attempts working: any receipt-less completion posttool stamped `forked: false` replays through the completer, including a spurious `deferred_progressions` entry an inline completion wrote. Placed after `eligibility`, before the unclaimed fork branch and the killed branch (K2, K5).
- D3 (claim): inside `withLeaseLock`, `claimDispatch(window_key)` when `claimed_at` is absent, mirror `dispatch.claimed_at` onto the snapshot, then `completeDispatchResult({ skillName, argsPath: dispatch.window_key, handoff, opened_at, recheck: true }, held)` once (K1).
- D4 (SKILL.md): emdash drops `run-verification-gates.ts --handoff $ARGUMENTS`; both Returns end with `bun .claude/hooks/scripts/recheck-completion.ts --step <phase|skill>` (K3). Phase in blueprint mode, skill in direct mode — same selector `replayCommand` builds.
- D5 (advance-phase): append `recordReplayHint` per open record to the zero-completed refusal and the checkpoint refusal (K5, L1). Message-only; nothing new blocks.
- D6 (fixture): test-skill SKILL.md fixtures written by tests must declare `context: fork` (+ `model`/`effort` when pinned). Without `context`, the registry classifies them inline and D1 suppresses the completion the fixture exists to prove. Production already declares `context: fork` on all 92 fork skills.

## Units and waves

One serial unit (serial-solo): the five product surfaces interlock — tests seed records the recheck branch must recognize, and posttool/return/advance changes are one behavior split across files. No parallel workers.

Owned paths:
- `.claude/hooks/posttool/posttool-skill.ts`
- `.claude/hooks/scripts/recheck-completion.ts`
- `.claude/workflow/scripts/advance-phase.ts`
- `.claude/skills/dev-build-emdash/SKILL.md`, `dev-build-redirects/SKILL.md`
- `.claude/hooks/tests/{posttool-skill,lost-receipt-replay,phase-advance-decisions,hook-state,declared-output-window,gate-runs-outside-hooks,promotion-recheck}.test.ts` (the last four are fixture corrections only)

Docs: no agent or human doc affected; the two SKILL.md Return lines are the product.

## Done-criteria proofs

Each criterion proves at the real boundary by spawning the actual hook/script through the existing test helpers. New cases land inside existing test files.

1. **posttool prints nothing, runs no completion, keeps record+window** — new tests in `posttool-skill.test.ts`: real inline handoff SKILL.md copies (`writeRealInlineSkills`), seeded record+window, a posttool Skill call → stdout `''`, record unclaimed/uncompleted with `forked: false`, window open, notices still delivered; recordless positional skills leave nothing. Red at base observed this session: "no PostToolUse output for dev-build-emdash" printed the NO_LOG block notice; "inline record still not completed" showed `completed_at` set. Command: `bun test .claude/hooks/tests/posttool-skill.test.ts` (seconds; rerun on posttool-skill.ts changes).
2. **recheck finishes inline dispatches once** — six tests in `lost-receipt-replay.test.ts`: direct completes via the SKILL.md's own Return command; missing log → blocked killed → landed log → passed (K2/L6); gates run before claim and unrun gates block; plain blueprint phase completes and advances, rerun → "unknown step"; checkpoint arms gate, record survives, rerun → "completion already passed" (L3). `skillReturnRecheckCommand` reads the command out of each SKILL.md `## Return`, proving the line works, never its wording. Red at base: "Return names the recheck command" (0>0) and "no caller transcript on record". Command: `bun test .claude/hooks/tests/lost-receipt-replay.test.ts` (seconds).
3. **advance-phase names the recheck for open records** — two tests in `phase-advance-decisions.test.ts`: plain phase with only open record refuses with "this phase advances from its completion" + `--step a1`; checkpoint phase refuses with the checkpoint line + `--step a3`. Red at base observed: expected `recheck-completion.ts`/`--step` absent from both refusals. Command: `bun test .claude/hooks/tests/phase-advance-decisions.test.ts` (seconds).
4. **past-hour parity** — one test in `lost-receipt-replay.test.ts`: aged direct record prunes, window dropped, `validateLogRoute` refuses `log-facts-context-missing`, recheck refuses unknown step; aged blueprint record survives and completes (L2/K7). Command: same file (seconds).
5. **fork paths unchanged** — covered by existing kept tests: pinned handoff deferral tests in `posttool-skill.test.ts` (fixture declares `context: fork`), "inline positional dispatch defers on the frontmatter pin and reconciles to verified", killed-run window/notice tests, plus `gate-runs-outside-hooks.test.ts` t8a exercising a claimed blocked fork-context recheck end-to-end. No new test.

Deliberate-breaks shown during this pass: the six inline tests were written and run red before the production edits (NO_LOG notice, closed window, fork-route refusal); the two advance-phase tests ran red on unchanged code; the TTL direct leg was red until the fixture wrote what real admissions write.

## Verification

- `bun test .claude/hooks/tests/{posttool-skill,lost-receipt-replay,phase-advance-decisions}.test.ts` — criterion proofs.
- `bun test .claude/hooks/tests/{hook-state,declared-output-window,gate-runs-outside-hooks,promotion-recheck}.test.ts` — fixture-corrected neighbors.
- `bun run hooks:typecheck`.
- `bun run hooks:verify` — full suite at end; the `print-plan builds the recorded research inputs` failure under a dirty tree is environmental (dirty-worktree guard; passes on a clean tree, verified by stash/rerun this pass). No other suite failure has a cause in this diff.

## Blockers

None. No env, no grant, no paid or model call (N1 pending, none needed).

## Implementation notes

- 2026-11-12 — B repair: restrict the evidence-free recheck route to registry-inline skills and reproduce refusal of a still-pending pinned host-inline run, as the brief's unchanged forked/pinned contract and criterion 5 require. This corrects D2's broader predicate.
