# Review A: resolver-declared-workspace

Initial review, slot A, 2026-12-01. Blind (no contact with B, peer review unread).

- Base: `01b06a57e2e2637d84465fdfa3e1c21bffc66176`
- Reviewed head: `bb4c753f47019ccb96349ceb1d8b1320ddfdb088`
- Diff: 3 files — `handoff-resolver.ts` (+46/−20 net with moves), `handoff-resolver.test.ts` (+116), `handoff-drafting.md` (one sentence)

## Verification evidence

- `implementation/report.md` records all four criterion-proof runs green on head `bb4c753f47` (logs c1/c2/c3/c4), the whole-file run 147 pass / 0 fail, typecheck green, and `akrogon verify` green (`setup: 0`, `cheap: 0`). I spot-read the c1 log: `1 pass, 0 fail`, exit 0.
- The planned tests run through the commands `plan.md` names; no test, runner config or filter changed since planning (diff touches no `bunfig.toml`, no `package.json` script).
- Specific-concern rerun (the resolver is exercised by many suites and `cheap` does not include hooks:selftest): `akrogon run-check --name review-hooks-selftest -- sh -c 'bun run hooks:selftest'` on the reviewed head — **6224 tests across 401 files: 6216 pass, 8 skip, 0 fail** in 85.5 s (log `implementation/check-review-hooks-selftest-1796120521481-2796394.log`). No regression in any resolver consumer (`receiving-contract-draft`, `phase-capture`, `validate-handoff-schema`, `blueprint-resolution` suites included).

## Judgment against plan, brief, design

- **D1-D5 implemented as planned.** `receiverDeclaresWorkspace` uses `activeRequiredEntries` on the SKILL.md manifest (`getSkillByName().inputs`, never the census override, never `allManifestEntries`) and on every `resolveRouteEntries` entry through the existing `loadSubroutineInputs`; the write runs exactly at the post-`applyRemainingOverlayInputs` call site; agreement precedes the write and runs whenever a value is present; `cli_arg` provenance is pushed only in the write branch; census bookkeeping reconciliation removes exactly key-`workspace` missing entries and field-`workspace` next steps.
- **Ordering claim verified by trace**: at the call site `draftHandoff.inputs` holds phase inputs, existing inputs, overlay inputs (post-pass) and blueprint-binding writes, so `deploy_action` is present for variant evaluation; nothing after mutates `inputs` (strategy binding rewrites strategy keys in place only). T-C1 supplies `deploy_action` through the overlay, exercising the late-arrival path.
- **Design correction honored**: agreement is independent of the gate (T-C4 non-declaring refusal green); the write is post-resolution; a draft with no route counts SKILL.md only (`entries: []` path, exercised by T-C2's direct draft).
- **Presence semantics**: `inputs.workspace !== undefined` — an empty-string overlay is a present conflicting value and throws, matching the pre-existing final-check behavior the unmodified overlay test pins (green in the file run).
- **No schema edits, no envelope change, no substitution changes** — design exclusions respected; `dev-cf-workers-deploy`, `dev-lens-connector`, `cast-draft-changelog` untouched.
- **Brief criteria**: 1 — T-C1 green including real `validateForHalt` against the product schema (red on base recorded at planning); 2 — T-C2 green; 3 — unmodified T4 green in the whole-file run (forms-provision obligation resolves), T-C3b green with `cli_arg` provenance and no missing bookkeeping; 4 — unmodified T5 + overlay-conflict test green (declaring receiver), T-C4 green (non-declaring, both sources, both values named, agreeing pass-through).
- **Plan-criteria tests are not mocked**: they call the real `draft()` against the real copied skill manifests; `fileExists` injection is the file's existing harness pattern for canonical-path candidates, not the unit under test.
- **Doc review**: grep of `.claude/workflow/orchestrator/*.md`, `.claude/docs/`, `orchestrator.md` for workspace-write claims finds only the rewritten `handoff-drafting.md` line 59, and its text matches the implementation exactly (declared-input rule, refusal regardless of declaration, no-write without `--workspace`). No AREA.md in the diff; no other documented behavior changed.
- **Lesson claims**: none in the diff; no `learnings/` line added or removed.
- **Report accuracy**: proofs ran on the working tree that became `bb4c753f47` byte-identical before the commit; content matches the reviewed head. No paid sessions anywhere; the paid-activity rule has nothing to compare.

## Defect hunt (negative results)

- Reconciliation cannot orphan a census missing entry: the census manifest is always either the SKILL.md manifest or the first route entry, both of which the predicate scans, so a census-declared workspace always implies the gate fires. An absent-`--workspace` draft never writes, so no entry is wrongly removed.
- A value arriving from phase inputs, existing handoff or blueprint bindings never earns `cli_arg` (the write branch requires absence), matching the pre-existing provenance semantics.
- `loadSubroutineInputs` failure modes (missing/unparseable route entry) degrade to not-declaring; admission owns those errors, and a missing non-first entry is a pre-existing route-contract concern outside this leaf.
- No consumer reads `inputs.workspace` without declaring it (planning scan re-verified); `[workspace]` in `outputs_written` resolves only for declaring subroutines.

## Findings

### Nits

- **N-A (reconciliation keyed by name, not cause).** `applyWorkspaceBinding` drops `missing_fields`/`next_steps` entries for key `workspace` wholesale once the write lands. Today this is correct by construction: the resolution pass is single-visit per key (`handledInputKeys`) and `resolveDependencyEntry` is the only producer of input-key missing entries, so every workspace entry predates the write and names exactly what the write satisfies. Deferred because the invariant holds in the current structure and no test or caller can observe a difference. Promoted to a Fix if any future source creates a workspace missing/next-step entry the CLI write does not satisfy (e.g. a `workspace` entry in `skill-dependencies.yaml` with candidates, which would also add verification actions the reconciliation does not clear).

## Verdict

`nits` — no Fix. All done-criteria proven green on the reviewed head, full hooks selftest green, docs accurate.
