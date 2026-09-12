# Brief 3: fixtures, tests, docs, posture cleanup (D6 tail, D10 tail, D12)

## 1. Goal

Bring every fixture, test, and doc to the slim contract; delete `handoff_output_mode` machinery. Plan D6 (posture tail), D10 (lens schema), D12, criterion 7/11/12 of the overall brief.

## 2. Acceptance criteria

1. `handoff_output_mode` frontmatter deleted from the 6 subroutine files (`dev-build-astro` batch×2 + finalize, `dev-lens-connector` doctor + verify-closures, `test-audit-technical-seo` whole-skill-setup — verify by grep). `validate-subroutine-output-posture.ts` and every caller/scan deleted.
2. The 7 JSON handoff fixtures carrying `subroutines` (4 under `dev-lens-connector/fixtures/handoffs/`, plus `design-pick-from-pool/test/fixtures/meta-create-skill-handoff.json`, `dev-anonymize-dom/data/meta-create-provenance.json`, and any others grep finds) updated to the new envelope.
3. `dev-lens-connector/data/lens-connector-handoff.schema.json`: seven `allOf` branches keyed on `subroutines` re-keyed onto a surviving field or dropped (connector handoffs are direct-mode; the route is always `default` — simplest correct move is making the input requirements unconditional or keyed on a required input).
4. Every test file referencing `subroutines`/`libraries`/`deliverable_path`/`handoff_output_mode`/`getCanonicalSubroutines` reworked (brief-2 flags: `verify-connector-fixtures.ts` still imports deleted `getCanonicalSubroutines`; `scan-skill-shape.ts` still requires `handoff.subroutines` mentions — both in scope here): distinguish "tested deleted machinery" (delete the case) from "tested surviving behavior via a deleted field" (rework onto `resolveRouteEntries`/new envelope). Known files: `test-handoff-schema-subroutine-contracts.ts`, `test-handoff-schema-conformance.ts`, `test-handoff-resolver.ts`, `test-parallel-execution-mandate.ts`, `test-integration-write-non-canonical.ts`, `test-blueprint-output-declarations.ts`, `test-blueprint-call-refs.ts`, `test-handoff-fixtures.ts`, `test-context-embed-top-level-subroutine.ts`, `test-library-injection*.ts`, `test-deliverable-verification-lifecycle.ts`, `test-declared-output-window.ts`, `test-phase-actor.ts`, `test-effective-phases.ts`, `test-handoff-extraction.ts`, `test-handoff-schema-{ownership,delta,verified-inputs,when-mode,blueprint-variant}.ts`, `test-validate-handoff-schema-invariants.ts`, `test-producer-consumer-bindings.ts`, `test-parallel-with-phase-flow.ts`, `test-phase-advancement.ts`, `test-enforcement-parity.ts` fixtures.
5. New coverage: each new error name (`handoff-subroutines-removed`, `handoff-libraries-removed`, `handoff-deliverable-path-removed`, `phase-route-unknown`, `phase-scope-mismatch`, `skill-not-allowed-in-phase`, `phase-not-in-blueprint`, `output-parity-mismatch`), removed rules absent, log-only skill needs only `log_path`, F18 two-file subroutine parity, dir creation in `pretool-skill`, preflight script exit codes.
6. `.claude/workflow/orchestrator/handoff-schema.md` rewritten to the slim envelope: drop `subroutines`/`libraries`/`deliverable_path`/`handoff_output_mode`/`run_path` sections; document route resolution (`phase.route ?? 'default'` → `skill.routes`), new error names, dir creation, preflight script.
7. `.claude/hooks/AREA.md` and `.claude/workflow/AREA.md` updated if their entries reference removed machinery (keep ≤40 lines, sections: Commands, Key files, Non-obvious patterns, See also).

## 3. Read-first list

- `../plan.md`, `brief-1.md`/`brief-2.md` reports (final error names and resolver signature)
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` (largest rework)
- `.claude/hooks/tests/harness/` (spec-sandbox-preload, run-hook)
- `.claude/workflow/orchestrator/handoff-schema.md`
- ponytail.md in the implement-issue skill folder

## 4. Change list and needed interfaces

Final validator error names and `resolveRouteEntries` signature come from briefs 1–2 output — read the landed code, not the plan text, where they differ.

## 5. Do-not

- Do not edit validator/hook/rule source — if a test failure needs a source change, return a mismatch with the failing output.
- Do not convert blueprint `subroutines:` lists (blueprint-phase-split).
- Do not weaken assertions to make tests pass; rework onto the new contract.
- Mismatch → return evidence to B.

Reasons: source is frozen after brief-2; tests must prove it, not bend it. Exception: revised brief from B.

## 6. Ordered steps

1. `handoff_output_mode` frontmatter + `validate-subroutine-output-posture.ts` deletion. Criterion 1.
2. JSON fixtures + lens schema. Criteria 2–3.
3. Test rewrites file by file; run each touched test as you go (`bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts <file>`). Criterion 4.
4. New coverage tests. Criterion 5.
5. `handoff-schema.md` + AREA.md updates. Criteria 6–7.

Advisory size: ~35 files, under 90 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=a0a87fb8f3b5ea84efe91636503cd30ae62b98de`. Plus per-file: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/<file>`.

## 8. Done-when, evidence and report

Criteria 1–7 verified; every touched test file green individually; parity + contracts green. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
