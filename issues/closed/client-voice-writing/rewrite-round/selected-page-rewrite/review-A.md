# Review A: selected-page-rewrite

- Base: `d112fde3ade107402c0655d4e1670fa62ac36ae1`
- Reviewed head: `04ebac06bdf34d864e3c3426c2349853c7864e83`
- Verdict: **nits**

## Scope read

I read `plan.md` (D1-D13, N1-N8, I1-I4), `design.md`, `brief.md`, `implementation/report.md`, the full diff of the code and agent docs, and the replay test assertions (`website-rewrite.test.ts` c1-c5).

## Verification

- The head has not changed since the implement pass, so I reuse its check evidence from `implementation/report.md`:
  - `selftest`: 3121 pass, 0 fail
  - `test` (`hooks:parity` and `contracts:verify`): exit 0
  - `hooks:typecheck`: exit 0
  - The live capture exited 0 and its absence check passed.
- The deliberate break on the spine subset turned link 1 red (40 pass, 1 fail).
- New probe: `bun .claude/skills/dev-build-astro/scripts/extract-template-family.ts` with no args still runs `main()` and prints `HALT: INVALID_INPUT: missing required --family`. The `import.meta.main` guard keeps the CLI working, and the import cycle (see the first Nit) does not break CLI entry.
- `Test-Change:` trailers cover every changed existing test file: `client-voice-spine.test.ts`, `capture-website.ts`, `website/README.md` and `validate-handoff-schema.test.ts`. The `validate-handoff-schema.test.ts` helper change cites the recorded live prep handoff (`website/happy/01-prep/handoff.json`, `spec_output_path` ending in `unit-specs/`). No assertion changed.

## Criteria against tests

| # | Test that would catch a failure |
|---|---|
| 1 | `batch-lane-rewrite.test.ts` cases 1-2, `website-rewrite.test.ts` c1 (real CLI on the recorded manifest, dangling and duplicate refusals) |
| 2 | `batch-lane-rewrite.test.ts` cases 3 and 6, `website-rewrite.test.ts` c2 (recorded step 8 plus a real create) |
| 3 | `website-rewrite.test.ts` c3, `validate-handoff-schema.test.ts` prep candidate case |
| 4 | `batch-lane-rewrite.test.ts` cases 4-5, `website-rewrite.test.ts` c4 (item equality, log contents, no hero sentence repeated) |
| 5 | Live recording plus `website-rewrite.test.ts` c5 (token in spec, page, JSON and HTML, untouched hashes) |
| 6 | `client-voice-spine.test.ts` stage 3 `rewrite subset`, blocking under `hooks:selftest`. At base `d112fde3a` the only stage 3 entry was the todo, so no stand-in remained to delete. |

## Docs

- The changed behavior is described in `parallel.md` (new subsection), write-content `SKILL.md` inputs, `extract-unit-specs.md`, `init-manifest.md`, `apply-change.md`, write-batch `SKILL.md` and the fixture `README.md`. All match the code: the `rewrite` signature, `sibling_heroes`, the top-level `rewrite` mark and `prep_run`.
- The other docs that name `batch-lane.ts create` (`compute-template-batches.md`, `page-planner.md`, `variant-planner.md`, `compute-content-batch-assignments.md`) are still true, because create is unchanged.
- No `AREA.md` is in the diff.

## Fixes

None.

## Nits

- **F1: import cycle.** `batch-size-fit.ts` requires `dev-build-astro/scripts/extract-template-family.ts`, which imports `_shared/scripts/family-membership.ts`, which imports `batch-size-fit.ts`.
  - Concern: a future top-level use of `loadWriterManifest` or `fileExists` in either module would read a half-loaded binding.
  - Why deferred: today it works. The CLI entry probe passes and `selftest` is green, and both uses are inside functions.
  - Promotion evidence: a real `batch-lane` or extractor run failing with an undefined binding from the cycle.
- **F2: `parseSections` signature not type-checked.** The typed `require` in `batch-size-fit.ts` hides signature drift from `hooks:typecheck` (TS7016 workaround, same precedent as `context-delivery.ts`).
  - Why deferred: `batch-lane-rewrite.test.ts` case 5 calls it for real and would fail on drift.
  - Promotion evidence: a `parseSections` signature change that passes the tests.
- **F3: no halt code for a missing manifest.** In `init-manifest.md` rewrite mode, a missing manifest says "stop and report" without a `HALT:` code, unlike the other two rewrite refusals.
  - Why deferred: this is prompt text that is not run live (N7), and the stop is still stated.
  - Promotion evidence: a rewrite prep run on a site without a manifest that continues past it.
- **F4: duplicate section marker exits the process.** `parseSections` calls `halt()`, which runs `process.exit(1)`. A sibling page with a duplicate section marker would make `batch-lane rewrite` exit with `HALT: INVALID_INPUT` and not with the lane's own `fail()` format.
  - Why deferred: items are built before `emitHandoffs`, so nothing is published. The refusal is still loud.
  - Promotion evidence: a real writer page with a duplicate section marker that reaches a rewrite.

## Operator actions

None.
