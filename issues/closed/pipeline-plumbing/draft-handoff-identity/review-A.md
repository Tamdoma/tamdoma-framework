# Review A: draft-handoff-identity

- Base reviewed: `a61f027e07314309da5a2f4254ea571cad140dcc`
- Head reviewed: `805832c2ba056a36a967b8854d672547064b6e75`
- Diff: `.claude/hooks/infrastructure/handoff-resolver.ts` (+73/-7), `.claude/hooks/tests/handoff-resolver.test.ts` (+139/-2), `.claude/workflow/orchestrator/handoff-drafting.md` (+2).

## Verification evidence

- `check impl-criteria-proof: 0` — `bun test --isolate ./.claude/hooks/tests/handoff-resolver.test.ts` on head: 118 pass, 0 fail.
- `akrogon verify` on `805832c2b`: `verify leaf ... green` (receipt in `implementation/check-cheap-*.log`).
- Live probe of the head (in-process `draft()` calls): `project: ''` → `RESOLVED` with `/.spec/workspaces/website/x//a.yaml`; overlay `inputs.workspace:'seo'` + `workspace:'website'` → `RESOLVED` with `inputs.workspace:'seo'`; array input element `'src/[project]/x.json'` → `RESOLVED` and field stays in `resolved_fields`.
- Trailers: `Test-Change` on `805832c2b` cites the new describe covering criteria 1-5; the test commit `b8e9bad40` precedes the product commit `e127d72dd`; red evidence recorded in `plan.md` matches the kept logs.
- Doc check: `handoff-drafting.md` paragraph accurately states the source chain, `unresolved_project_placeholder` and `WORKSPACE_BINDING_CONFLICT` behavior; only a stray `|` typo (N3). No other doc names changed behavior.

## Criteria vs plan/tests

- C1, C2, C4, C5 proven by T1, T2a/T2b, T4, T5 on head; C3 by the unchanged `project-binding` describe (all conflict sources covered) plus T1/T4. Demotion order (after `applyStrategyPathBinding`, after overlay application) is correct: strategy keys still throw `STRATEGY_BINDING_CONFLICT` before demotion can see them; overlay and existing values both reach the inputs scan.
- Tests are at the real boundary (in-process `draft()`, real blueprint phases, real `validateHandoffSchema`/`collectObligations`), matching standing-design; no mocks of the unit under test.

## Findings

**Fixes:** none.

**Nits**

- N1 — `draft({project: ''})` or whitespace yields `effectiveProject: ''` → `.../x//a.yaml` RESOLVED (probe above). Same failure class the leaf removes (a wrong segment silently substituted), but no live caller can produce it: `parseCliArgs` rejects an empty flag value, and `draft()`'s only in-process callers are tests. Promote if a non-CLI caller passes an untrimmed/empty project (e.g., a new in-process consumer), or trim/`hasValue` `resolvedInput.project` when the chain is next touched.
- N2 — overlay `inputs.workspace` differing from `--workspace` survives (probe above): the merged-input check runs before `applyRemainingOverlayInputs` copies the overlay key in, so a hand-edited overlay could resolve `[workspace]` to the wrong lane while the phase workspace says otherwise. Same split-identity class the leaf refuses for the existing handoff, but criterion 5 and the taken decision name only the existing handoff, and no real overlay carrying `inputs.workspace` is shown today. Promote on evidence of a real dispatch overlay carrying `inputs.workspace` (the #451 hand-edit era makes stale overlays plausible).
- N3 — `handoff-drafting.md` new paragraph ends with a stray `|` (line 61). Cosmetic; no behavioral consequence.
- N4 — `[project]` inside array-valued inputs (`items_type: path`) is not demoted (probe above: `affected_files: ['src/[project]/x.json']` stays RESOLVED). All `[project]` placeholders in shipped blueprints and `skill-dependencies.yaml` live in scalar path strings; no real array placeholder source exists today. Promote if a blueprint or producer introduces `[project]` inside an array input.

## Verdict

`nits`
