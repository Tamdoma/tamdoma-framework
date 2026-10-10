# Brief 5: remove content-quality-check from the website blueprints (U5)

## 1. Goal
Remove the `content-quality-check` phase from the LBW, NBW and ECOM blueprints, so that `content-writing-verify` hands off straight to `design-system` (plan D5).

## 2. Acceptance criteria
1. In each of `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`, `content-quality-check` is gone from all of these:
   - the YAML phase list (LBW :63-67, NBW about :61, ECOM about :61)
   - the flow text (LBW :534, NBW :511, ECOM :510)
   - the phase table row (LBW :553, NBW :530, ECOM :529)
   - the "Phase 3d: Content Quality Check" section (LBW :820-833, NBW about :822-836, ECOM about :799-812), together with its `---` separator
   - the phase-log row (LBW :1291 "3d", NBW :1250, ECOM :1208 "4c")
2. PCC rows: in each blueprint, the two rows `<prefix>-content-verify-quality-handoff` (verify → quality, -008) and `<prefix>-quality-design-system-handoff` (quality → design-system, -009) become one row. That row is `<prefix>-content-verify-design-system-handoff` with from `content-writing-verify`, to `design-system`, and id `PCC-<BP>-008`, and its other columns copy the old rows. PCC-<BP>-009 is retired. Do not renumber later ids. If `contracts:verify` or a test demands contiguous ids, report that as a mismatch.
3. No hand-edited count: if a blueprint states a phase count or similar number that this change makes wrong, fix it only by recounting from the YAML, and report each such edit. If no such number exists, report "none".
4. `.claude/hooks/tests/phase-decomposition-rules.test.ts`:
   - The SPLIT-01 test (:149-170) and the checkpoint assertion at :230 no longer expect `content-quality-check`.
   - They assert that the phase is absent and that the phase after `content-writing-verify` in the LBW YAML is `design-system`.
   - Rename the test title to drop "content-quality gate".
5. `rg -n 'content-quality|test-content-quality|paragraph-structure' .claude/workspaces/website/blueprints/` returns nothing.
6. These pass: `bun test --isolate` on `phase-decomposition-rules`, `blueprint-phase-split`, `blueprint-checkpoint-cadence`, `blueprint-call-refs`, `blueprint-pack-refs`, `blueprint-resolution` and `gate-receipts-live-replay`, plus `bun run contracts:verify`.

## 3. Read-first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- the three blueprints at the lines above
- `.claude/hooks/tests/phase-decomposition-rules.test.ts:140-240`
- `.claude/workflow/scripts/contracts-verify.ts` (search `PCC`, for how rows are validated)

## 4. Changes
Owned paths:
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`
- `.claude/hooks/tests/phase-decomposition-rules.test.ts`

Nothing must land first. No shared resource.

## 5. Do-not
- Do not touch other phases, the `content-writing-review` phase, or the blueprint text owned by the writing-brief leaves (writer briefs and title guidance).
- Do not edit `gate-repairs.ts`, `test-content-quality/` or any other file outside the owned paths. U4 owns them.
- Return a mismatch with evidence if a validator rejects the merged PCC row. The exception is a revised brief.

Reasons and exceptions, restated: those phases belong to other leaves, and U4 owns those files. A validator rule conflict needs A's decision.

## 6. Steps
1. Edit the test first so it asserts absence and run it red (criterion 4).
2. Edit the three blueprints (criteria 1-3, 5).
3. Run the commands below (criterion 6).

Advisory size: 4 files, under 25 turns.

## 7. Commands
```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test --isolate ./.claude/hooks/tests/phase-decomposition-rules.test.ts ./.claude/hooks/tests/blueprint-phase-split.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/blueprint-call-refs.test.ts ./.claude/hooks/tests/blueprint-pack-refs.test.ts ./.claude/hooks/tests/blueprint-resolution.test.ts ./.claude/hooks/tests/gate-receipts-live-replay.test.ts
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report
Commit on your worktree's detached HEAD. Never add a co-author line. The commit ends with:
`Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts content-quality-check phase deleted by checks fork "Agreed without a question"; verify now hands off to design-system`

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
