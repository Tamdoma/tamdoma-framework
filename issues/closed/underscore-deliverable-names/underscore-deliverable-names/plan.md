# Plan: underscore-deliverable-names

Base: `7556d9d9b` (worktree `/home/ivan/.akrogon/worktrees/framework/underscore-deliverable-names`). Route: serial-solo (one unit, one wave). A implements with no workers.

## Read first

- `.claude/hooks/validation/validate-spec-path.ts:105-113` workspace deliverable pattern in `buildWorkspaceOutputPatterns`
- `.claude/hooks/validation/validate-spec-path.ts:561-610` `decideSpecPath`: the `..` refusal runs before any pattern match, then pattern match, then `protectedCoreViolation` ("Malformed structured deliverables path")
- `.claude/hooks/tests/validate-spec-path.test.ts:174-190` existing traversal test, harness setup at 33-141
- `docs/reference-index.md` → `.claude/hooks/AREA.md` (hooks area; no spec-path lane doc there)
- `learnings/LESSONS.md:79,176` spec-path refusals of valid writes (context only; neither is stopped by this leaf)

## Decisions

- D1. Apply the #735 diff verbatim: the third capture of the workspace deliverable pattern becomes `(_?[a-z0-9-]+)`. No other pattern changes. Category (root) and shared deliverable patterns stay as they are (design exclusion).
- D2. Answer to "Open for the plan: any other reader of the workspace pattern list that relies on a name never starting with `_`". None relies on it. Readers traced:
  - `validateSpecPath` (PreToolUse via `.claude/hooks/index.ts:29`) and `decideSpecPath`: the target behavior.
  - `validate-write-lane-reachability.ts:230-241` uses only `.allowed`. A `_` name moves from refused to allowed, which is the intended change.
  - `validate-handoff-schema.ts:331` tests `specPathFamily(...) !== 'context'`. A `_` deliverable path moves from `null` to `'deliverables'`, both `!== 'context'`, so the result is unchanged.
  - `batch-lane.ts:82-84` tests `specPathFamily(...) === 'logs'`. The changed pattern is family `deliverables`, so the logs check is unchanged.
  - Later patterns in `buildWorkspaceOutputPatterns` (per-page, manifest) also use `[a-z0-9-]+` segments, so no `_` path that matched a later, more specific pattern before now matches the generic one first. Pattern order is unchanged.
- D3. Proof boundary: `validateSpecPath`, the function the PreToolUse hook calls, through the existing owner test file with its temp project root and active `website` workspace. Same boundary as the existing traversal test.
- D4. Model choice: none. The path rule has one right answer (#735 lock). The finalize names are the recorded output of the reported run (handoff 0889dd04) replayed through the hook. No model-facing input changes, so no re-record and no paid run.

## Wave 1 (serial-solo)

- U1. Owns `.claude/hooks/validation/validate-spec-path.ts` (D1) and the new case in `.claude/hooks/tests/validate-spec-path.test.ts` (committed at planning). No shared test resource. No prerequisite.

Docs: no agent or human doc is affected. The `displayPattern` `[name][.ext|/path]` stays accurate and no doc lists the name charset.

## Criteria and proofs

Test: `.claude/hooks/tests/validate-spec-path.test.ts` › `workspace-state-scoping > mockups finalize underscore-named notes pass spec-path validation and traversal stays blocked`.

Command: `akrogon run-check --name <label> -- bun test --isolate ./.claude/hooks/tests/validate-spec-path.test.ts -t "underscore-named"`. Size: seconds. Rerun trigger: any edit to `validate-spec-path.ts` or this test file.

### Criterion 1: finalize names pass under flat `mockups/` and `mockups/<project>/`

- Boundary: `validateSpecPath(path)` with root state `workspace: website`.
- Before: `.spec/workspaces/website/deliverables/design/mockups/_variant-notes.md` → `allowed: false`, "BLOCKED: Malformed structured deliverables path". After: `allowed: true`, message `Valid workspace deliverable path` for `_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml` and `_variant-review/summary.json` in both `mockups/` and `mockups/acme-dental/`.
- Product failure caught: mockups-finalize ends PARTIAL because the PreToolUse hook refuses its notes writes.
- Asserting the exact `Valid workspace deliverable path` message excludes the unmatched-path allow (`Allowed unmatched .spec/ path` with advisory). Only a real lane match passes.
- Conditions checked: "no spec-path refusal" for every recorded name in both dirs. D1 can break it only by a regex that misses one name shape (`.ext` or `/path` suffix). The case loops all four names, which cover both suffix forms, in both dirs.
- Red on base: `check c1-red-main: 1 .../implementation/check-c1-red-main-1795096197513-4106286.log`. Output: `error: .spec/workspaces/website/deliverables/design/mockups/_variant-notes.md should validate, got: BLOCKED: Malformed structured deliverables path: ...` `Expected: true Received: false`.

### Criterion 2: `..` in such a path stays refused "Path traversal"

- Boundary: same. Path `.spec/workspaces/website/deliverables/design/mockups/_variant-review/../../../orchestrator/state.md`.
- Before and after: `allowed: false`, message contains `Path traversal segment`.
- Product failure caught: the widened name pattern lets an underscore path escape `deliverables/` into a protected lane.
- Condition checked: refused, not allowed, between widening and use. Traced reason D1 cannot break it: `decideSpecPath` returns the traversal refusal at `validate-spec-path.ts:562-567` before the pattern loop. The case still guards it.
- Red by deliberate break (D1 applied plus the `..` check disabled with `if (false && ...)`, both discarded with `git checkout -- .claude/hooks/validation/validate-spec-path.ts`): `check c2-red-break: 1 .../implementation/check-c2-red-break-1795096204378-4106935.log`. Output: `error: underscore deliverable traversal path should be blocked` `Expected: false Received: true`. The same run passed every criterion 1 assertion under D1, so the test goes green with D1 alone.

## Verification at implement

1. Apply D1.
2. `akrogon run-check --name c12-green -- bun test --isolate ./.claude/hooks/tests/validate-spec-path.test.ts` (whole owner file, so existing cases stay green).
3. `akrogon run-check --name typecheck -- bun run hooks:typecheck`.

No `merge_checks` or whole-suite requirement is added. Repo `checks` is empty.

## Credentials and grants

No credential is named. `akrogon status` shows no `Missing:` lines. No grant is used and no paid or live operation runs.

## Notes

- Brief and design agree. No conflict.
- Planning setup: the worktree had no `node_modules`. The configured `setup` (`bun install --frozen-lockfile --backend=copyfile`) was run before the red run. The first attempt failed on `Cannot find package 'js-yaml'` (`check-c1-red-main-1795096194145-4105852.log`), a missing install, not a product cause.
