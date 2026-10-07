# Brief U2: #173 — repo-relative outputs.deliverable_dir must pass output parity

## 1. Goal

Normalize `outputs.deliverable_dir` through `normalizeDeclaredOutputPath` before it is compared against declared subroutine outputs in `.claude/hooks/validation/validate-handoff-schema.ts`, so a repo-relative `deliverable_dir` passes output parity exactly as the leading-slash form does. Plan decisions: D2. Done-criterion: brief criterion 2.

## 2. Numbered acceptance criteria

1. A test in `.claude/hooks/tests/validate-handoff-schema.test.ts` exercises handoff output-parity validation (the `output-parity-mismatch` check, around the existing parity fixtures near line 3140+) with `outputs.deliverable_dir: .spec/workspaces/<ws>/deliverables/development/` (repo-relative, no leading slash) where declared `outputs_written` paths carry the leading-slash form, and asserts no `output-parity-mismatch` error. Fails at HEAD, passes after the fix.
2. The same test setup with a `deliverable_dir` that does not cover the declared outputs still produces `output-parity-mismatch`. (Negative control; may live in the same test or reuse an existing one.)
3. Existing handoff-schema tests keep passing unchanged.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — parity block ~lines 280-335 (`deliverableDir` at ~:306, `outputPathSatisfiesDeclaredPath` call at ~:320, error at ~:330) and `resolveInPhaseInputProvenance` ~lines 353-388 where `deliverableDir` is captured again.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `normalizeDeclaredOutputPath` (:79-81), `outputPathSatisfiesDeclaredPath`, `declaredOutputShape`.
- `.claude/skills/_shared/libraries/repo-paths/index.ts` — `normalizePath` (:79-84): trims quotes/backslashes only; does NOT strip a leading `/`, which is the root cause.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — parity subroutine fixture scaffolding ~lines 3140-3320 (`paritySubroutinePath`, `outputs_written` fixture writers) and the workspace seeding pattern (`seedWebsiteWorkspace`); copy the nearest existing parity test.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Root cause: `deliverableDir` is compared raw while declared candidates are compared canonicalized. `normalizeDeclaredOutputPath` on a leading-slash declared path keeps `/.spec/...`; a repo-relative `deliverable_dir` gives `.spec/...` — never equal.

Minimal fix: canonicalize `deliverableDir` with `normalizeDeclaredOutputPath` before passing it to `outputPathSatisfiesDeclaredPath`. To make the comparison symmetric, strip the leading slash on the declared side the same way — the cleanest single-point fix is to normalize both operands to the repo-relative form inside the comparison, i.e. at the parity call site compare `normalizeDeclaredOutputPath(deliverableDir).replace(/^\/+/, '')` against `normalizeDeclaredOutputPath(candidate.substitutedPath).replace(/^\/+/, '')` or equivalent — apply the same normalization both places `deliverableDir` feeds `outputPathSatisfiesDeclaredPath` (the parity filter ~:320 and `resolveInPhaseInputProvenance`'s captured `deliverableDir` at ~:360-382 if that value feeds the same comparison). Prefer the smallest diff that makes both sides canonical; reusing `candidate.normalizedPath` (already normalized) is likely the lazy-correct choice — check what each site passes today and keep it consistent.

Owned paths: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`. No shared test resource. No prerequisite units.

## 5. Do-not, reasons and exceptions

- Do not edit `normalizePath` in `repo-paths` or `subroutine-registry.ts` — shared helpers whose other callers depend on current shape; the defect is the unnormalized operand at the comparison site. Exception: a revised brief from A.
- Do not change `output-parity-mismatch` message text or the context-family skip (`specPathFamily(...) !== 'context'`).
- Do not touch `resolveInPhaseInputProvenance`'s `keys`/`consideredOutputs` logic — only the `deliverableDir` normalization if that field feeds the same comparison.
- Do not alter existing assertions or fixtures. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface.

Restating: the exclusions keep the diff to the comparison boundary; any scope change beyond that needs a revised brief from A.

## 6. Ordered steps

1. Write the failing test (criterion 1) plus the negative control (criterion 2) in `validate-handoff-schema.test.ts` using the existing parity fixture scaffolding. Confirm red at HEAD.
2. Make the minimal normalization edit at the comparison site(s) in `validate-handoff-schema.ts`.
3. Re-run the file; green with no regressions.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```sh
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the repo-relative `deliverable_dir` parity test and the uncovered-directory negative pass, all other tests in the file pass, and `hooks:parity` plus `contracts:verify` are green. Commit only your chunk in one commit ending with:

```
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added repo-relative deliverable_dir parity case; no existing expectation changed
```

Return the commit ID and paste red (before) and green (after) outputs.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
