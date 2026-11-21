# Brief 3: U3 coverage gate reads its own inputs and names the prep handoff

## 1. Goal
Plan D5, D6, D8 (coverage docs). mockups-content-verify takes the mockups-prep handoff; coverage-core reads `assignments_path` and `state_path` from the gate (test-verify) handoff, never from the producer handoff; direct mode uses readActiveSet's default derivation; the halt naming the mockups-prep handoff is on the gate branch only.

## 2. Acceptance criteria
1. Gate handoff `inputs.assignments_path` declares the active set coverage checks.
2. A producer-handoff `inputs.assignments_path` is ignored (coverage halts `MISSING_INPUT` "no declared active set" when nothing else declares a plan).
3. Gate `inputs.state_path` supplies the selection (the `active-set/*` fixtures via `writeHandoffs`).
4. Gate whose `phase_handoff_path` names a handoff failing the producer shape (a finalize handoff: no `content_path`) halts `MISSING_INPUT` with a message naming `mockups-prep`.
5. A finalize handoff passed directly (no gate) halts `MISSING_INPUT` with today's message, which must NOT contain `mockups-prep`.
Planned test (committed, do not edit): `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`. Today 4 fail / 32 pass. Target: all pass.

## 3. Read first
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` (whole), `lib/types.ts:83-112`, `INDEX.md:10-20`.
- `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md:1-45`.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces
Owns: `coverage-core.ts`, `lib/types.ts`, `INDEX.md` under `.claude/skills/_shared/libraries/mockup-paragraph-coverage/`, and `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`. No prerequisite. No shared test resource. Worktree created at commit f6c9b3b77427191f85ac43cc4a7e694ed508765d.
- types.ts: `TestVerifyHandoff.inputs` gains `assignments_path?: string; state_path?: string`. `DesignMockupHandoff.inputs` drops both.
- coverage-core.ts: `isTestVerifyHandoff` also requires `hasOptionalStringField` for both new fields. `isDesignMockupHandoff` drops its two checks. `readActiveSet` gets `assignmentsPath`/`statePath` from the gate handoff on the gate branch, `undefined` on the direct branch; build them in one expression (ternary), no optional chaining. On the gate branch, a followed handoff failing the shape halts `CoverageHalt('MISSING_INPUT', \`${path} is not the mockups-prep handoff: phase_handoff_path must name the mockups-prep design-create-mockup handoff (inputs.content_path, inputs.output_path, outputs.deliverable_dir)\`)`; the direct branch keeps today's message. Simplest shape: give `readDesignMockupHandoff` the message to use, or check shape at the gate call site; your choice, minimal diff.
- mockup-content-coverage.md: `phase_handoff_path` description names the `mockups-prep` handoff (design-create-mockup prep). Read-list line "the design-create-mockup producer handoff named by the test-verify handoff" names the mockups-prep handoff. `assignments_path` / `state_path` descriptions say they are read from this gate handoff.
- INDEX.md: test-verify handoff follows `phase_handoff_path` to the mockups-prep handoff; the test-verify handoff may carry `inputs.assignments_path` and `inputs.state_path` (override default resolution); the producer handoff no longer does. State current behaviour only, no history wording.

## 5. Do-not, reasons and exceptions
- Do not touch `active-set.ts` (U1 owns it) or `run-variant-count-proofs.ts` (plan D7: unchanged).
- Do not follow a finalize handoff's `master_handoff_path` (rejected option 2b).
Standing exclusions:
- Never run any `git stash` subcommand: every worktree of this repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, make a WIP commit; before returning, `git reset --soft f6c9b3b77427191f85ac43cc4a7e694ed508765d` and make the unit's one returned commit.
- Write and edit no test file. A planned test that stays red once your code is correct, or looks wrong, is a mismatch you return to A with evidence (failing output, the code, the smallest brief correction).
- Do not change scope, an interface, or files outside "Owns". Return a mismatch instead. Exception: a revised brief from A.
- Stop no process by command-line pattern (pkill -f, killall). Use `akrogon stop-run <run-id>`.
- No new dependency, no comments on unchanged code, no fallback or broad try/catch.
Reasons and exceptions restated: the stash is shared across worktrees (no exception); tests are locked after planning (exception: none for workers); scope is the plan's (exception: a revised brief from A).

## 6. Ordered steps
1. types.ts, then coverage-core.ts (criteria 1-5). Run the targeted test.
2. Docs: INDEX.md and mockup-content-coverage.md.
3. Run the second command (an existing selection test that uses direct-mode coverage; must stay green). Commit.
Advisory size: 4 files, under 16 turns.

## 7. Commands
First: `bun install --frozen-lockfile --backend=copyfile` in the worktree.
- `akrogon run-check --name u3-coverage -- bun test --isolate ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`
- `akrogon run-check --name u3-selection -- bun test --isolate ./.claude/hooks/tests/selection-fields.test.ts` (expect only the last case "writer: a flat-placed artifact..." red; it belongs to U2. Every other case green.)

## 8. Done-when, evidence and report
First command exits 0; second shows only the U2 case red. Keep command output only through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Commit one commit (no Co-Authored-By line, no Test-Change trailer needed since you touch no test). Return the commit ID and this report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
