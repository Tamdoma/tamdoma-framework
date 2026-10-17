# Plan: formspark-proof-upload-field

Debate: off. Synthesized from brief.md and design.md only.

## Decisions

- **D1** — `FormKeyExpect` (`run-formspark-build-wiring-proof.ts:235`) gains `file_upload_field?: string`. Optional, so every existing `CASES` row and every existing call site (`verdictCase` specs, test fixtures) compiles and behaves unchanged.
- **D2** — Failure prefix: `upload-field-mismatch`, following the file's own `<kind>-mismatch: <key> expected <x>, got <y>` pattern (`form-id-mismatch` at :269, `owner-mismatch` at :273). Resolves the design's "Open for the plan". The "got" side is the entry's raw value stringified: an absent field prints `got undefined`, a wrong one prints `got <written>`. Both name the key, the expected name and the written value.
- **D3** — Placement: inside `verifyFormKeys`'s existing per-entry loop, after the routes check, gated on `expect.file_upload_field !== undefined`. When a case does not set it, zero new work — every existing case and verdict is byte-identical.
- **D4** — Test shape: two new tests in the existing `verifyFormKeys` block of the test file plus one fixture derived from `FORM_KEYS_YAML` by string replace (adds `file_upload_field: crtezi`). No new fixture plumbing, no CASES edits, no new files.

## Read-first

- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:235-284` — `FormKeyExpect` and `verifyFormKeys`; the only production surface.
- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts:169-226` — the `verifyFormKeys` block where the new tests sit.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — criterion commands must keep the `./` path prefix or `bun test` name-filters and runs nothing.

## Interfaces

- `verifyFormKeys(text: string, expected: FormKeyExpect[]): FormKeysCheck` — signature unchanged; the return shape is unchanged.
- `FormKeyExpect.file_upload_field?: string` — the only added member.

## Checklist

Serial-solo: one unit, implemented by A.

### Wave 1 — U1: attachment-field assertion

- `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` — committed red at a4937af2 (test-only commit, `Test-Change` trailer).
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — add `file_upload_field?: string` to `FormKeyExpect` (:235); add the gated equality check inside the `verifyFormKeys` per-entry loop.

No shared test resource. No prerequisite units.

## Criterion proofs

| # | Criterion | Proof | Size | Rerun trigger |
|---|-----------|-------|------|---------------|
| 1 | A row carrying the expected `file_upload_field` passes | Test `verifyFormKeys passes a row carrying the expected file_upload_field` via `akrogon run-check --name formspark-proof-upload-field-criteria -- bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` | seconds | any edit to `verifyFormKeys` or the test file |
| 2 | Absent and different fields each fail naming key + both values | Test `verifyFormKeys fails when the expected file_upload_field is absent or different` (same command) | seconds | same |
| 3 | Existing tests pass unchanged, no `CASES` row edited | Same run (23 pre-existing tests green) plus `git --no-pager diff origin/main...HEAD -- .claude/workflow/scripts/run-formspark-build-wiring-proof.ts` showing zero edits to `CASES`/`caseSpec`/`readFormKeys`/`verdictCase` | seconds | same |

### Pre-implementation observations

- Criterion 2 test: **red** — `expect(missing.pass).toBe(false)` received `true`; the helper ignores `file_upload_field` today. Failure output recorded from the `akrogon run-check` run above: `(fail) verifyFormKeys fails when the expected file_upload_field is absent or different`.
- Criterion 1 test: green pre-implementation by construction — a helper that ignores unknown keys trivially accepts a row carrying them; the assertion becomes load-bearing only once D3 lands. Flagged here rather than weakened with a fabricated red.

## Doc impact

No agent or human doc affected. The runner's header comment already describes the form-keys entry assertion generically; no doc names `verifyFormKeys` or `FormKeyExpect` (grep over `.claude/`, `docs/`, `issues/`).

## Notes for review

None — brief and design agree; the design's only open question (failure prefix) is resolved as D2.
