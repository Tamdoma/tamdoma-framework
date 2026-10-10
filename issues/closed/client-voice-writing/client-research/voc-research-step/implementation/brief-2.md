# Brief 2 (U2): tests that read phase positions from the blueprint

## 1. Goal

No test hard-codes a phase index, phase count or next-phase name for the four blueprints `local-business-website`, `national-brand-website`, `ecommerce-website`, `advertising-landing-page`. Inserting or removing a phase in those blueprints then needs no test edit. Plan decision D10, brief done-criterion 8. Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

1. `.claude/hooks/tests/harness/state-fixtures.ts` exports:
   - `blueprintPhaseIndex(blueprint: string, phase: string): number`
   - `blueprintPhaseAfter(blueprint: string, phase: string): string`
   - `blueprintPhaseCount(blueprint: string): number` only if a test needs a count
   They read the repo blueprint through the existing `parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts:336`) and throw an Error naming blueprint and phase when the phase or blueprint is absent (never return -1 or null). Follow the file's rule: pure functions, nothing resolved at module scope. Make sure they read the real repo blueprints even when a test redirects the spec root (check how `parseBlueprintPhases` resolves the blueprint dir; handoff-resolver.test.ts:103 already uses it).
2. Every literal phase index, phase count or "next phase" name for those four blueprints in `.claude/hooks/tests/**` is replaced by the helpers. Known places (from a probe that inserted a phase after `info-gathering`):
   - `phase-actor.test.ts` (:102 phase count 49, :216, :281 landing count 37, :378 deployment-prep index 31)
   - `user-phase-gate.test.ts` (`setPhase(blueprint, index, phase)` :174, cases at :119, :163 index 46 seo-audit-call, :238 26 deployment-intake, :262, :265, :341)
   - `business-write-process.test.ts` (`setPhase` :61, cases :141, :151, :156, :262)
   - `hook-state.test.ts` phase-advancement cases (literal `current_phase_index` pairs such as 4→5 seo-planning→content-writing-prep)
   - `validate-photo-intake.test.ts:149-159` "C4": the phase expected after the info-gathering gate approval must be `blueprintPhaseAfter('<blueprint>', 'info-gathering')`, not the literal `information-architecture`
   - Also sweep: client-voice-spine, foundation-split-acceptance, refine-writer-sync-gate, declared-output-window, selection-fields, selection-import, handoff-resolver, parallel-with-phase-flow, shared-promotion, validate-parallel-execution, validate-phase-sequence, validate-handoff-schema. Convert only literals that are positions in one of the four repo blueprints. Leave synthetic fixture blueprints written by the test itself alone.
3. Proof (scratch only, never committed): in a scratch worktree (`git worktree add --detach "$(mktemp -d)" HEAD` after your commit), insert one dummy phase right after `project-init` in all four blueprints:
   ```yaml
     - name: dummy-probe
       skill: dummy-probe-skill
       checkpoint: false
       route: default
   ```
   Every test file you touched stays green there with `bun test --isolate <files>`. Paste the result. Remove the scratch worktree (`git worktree remove --force`).
   If a touched test checks an exact checkpoint set or a phase that does not exist yet, that is fine as long as it stays green with the dummy phase.
4. `grep` for numeric `current_phase_index`/`setPhase(` literals tied to the four blueprint names in the touched files shows none left. Paste the grep.
5. `bun test --isolate` on every touched file is green at your commit (no blueprint change at your commit).

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/harness/state-fixtures.ts`
- `.claude/hooks/infrastructure/phase-actor.ts` (`parseBlueprintPhases` :336, `getCurrentPhaseActor` :741-773: it returns null when `current_phase_index` does not match the phase name, which is why literal indices break)
- `.claude/hooks/tests/handoff-resolver.test.ts:100-110` (existing pattern)
- `.claude/workspaces/website/blueprints/local-business-website.md` (phases YAML from line 10)

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/harness/state-fixtures.ts` and the test files listed in criterion 2 that need conversion. Not owned: `skill-effort-pins.test.ts`, `blueprint-checkpoint-cadence.test.ts`, `page-line-contract.test.ts`, `voc-research-check.test.ts`, any non-test file.

Interfaces: `blueprintPhaseIndex(blueprint, phase): number`, `blueprintPhaseAfter(blueprint, phase): string`. Later units (U4 adds the phase `info-gathering-research` after `info-gathering`) rely on them.

Prereqs: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit blueprints or any non-test source. U4 owns the blueprints; editing them here breaks parallel work. Exception: the scratch probe in criterion 3, never committed.
- Do not change what a test asserts, only how it finds the position or name. Changing assertions needs a cited source. Exception: an assertion that only restates a count or index (e.g. `toBe(49)` for a phase count) becomes the helper-derived value, citing brief criterion 8.
- Do not touch `skill-effort-pins.test.ts` or `blueprint-checkpoint-cadence.test.ts`. Other units own them. Exception: none.
- Do not add helpers beyond what the converted tests use. YAGNI. Exception: none.
- Mismatch: if a literal cannot be derived (for example a test meant to pin the exact order), return a mismatch with the test name and why. Exception: a revised brief from A.

Reasons restated: parallel ownership, assertion changes need sources, YAGNI.

## 6. Steps

1. Add the helpers (criterion 1).
2. Convert each file (criterion 2), running `bun test --isolate <file>` after each.
3. Commit.
4. Scratch dummy-phase proof (criterion 3), grep (criterion 4), remove scratch worktree.

Advisory size: about 8-12 files, under 50 turns.

## 7. Commands

Install first in your worktree: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus `bun test --isolate <each touched test file>`.

## 8. Done-when, evidence, report

One commit, repo message style (e.g. `test(hooks): ...`), no co-author line. Every changed existing test file gets one final trailer line:
`Test-Change: <exact path> brief done-criterion 8: inserting a phase needs no hand-edited phase index; positions now read from the blueprint, no expectation changed`
(Adjust the reason per file if an assertion value itself changed.)

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results, including the scratch dummy-phase proof and the grep>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
