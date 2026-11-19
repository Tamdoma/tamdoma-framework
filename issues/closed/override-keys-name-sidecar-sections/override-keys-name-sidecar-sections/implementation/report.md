# Implementation report: override-keys-name-sidecar-sections

This was a serial-solo run (one unit, U1): A implemented it with no workers. No grants, no paid or live calls, and no credentials were needed.

## Refresh

- Base: `a8cf0aa87` before, `122ebe5e5` after (`akrogon config` AKROGON_BASE).
- Head: `98e9749e3` before (the plan's test commit), `0f01724a8` after the rebase. No conflicts.
- Main's new commits touch only arch-create-ia and add the stage 4 `[mo-c1]` case to `ia-spine.test.ts`. None of the leaf's owned paths changed.

## Commits

- `0f01724a8` test: `[wf-c13]` stage 6 case. Trailer: `Test-Change: .claude/hooks/tests/ia-spine.test.ts plan.synthesis — added [wf-c13] stage 6 case; no existing expectation changed`.
- `785ab37ba` fix: the U1 product change.

## Changed files

- `.claude/skills/arch-create-wireframe/scripts/wireframe-scripts.ts`: `staleOverrides(overrides, pages, sidecars)` per D1-D4. It takes the library ids from `sectionPatterns()`, and stems from route facts plus sidecars. `required_sections` is checked against the library only. `prohibited_sections` and `required_topics` are checked against the library plus the section ids of sidecars whose `stem` or `base_stem` is the key. An unknown stem returns the stem alone. The function comment is updated to match.
- `.../scripts/assemble-wireframes.ts`: the one call (D5). `patterns` stays for `operatorSection`.
- `.../scripts/check-prep.ts`: the one call with `readSidecars(args.wireframes)`. The `stems` variable and the `sectionPatterns` import are dropped.
- `.../scripts/verify-section-traceability.ts`: the one call. The `stems` variable is dropped.
- `.claude/skills/arch-create-wireframe/kit/contracts.md`:
  - §Sections (line 35): the two vocabularies. Library ids are needed only for sections added through `required_sections`.
  - §Overrides (line 292): names all three callers and says `prohibited_sections` and `required_topics` may name any section id of the stem's sidecars. Unknown stem reported alone.

D6 (the open question) and D7 needed no code. The assembly reads operator topics by sidecar id. The gate's `operatorEntry` already resolves the refs.

## Proofs (all on head `785ab37ba`, base `122ebe5e5`)

| Criterion | Command | Result |
|---|---|---|
| C1, C2, C4 | `akrogon run-check --name ia-spine -- bun test ./.claude/hooks/tests/ia-spine.test.ts` | `check ia-spine: 0 …/implementation/check-ia-spine-1795057986374-746316.log`. 133 pass, 0 fail (131 at the plan base, plus main's `[mo-c1]` and `[wf-c13]`). Wall time 23 s. |
| C1, C2 red first | planning runs, see `plan.md` §Criteria | `wf-c13-red-base` exit 1 on the old code. v1-v10 deliberate breaks each red at their case. |
| C3 | read by the reviewing seat | `kit/contracts.md` §Sections line 35 and §Overrides line 292 |
| C4 recordings unchanged | `git --no-pager diff --stat 122ebe5e5...HEAD -- .claude/hooks/tests/fixtures` | empty. The stage 6 replays pass in the same run. |
| checks | `akrogon verify` | `verify leaf 785ab37ba9170600c409b9a1aab4f0786621171f: green`. Wall time 27 s. |

Typecheck runs before the commit:
- `bun run hooks:typecheck`: exit 0.
- `bun run skills:typecheck`: exit 0. This is the target that covers the skill scripts.

## Limitations

- D9: the stage 6 recordings meet the fixture README re-record trigger (arch-create-wireframe prose, `check-prep.ts`) only literally. They are not re-recorded here, as the design decided. No recording holds an `overrides.yaml`, and the replays pass unchanged.
- None of the brief's criteria is left unverified. C3 is prose, and the reviewing seat judges it.
