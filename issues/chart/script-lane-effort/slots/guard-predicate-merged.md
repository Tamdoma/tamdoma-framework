# Guard predicate, merged (A with B and C)

Sources: guard-predicate-B.md, guard-predicate-C.md, A's read of `effort-guard.ts:95-99`, `pretool-skill.ts:71,169-188,225-248`, `skill-registry.ts:451-459`, `contracts-verify.ts:321-331,364-372,386-390`, `posttool-skill.ts:194-215`, closed `inline-effort-unpin/design.md:5-8`, at 28d1f011c, 2026-10-15. Frontmatter scan: 84 skills carry `context: fork` + `model` + `effort`, the 9 seed skills carry `model` only (A,C).

Host docs, https://code.claude.com/docs/en/skills (read 2026-10-15), `model` row: "The override applies for the rest of the current turn ... A value excluded by your organization's `availableModels` allowlist isn't used, and the session keeps its current model." The `context: fork` sentence applies only to forks, so `model` does apply to an inline skill. (A)

## Agreed
- Recommend O1: the guard requires the model/effort pin only when the dispatched skill has `context: fork`, read from the same frontmatter as the pin. The same predicate contracts-verify uses at `:386-390`. (A,B,C)
- Reject O2, pins back on the 9: needs `context: fork`, reverses the inline-effort-block lock, which foreclosed converting script-lane skills to forks. (A,B,C)
- Reject O3, skipping `SCRIPT_LANE_SKILLS`: a second name list, which already missed dev-build-emdash once, and the set gates `lane: script`, not effort. (A,B,C)
- Reject O4, a "use Bash" message, and O5, dropping the block: the first contradicts the destination, the second loses the only runtime backstop for a fork whose pin was deleted. (C, A agrees)
- Slot dispatch with a delegated worker: both the slot and the worker pin are resolved. A slot dispatch whose worker has no pin blocks, whatever the worker's context, and slot/worker mismatch still blocks. (B,C; corrected after B rebuttal R1)
- Host-version floor and enforcement stay active for the 9. (B,C)
- Posttool needs no change for the 9: pending inline completion opens only for a non-null expected pin (`posttool-skill.ts:198-215`). (C; B D4 agrees for a non-fork skill with no effort)
- Tests: real-hook pair in `pretool-skill.test.ts` (model-only fixture allows; same fixture plus `context: fork` blocks `effort-pin-missing`) and pure rows in `effort-guard.test.ts`. (B,C) The shipped matrix "effort absent exactly where `context: fork` is absent" in the existing `skill-effort-pins.test.ts` scan. (C; B R2 keeps existing contract tests instead)

## Disagreements
X1. Inline skill whose `model:` is excluded by `availableModels`.
- B D2: keep `model-not-available` for a model-only inline skill.
- C E3: skip all pin checks; claims the session model runs inline. The host docs above contradict that part: inline `model` applies for the turn.
- A: skip the guard's checks for the 9, because the docs say an excluded inline model is not used and the session keeps its model, so the skill still runs. A block would refuse a skill the host would run.
- Resolved: B withdrew D2 after the host docs (rebuttal R4). (A,B,C)
X2. Fix line `pretool-skill.ts:71`.
- B D5: reword to name the forked skill or worker.
- C E4: no change; the block now fires only on forks, where adding the pin is legal.
- A: C, no change. The decision record already names the worker.
X3. A consumer adds `effort` to a non-fork skill (contracts-verify rejects it).
- B D4: posttool must not open a pending inline completion from that stray pin.
- C E3: a full pin keeps today's full checks; only the pin-absent branch is scoped.
- A first read: C. B rebuttal R3: then the rule is only "allow missing pins on non-fork skills", not "a pin governs only forked execution", because `posttool-skill.ts:198-213` opens pending effort completion from any full pair, and the lock rejects inline effort promises (`inline-effort-unpin/design.md:6-8`).
- A after R3: B. The pin getter `skill-registry.ts:451` has five callers (`pretool-skill.ts:179,186`, `posttool-skill.ts:118,139,198`, `validate-handoff-schema.ts:1420`, `verification-gate-failure.ts:80`). Making it count a pin only on `context: fork` skills puts the rule in one place, every caller agrees, and shipped skills behave the same because the 9 have no effort. Operator question.
X4. Frontmatter read fails for a registry-known skill.
- C E5: treat as fork and block. B silent.
- A: C.
