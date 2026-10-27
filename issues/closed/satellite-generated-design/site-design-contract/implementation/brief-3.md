# Brief U3: declared-file accounting in unit-outcomes + design-phase close in record-homepage-chain

## 1. Goal

Criterion 5 (plan D5, D6): missing declared files reported by name, non-ENOENT read errors raise, and the `advanceOrdinary` fallback for `network-homepage-design` is deleted (#413).

## 2. Numbered acceptance criteria

1. `unit-outcomes.ts` `fileBytes`: `readFileSync(resolveDeclaredPath(path))` — `ENOENT` → `null`; every other error propagates (a directory, EACCES, etc.). Remove the `existsSync` short-circuit (a nonexistent path throws ENOENT to the same null). Signature stays `Buffer | null`.
2. `UnitEvidence` gains `missing?: string[]`. In `evaluateUnits`, when `domainCheck` returns `ok: false`, copy `check.missing` into `evidence.missing` (only when non-empty — keep the field absent otherwise).
3. `record-homepage-chain.ts`: `closeDesignPhase` function deleted; its four call sites (currently ~lines 724, 1157, 1205, 1276) call `advanceChecked(consumer.root, DESIGN_PHASE, '--manifest', paths.networkOut + '/' + DESIGN_MANIFEST_REL, 'network-build')` directly; the `plantedOutcome !== 'complete'` conditional + "advanceOrdinary fallback armed" log removed (`evaluatePlanted` keeps running for its recording side effect — assign the result if it's still referenced, otherwise drop the variable); the comment block above `closeDesignPhase` updated or removed; `advanceOrdinary` stays imported (still used for network-build/review-prep advances).
4. All other `fileBytes` callers behave correctly after the change: `artifactRevisionFor` (missing list = ENOENT only now), `parseReviewArtifact`/`parseVarietyArtifact`/`inputRevisionFor`/`revisionsMatch` — non-ENOENT propagates, which is the desired raise-not-miss behavior; no caller edits needed unless a caller's behavior test contradicts.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts` (committed red spec)
- `.claude/skills/_shared/scripts/unit-outcomes.ts` (`fileBytes` ~line 214, `domainCheck` ~365, `evaluateUnits` ~450–550, `UnitEvidence` ~22)
- `.claude/workflow/scripts/record-homepage-chain.ts` (`closeDesignPhase` ~791, call sites 724/1157/1205/1276, comment ~787)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `unit-outcomes.ts`, `record-homepage-chain.ts`. Must land first: none. Shared test resource: none.

Interfaces: `UnitEvidence.missing?: string[]` (additive, older stored records unaffected). `evaluateAttempt`/`unfinishedUnits`/`unitStatus`/`readOutcomes` signatures unchanged.

## 5. Do-not, reasons and exceptions

- Do not edit the test file; a wrong-looking case is a mismatch returned to A.
- Do not touch `advance-phase.ts` (the refusal message `missing unit outputs: <unit>` stays — criterion 5's name-the-file surface is the stored outcome evidence, not the refusal string).
- Do not remove `evaluatePlanted`'s call — it records the planted unit's outcome.
- Do not touch other `advanceOrdinary` call sites (they're for other phases and stay).
- Exception: a revised brief from A.

## 6. Ordered steps

1. `fileBytes` + `UnitEvidence` + `evaluateUnits` evidence.missing.
2. `record-homepage-chain.ts`: delete `closeDesignPhase`, inline `advanceChecked` at the four call sites, clean the stale comment/log lines.
3. Run the targeted test.

Advisory size: 2 files, under 15 turns.

## 7. Commands

After `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`:

`akrogon run-check --name outcomes-declared -- bun test ./.claude/workspaces/seo/satellite-network/test/unit-outcomes-declared.test.ts`

## 8. Done-when, evidence and report

Targeted test green; commit on this worktree's HEAD; report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
