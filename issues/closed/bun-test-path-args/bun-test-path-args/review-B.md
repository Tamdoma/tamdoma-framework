# Review B: bun-test-path-args

Date: 2026-11-18. Phase: check.review. Verdict: ready.

Base: `9797fd04e6237032acaa96e59994cd2f74b3a430`.
Reviewed head: `923544e1d96c3d1260909c6985cded90c8386a74`.
Reviewed tree: `95d3cb2cba165796fae949600ca61a5c414f2cd6`.

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The seven-file diff implements the brief and plan. In `expandScriptFiles`, refusal occurs on each raw argument before normalization, ignore filtering or tree expansion, so a bare hidden path cannot be counted as covered. The error includes the script name and offending argument. Existing `coreCoverage` callers propagate that error. The fixture exercises mixed arguments, a later-position argument, a flag preceding the argument, and the accepted `./` form. Existing real-tree coverage tests and the new real-manifest loop pass.

The six instruction edits only insert `./`. The three recording READMEs and two recording `meta.json` proof fields remain unchanged. The exempt quickref file changed on main before this leaf's refreshed base and is untouched by this diff. No package script, runner configuration, existing assertion or fixture expectation was removed, filtered or disabled. No AREA.md file changed. The lesson file is unchanged, as the design requires.

Read the behavior documentation in `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/guides/testing.md`, the two edited replay READMEs, and `docs/reference-index.md`. The documented runnable commands now use explicit relative paths. No other documented behavior changed.

## Verification evidence

Read the following saved output with `akrogon log`:

- `check criterion-1-red: 1 implementation/check-criterion-1-red-1795000297731-2718533.log`: 30 pass, 1 fail. The new refusal case failed because expansion returned both files instead of throwing. The realistic source is the Bun 1.4.4 mixed-command behavior recorded in readiness and the fork record, also specified directly by brief criterion 1.
- `check criterion-1-proof: 0 implementation/check-criterion-1-proof-1795000700559-2948158.log`: the planned `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` completed with 31 pass, 0 fail. This run follows the final changes to the test and its expansion helper.
- `check criterion-2-grep: 0 implementation/check-criterion-2-grep-1795000700505-2948160.log`: five remaining matches, all exempt. They are `client-voice-spine/review/satellite/meta.json:74`, `client-voice-spine/satellite-write/recording/meta.json:58`, and the `unit-outcome/rendered-review/{distinct-15,nav-wrap,stub}/recording/README.md` replay lines. All paths are under `.claude/hooks/tests/fixtures/`. A current source search confirms those matches and the six corrected instructions.
- `check cheap: 0 implementation/check-cheap-1795000726836-2951238.log`: configured cheap lane completed successfully under `akrogon verify`, with setup exit 0. Receipt `840d7bcc-01dc-465d-b4b7-1f4575f2e8bc` in `issues/verify-runs.jsonl` records head `61aaeada2572915392a9b4d25a6d0a0ea5647dae`, the reviewed tree above, and the configured `bun run framework:verify:cheap` command.

The final citation-only commit changes no files: `git diff --quiet 61aaeada2572915392a9b4d25a6d0a0ea5647dae HEAD` succeeds and both commits have the same tree. The saved green proofs therefore remain current. No proof-command correction was made. No check rerun was needed. `git diff --check` passes and the worktree is clean.

Readiness has `grants: []` and `retained: []`. The implementation check logs correspond to the leaf's timing entries. No paid or live proof launches, unexplained covered activity, cleanup obligation or count-bound concern was found. This review launched no covered operation.

## Test-Change trailers

Target is the refreshed base above. These are all `Test-Change:` trailers in `<target>..HEAD`, grouped by commit. Each changed path is matched by the rule in akrogon's `src/test-files.ts`.

`5d09c678d02ff057e2f11c04e4af51a9276140bb`:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts bun-test-path-args criterion 1 plan: adds the committed red case for the bare-dot refusal and the ./ good case
```

`02b7fed544f44ea81655dd969c8cdffe2729aa02`:

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts bun-test-path-args plan unit 1: adds the bare-dot-arg refusal to expandScriptFiles; no test or expectation changed
```

`61aaeada2572915392a9b4d25a6d0a0ea5647dae`:

```text
Test-Change: .claude/hooks/tests/satellite-review-spine.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
Test-Change: .claude/skills/arch-define-entity/test/business-name.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
Test-Change: .claude/workflow/scripts/check-unit-outcome-proof.test.ts bun-test-path-args plan unit 2: adds ./ to the Run: comment; no test logic or expectation changed
```

`923544e1d96c3d1260909c6985cded90c8386a74`:

```text
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/extraction-review/README.md bun-test-path-args plan unit 2: adds ./ to the replay instruction line; no test logic or expectation changed
Test-Change: .claude/hooks/tests/fixtures/unit-outcome/satellite-update/README.md bun-test-path-args plan unit 2: adds ./ to the replay instruction line; no test logic or expectation changed
```

All citations agree with their diffs and the cited brief/plan outcomes. The last two trailers supply the fixture-path citations for the preceding instruction commit without altering its tree. No existing test expectation changed.
