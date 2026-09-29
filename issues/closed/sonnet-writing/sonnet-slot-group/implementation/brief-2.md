# Brief U2: runtime group routing and session cap (sonnet-slot-group)

## 1. Goal

Route batch handoffs by worker group and cap live slot claims per session: group-capacity `parallel_max` emission, group-capacity handoff validation, and the 5-claim session cap inside the claim mutation. Plan decisions D3, D4, D8, D10, D11. Lands on top of U1's pool shape and pins.

## 2. Numbered acceptance criteria

1. `batch-lane.ts` `create` and `repair` emit `work.parallel_max: 5` for Opus-group and Sonnet-group workers alike; unknown worker or pin matching no group fails with an explicit error naming the worker or pin.
2. `validateBatchOutputs` errors when a supplied `parallel_max` exceeds the handoff worker's own group capacity (naming group and capacity), errors explicitly on unknown worker and no-group pin, passes absent `parallel_max`, and keeps disable-the-bound on unreadable pool file.
3. `claimSlotDispatch` refuses a 6th live claim in one session inside the same state mutation and leaves no record; occupied slot still refused; release restores capacity.
4. Tests through the real claim/admission path under one session ID: mixed-group claims to 5 admitted, 6th refused with no record, release after completion and after failure restores capacity, occupied refused, wrong-group dispatch blocked at the guard with no claim record; create and repair handoffs pick the worker's group for both groups.
5. The 5 pool fixtures below use the D1 shape and their suites pass.
6. `checksums.json` updated surgically for touched hook files only, as the last hook-tree write.

## 3. Read-first list

- `.claude/skills/_shared/scripts/batch-lane.ts` (`poolSize`, `emitHandoffs`, `create`, `repair`), `.claude/skills/_shared/constants/batch-slot-pool.json` (U1's D1 shape)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBatchOutputs` ~1272, skill lookup helper)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`claimSlotDispatch`/`releaseSlotDispatch` ~150-220)
- `.claude/hooks/pretool/pretool-skill.ts` guard-before-claim order (~215-320)
- `.claude/hooks/tests/slot-dispatch.test.ts` (helpers, transcript writer), `batch-scripts.test.ts` (`parallel_max` assertions), `validate-handoff-schema.test.ts` (`parallel_max` block ~3784)
- ` /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `poolSize` inline parse and the existing claim-mutation prune/occupied structure.

## 4. Change list and needed interfaces

Files: `batch-lane.ts`, `validate-handoff-schema.ts`, `hook-state-tracking.ts`, `checksums.json` (surgical), `slot-dispatch.test.ts`, `validate-handoff-schema.test.ts`, `batch-scripts.test.ts`, and 5 pool fixtures: `.claude/hooks/tests/step-commit.test.ts`, `.claude/skills/write-satellite-content/test/content-batch-negative.test.ts`, `finalize-network.test.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts`.

Interfaces (exact strings):

- batch-lane failures: `unknown-batch-worker:<skill>` and `worker-pin-matches-no-group:<model>/<effort>`. Worker pin comes from its live `SKILL.md` frontmatter.
- handoff errors: `unknown-batch-worker:<skill>`, `worker-pin-matches-no-group:<model>/<effort>`, `work.parallel_max <n> exceeds group <name> capacity <c>`.
- claim refusal error mentions the session claim cap being reached; `claimSlotDispatch` signature unchanged; cap value from pool `session_max_claims`, falling back to 5 when unreadable.

Prerequisite: U1 landed (D1 pool shape, worker pins, slots 6-10 exist at the lane HEAD this worktree was cut from). Owned paths: the files above. No shared test resource beyond the spec-sandboxed hook state each test already isolates.

## 5. Do-not, reasons and exceptions

- Do not touch `contracts-verify.ts`, oracle entries, skill pins, docs, or live scripts: U1/U3 own them. Exception: none.
- Do not change `effort-guard.ts` decision logic or `effort-evidence.ts`: D11 locks them; wrong-group blocking must already work through pin equality. Exception: a mismatch to B with failing evidence if it does not.
- Do not full-regenerate `checksums.json`: regen on a drifted base commits upstream drift; use the exported `generateChecksum` for touched files only, after the last hook-tree write. Exception: none.
- Do not change the `claimSlotDispatch` signature or move the cap outside the mutation: the atomicity is the criterion. Exception: a revised brief from B.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Reasons restated: parallel-unit conflicts, locked guard logic, checksum drift, atomicity requirement. Exceptions restated: only evidence-backed mismatch or a revised brief from B.

## 6. Ordered steps

1. Write failing tests first: batch-lane group `parallel_max` + explicit errors (criterion 1), handoff group-bound + explicit errors (criterion 2), session-cap mixed-claim/refusal/release/occupied/wrong-group cases under one session ID (criteria 3, 4). Show red.
2. `batch-lane.ts`: resolve worker pin from frontmatter to group, emit group capacity (criterion 1).
3. `validate-handoff-schema.ts`: group-capacity validation + explicit errors (criterion 2).
4. `hook-state-tracking.ts`: session cap inside the claim mutation (criterion 3).
5. Migrate the 5 pool fixtures to the D1 shape (criterion 5).
6. Surgical `checksums.json` update for the touched hook files (criterion 6).
7. Section 7 commands to green (all criteria).

Advisory size: about 11 files and under 44 turns. Work clearly beyond this returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run `bun install` once in the worktree first. Then the changed-test gate only:

```bash
export AKROGON_BASE=6a6903505f92c0dfa7490b336d9ceeae70b6a018 && bun run hooks:parity && bun run contracts:verify
```

Targeted red/green runs for this unit's tests:

```bash
bun test ./.claude/hooks/tests/slot-dispatch.test.ts
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun test ./.claude/hooks/tests/batch-scripts.test.ts
bun test ./.claude/hooks/tests/step-commit.test.ts
```

Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results: red-then-green targeted outputs, changed-test gate output, and the `git diff --stat` for `checksums.json` showing only touched files. Report the commit ID on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
