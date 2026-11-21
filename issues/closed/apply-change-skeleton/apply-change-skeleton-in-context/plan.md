# Plan: apply-change-skeleton-in-context

Base: `df1f35929`. Test commit: `511349c9d` (tests only, no product code).

## Read first

- `.claude/skills/_shared/scripts/context-build.ts:236-241` (`section` helper), `:323-334` (subroutine loop), `:336-343` (forms/formspark precedent)
- `.claude/skills/_shared/scripts/inject-context.ts:52-70` (page fit runs only with `--page`)
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (shared skeleton, Step 5 and Step 6)
- `.claude/skills/write-content/subroutines/targeted/apply-change.md:19-25` (wrapper text, no pointer field)
- `.claude/hooks/tests/apply-change-routes.test.ts` (owner test of the apply-change route contract)
- `.claude/hooks/infrastructure/skill-registry.ts:349` (`getSkillRegistry`), `.claude/hooks/infrastructure/subroutine-registry.ts:25` (`resolveSubroutinePath`)
- `.claude/workflow/skill-shape-contract.md:54,78` (shared-procedure line, context delivery)
- `docs/reference-index.md:27` (context delivery summary)
- `learnings/LESSONS.md:173` (child-model evidence, applies only to the re-record leaf, not here)

Gaps: none.

## Decisions

- D1. Injection point. Inside the subroutine loop in `context-build.ts`, right after pushing a selected file's `## Subroutine: <id>` section, if that file's text contains `_shared/subroutines/targeted/apply-change.md`, push the shared file through the existing `section()` helper. This places it after the wrapper and makes a missing shared file fail loudly the way `section()` already does.
- D2. Key. File text of the selected subroutine, not skill name or subroutine id (design Key). arch-research-keywords' own `targeted/apply-change` does not name the path, so it gets nothing.
- D3. Title. `## Shared subroutine: targeted/apply-change`. This is distinct from the wrapper's `## Subroutine: targeted/apply-change` and from the shared file's own `# Shared Subroutine: ...` H1 line.
- D4. Once. Guard on whether a section with the D3 title already exists in `sections`, so a route selecting two wrapper files still gets one copy.
- D5. Applies to batch renders too, since they share the same loop. No batch maps a wrapper today, and D4 covers it if one does.
- D6. Skeleton wording (criterion 3). Add one rule under Process: a run that finds nothing to change skips no step. It writes the Step 6 log with an empty `## Affected Files` section and returns the parent's reply format. Reword Step 5 so `HALT: AFFECTED_FILES_UNAVAILABLE` applies only when the changed list cannot be determined, and say that an empty list is a valid result. No other skeleton edit. No reply format moves into the skeleton (2a: the parent owns the reply).
- D7. Doc line. `skill-shape-contract.md:54` gains one sentence: a selected subroutine whose text names `_shared/subroutines/targeted/apply-change.md` gets that file printed as its own context section after it, so the worker does not read it. No other doc is affected. `docs/reference-index.md:27` stays accurate as written.
- D8. Out of scope (design exclusions): wrapper files, parent SKILL.md files, `_shared/common-boilerplate.md`, the log-facts contract, hooks, and the re-record (leaf apply-change-rerecord).

Brief and design agree. No conflict note.

## Units and waves

Wave 1 (two independent units, disjoint paths, no shared live resource):

- U1. Injection. Owns `.claude/skills/_shared/scripts/context-build.ts` and `.claude/workflow/skill-shape-contract.md`. Implements D1-D5 and D7. Prerequisites: none (tests already committed in `511349c9d`).
- U2. Skeleton wording. Owns `.claude/skills/_shared/subroutines/targeted/apply-change.md`. Implements D6. Keep the exact line `### Step 6: Write the Standard Log`, because the U1 test counts it. Prerequisites: none.

Both units are read by `apply-change-routes.test.ts`, but it is a local deterministic test, not a shared live fixture. Final verification runs after both land.

Docs checklist:
- `.claude/workflow/skill-shape-contract.md`: one sentence (U1, D7).
- No other agent or human doc is affected.

## Criteria, observations, proofs

Proof command (repo runner, same form as `hooks:selftest`), run through `akrogon run-check`:
`bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts`
Size: seconds (about 1s, 30 tests). Rerun trigger: any change to `context-build.ts`, the shared skeleton, any `subroutines/**` file, or any SKILL.md `routes:` map.

### Criterion 1 (wrapper routes render the skeleton once under its own title)

