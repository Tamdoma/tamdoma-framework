# Review A: one-mockup-layout

Base 7556d9d9b87339faf32d317eaeb876aaab4a84d1. Reviewed head bea1f5a1f124f0d5f068777372a79168fdbfb30f (unchanged since implement end).

## Evidence

- All checks below ran on bea1f5a1f during implement (`implementation/report.md`). The head is unchanged, so nothing was rerun:
  - c1-active-set 6/6
  - c1-select-mockup 14/14
  - c2-coverage 36/36
  - c3-lens 2/2
  - consumers 152/152
  - `akrogon verify` green, which includes hooks and skills typecheck
- Red-first logs for each criterion, plus the condition-violation reds, are listed in `plan.md`.
- Consumer trace (`grep readActiveSet|active-set'` outside tests):
  - Hooks import only `readRetiredPathSet`/`readRetiredSet`, which the diff leaves untouched. No hook can hit the new throw.
  - `readActiveSet` callers are coverage-core, check-review-evidence, stage-publish-set and review-variants. None adds a catch, which matches D4 and the design's "no consumer catches the halt".
  - `findPlanFile` is used only by select-mockup.
- Coverage gate trace: the only gate using route `mockup-content` is the blueprints' `mockups-content-verify` phase (local-business-website.md:106-109 and its siblings). Direct-mode callers are page-builder.md:215 and page-assembler.md:165. They pass the master handoff in per-page mode, which never calls `readActiveSet`, so dropping the producer `state_path`/`assignments_path` does not affect them.
- `selection-fields` "coverage:" case: its producer handoff still carries `state_path`, which is now ignored. It stays green because direct mode's default `specPath('orchestrator','state.md')` resolves to the same workspace state (`paths.ts:68`).

## Criteria against diff

1. **Met.** `resolveAssignmentsPath` (active-set.ts:71-74) halts only after the explicit-path and in-dir checks, and only on the flat dir. `findPlanFile` (select-mockup.ts) halts only when no plan exists and the artifact's own dir is flat. Its throw sits inside `withProgression`'s `fn`, before the write closure is returned, so state.md is never written (test asserts the bytes are unchanged).
2. **Met.**
   - The gate's `assignments_path`/`state_path` are passed through `declaredPaths` (coverage-core.ts:22-25).
   - The producer type and guard drop both fields.
   - `readPrepHandoff` halts naming mockups-prep on the gate branch only. The direct branch keeps `readDesignMockupHandoff`'s message.
3. **Met** through U1. `stage-publish-set.ts` is unchanged, as the design requires.

The plan lists five docs (four blueprints, handoff-schema.md, INDEX.md, mockup-content-coverage.md), and all are updated. I opened phase-lifecycle.md:30 and design-create-mockup SKILL.md:211/224. They name the verifier only, so they remain correct. No other documented behavior changed. No AREA.md is in the diff.

Design exclusions are respected:
- No consumer repo edit, no `.spec/schema.md` edit, no resolver wiring.
- `run-variant-count-proofs.ts` is unchanged, with the reason recorded (plan D7).

## Findings

None blocking.

- Open limitation (already recorded in plan.md, not a Fix): a finalize handoff that also carries `content_path` passes the shape check. The only producer of that shape is the paid proof runner's synthetic finalize (`run-variant-count-proofs.ts:331`), and its coverage gate already names the prep handoff. No real producer path reaches it, so it is not a Nit either.

## Verdict

ready
