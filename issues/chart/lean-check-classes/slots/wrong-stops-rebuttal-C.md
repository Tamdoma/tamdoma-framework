# Wrong-stops rebuttal (slot C)

Source reviewed: `issues/chart/lean-check-classes/slots/wrong-stops-merged.md`. Disagreements only.

## Q1 · Checkout guard

- **Proof omits the forked-worker escape case.** Options rightly require forks to hit `worker-write-scope` before any target-outside-project early exit (`index.ts`), but Proof tests only a main-session plain write and a cross-workspace `.spec` write. Without a forked cross-checkout probe, an early exit on `target outside CLAUDE_PROJECT_DIR` could silently let a forked worker write into a sibling repo.
  - *Change:* Add one paired probe to Q1 Proof: `CLAUDE_PROJECT_DIR=A`, `cwd=B`, `agent_id` set with an open dispatch, Write to `B/foo.ts` must still refuse (`worker-write-scope`).
- Showing Q1 to the operator because it narrows the 2026-10-10 sentence: none (accepted).

## Q2 · `fork-scratch`

- **A's conditional ("moves to (a) with the start notice when the probe passes") leaves failure undefined and assumes `SubagentStart` carries `scratchpad_dir`.** `.claude/hooks/posttool/subagentstart-lifecycle.ts` reads only `session_id` and `agent_id`; nothing in the repo proves `SubagentStart` receives `scratchpad_dir` or delivers `additionalContext` to the child. If the probe fails, the operator needs to know whether `(a)` still deletes `validate-fork-scratch.ts` or falls back to `(c)` (keeping 86 false stops).
  - *Change:* State `(a)` unconditionally: delete `validate-fork-scratch.ts` either way (deliverables remain guarded by `worker-write-scope` and `declared-output-window`), and add the `SubagentStart` folder notice if and only if the host probe passes.
- **Proof under `(a)` cites `tests/fork-scratch.test.ts` replays.** Under carry 2026-11-09 4a, deleting `validate-fork-scratch.ts` deletes `tests/fork-scratch.test.ts` with it.
  - *Change:* For `(a)`, record one paired `index.ts` spawn proving a fork Write to `<scratchpad>/out/b01.md` passes while a fork Write to an undeclared `.spec/` deliverable still refuses (`worker-write-scope`).

## Q3 · `spec-path` malformed lane

- **Mischaracterization of advisory fallback as "a new warn-only check" (`(b)`).** `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath`) **already** returns `{ allowed: true, advisory }` for every unmatched `.spec/` path, and `.claude/hooks/index.ts` already forwards `advisory` via `writeHookSpecificOutput` (`additionalContext`). Letting `structuredFamily` (and optionally typo/category-first) fall through does not add a new warn-only check; it removes a blocking branch and uses the existing unmatched-path behavior.
  - *Change:* Clarify in `(a)` that falling through to `decideSpecPath`'s existing `advisory` adds zero new warn-only code (or strip `advisory` too if the operator wants silent allow), rather than framing advisory as a new warn-only check under `(b)`.
- Keeping `logs/` strict until `lean-walk-control` (8 of 38 stops, matching Round 1 X1) and noting B vs C on typo/category-first: none (accepted).

## Q4 · `selection-writer`

- **Disagree with A's move after merge ("moves to (a) plus B's walk-control line: the script protects itself, the hook branch is deleted there").** B's premise that giving `select-mockup.ts` the same operator prompt stamp as `approve-checkpoint.ts` allows deleting the `selection-writer` hook branch is **factually false in the current stamp model**:
  - Evidence 1: `.claude/hooks/userprompt/userprompt-controls.ts` (`stampCheckpointPrompt`) stamps the open gate on **any** non-task-notification operator prompt (confirmed by `.claude/hooks/tests/checkpoint-approval-by-agent.test.ts`: *"an ordinary prompt stamps too — approval wording is the model call, not the record"*).
  - Evidence 2: `.claude/workflow/scripts/approve-checkpoint.ts` checks only `gate.prompt_stamp !== undefined` and cannot tell a forked shell from the main session (`issues/chart/framework-check-review/forks/named-removals.md` Findings, 2026-11-13: subagent shells carry the exact same env var names as the main session). That is why `checkpoint-approval-by-agent.test.ts` still tests *"a forked caller of the script is refused by pretool-bash-lease"*.
  - Consequence: After any ordinary operator reply during review ("check mobile on variant 2 first"), the stamp is live; if `selection-writer` is deleted, a forked subagent dispatched to check variant 2 passes the stamp check and can run `approve-checkpoint.ts` or `select-mockup.ts`!
  - *Change:* Do not tell the operator that an operator prompt stamp lets `lean-walk-control` delete `selection-writer`. Either (1) keep `(c)` as the live recommendation here — reusing the existing `lexWorkerCommand` to allow plain read/git commands kills 16/17 false stops now with zero K1 bypasses — or (2) if recommending `(a)` under the 2026-11-13 lock, state honestly that `lean-walk-control` still needs a true main-session-only capability (not just `prompt_stamp`) to retire the hook branch, and that ~3 false stops/week (including `git commit`) continue meanwhile.

## Research added

- None.