- Boundary: `inject-context.ts <skill> <handoff>` CLI, spawned per route. Wrapper routes come from `getSkillRegistry()` route maps, keyed on selected file text. Today that yields 11 routes: arch-create-analytics-config/targeted, arch-create-ia/targeted, arch-create-wireframe/targeted, design-create-components/targeted, design-create-compositions/apply-change, design-create-design-system/targeted, design-create-mockup/targeted, dev-build-astro/apply-change, dev-build-emdash/targeted/apply-change, write-content/apply-change, write-draft-landing-copy/apply-change.
- Before: the render holds only the wrapper and no "Step 6: Write the Standard Log". After: the D3 title appears once after the wrapper, and the log step appears once after that title. The render with `--page 1` exits 0, which proves page fit (`checkFit` runs only with `--page`).
- Product failure caught: an apply-change worker with no log step in its context ends with NO_LOG (#731).
- Tests: `route maps select at least one wrapper ...` (guards against an empty enumeration, includes write-content) and `wrapper route renders the shared skeleton once under its own title: <skill> <route>` (11 cases).
- Red (missing behavior, before product code): `check red-missing-injection: 1 implementation/check-red-missing-injection-1795102025544-3188773.log`. All 11 wrapper cases fail at `log step count`.
- Green under the temporary D1-D5 implementation, discarded before the test commit: `check green-temp-impl: 0 implementation/check-green-temp-impl-1795102035895-3190262.log` (30 pass, page 1 exit 0 for every route including write-content).
- Deliberate break (injection removed): this is the same state as the missing-behavior red above.

Conditions checked:
- C1 "exactly once" (D4). Violation: inject a second copy. Case: same 11 cases, `log step count` = 1. Red: `check red-injected-twice: 1 implementation/check-red-injected-twice-1795102050877-3192811.log` (11 fail).
- C2 "under its own section title", after the wrapper (D1, D3). Violation: push the shared section before the wrapper. Case: the order asserts. Red: `check red-before-wrapper: 1 implementation/check-red-before-wrapper-1795102052448-3193340.log` (11 fail at the title count and `follows the wrapper`).
- C3 "exits 0" including page fit. The decision adds about 60 lines to the largest render (write-content, 856 lines). The `--page 1` exit-0 assert runs `checkFit` in the same invocation. Traced reason no extra case is needed: `checkFit` is the existing refusal (context-pages.ts:93-132), and the green run shows it passing for all 11 routes.
- C4 "from route maps, not a hand-kept list". The test enumerates from the registry, and no list exists to drift. The non-empty and write-content guard turns red if enumeration breaks.

### Criterion 2 (arch-research-keywords targeted renders no skeleton)

- Boundary: the same CLI. Before and after: the render holds its own `## Subroutine: targeted/apply-change` and no D3 title or log step.
- Product failure caught: injection keyed on the subroutine id or skill name, which would give a non-wrapper skeleton it does not follow.
- Test: `arch-research-keywords targeted route renders no shared skeleton section`.
- Condition C5 "keyed on file text" (D2). Violation: key on `s === 'targeted/apply-change'`. Red: `check red-key-on-id: 1 implementation/check-red-key-on-id-1795102049306-3192255.log` (fails at `shared section absent`). It is green today and under the correct implementation.

### Criterion 3 (skeleton states the no-change rule and narrows Step 5)

- This is model-facing prose, not mechanical behavior. There is no one-right-answer text to match, so no text-match test is planned. Proof: reviewer B reads the diff of `.claude/skills/_shared/subroutines/targeted/apply-change.md` against D6 (no-change run writes the standard log with empty `## Affected Files` and returns the parent's reply format, and `AFFECTED_FILES_UNAVAILABLE` applies only to an undeterminable list). The criterion 1 cases confirm that the edited file still renders with its Step 6 line once.
- Unproven here: whether a worker now writes its log on a no-change run. That is model behavior, and leaf apply-change-rerecord re-records `.claude/hooks/tests/fixtures/apply-change-routes/recordings/{compositions,write-content}`. Those recordings go stale for model behavior when this lands (design Interpretation). Their replay test does not depend on the render and keeps passing.

## Verification at implement end

1. `akrogon run-check --name criteria -- bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts`: 30 pass.
2. `akrogon run-check --name typecheck -- bun run hooks:typecheck`: exit 0 (green on the test commit).
3. `akrogon verify` on the committed head.

## Notes

- Credentials: none named by the design. `akrogon status` shows no `Missing:` lines.
- Worktree had no `node_modules`. The configured setup `bun install --frozen-lockfile --backend=copyfile` was run. The first base run's red (`check-base-apply-change-routes-1795102001115-3187336.log`, missing `js-yaml`) was that, and the rerun was green (`check-base-apply-change-routes-1795102008873-3187823.log`, 17 pass).
- No new proof machinery: the proof uses `bun test` and the existing `inject-context.ts` CLI.
- No lesson written.
