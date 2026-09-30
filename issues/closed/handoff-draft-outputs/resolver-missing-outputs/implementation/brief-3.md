# Brief 3: output parity tests + RESOLVED fixture repair

## 1. Goal

Implement plan D8-D11: 16-row output parity table, preserve/partial/non-existent tests, status tests, and explicit valid outputs in every prior RESOLVED-without-outputs fixture.

## 2. Acceptance criteria

1. `.claude/hooks/tests/handoff-resolver.test.ts` gains a 16-row table using `cast-draft-changelog` (artifact) and `dev-build-astro` (log) with `manifest: { required: [] }`. Rows per posture: no outputs; `outputs: {}`; only log; only dir; both; both `""`; only log + `work.items: ['u1']`; only log + `work.items: []`. Expected arrays are literals: artifact `[log,dir],[log,dir],[dir],[log],[],[log,dir],[dir],[dir]`; log `[log],[log],[],[log],[],[log],[dir],[]`. Each row asserts resolver missing output keys equal expected, field shape `{ status MISSING, source handoff_contract, verification_required false }`, one `provide_output` step per key with no `candidates`/`producer_skill`, and zero output `verification_actions`.
2. Same table asserts validator parity per row on a minimal direct handoff: no-outputs + non-empty expected contains `Missing outputs object (required for deterministic handoffs)`; otherwise non-empty expected contains the D3 per-key messages for each expected key; empty expected contains no `outputs.` or `work.items requires` error. Expected arrays are never computed by `getRequiredOutputKeys`.
3. Preserve tests: partial overlay keeps `log_path` verbatim and reports only `dir`; existing-handoff partial keeps `dir` verbatim and reports only `log`; both keys under `.spec/test/deliverables/does-not-exist-<slug>/` with `fileExists: () => false` still reports `RESOLVED` with byte-equal outputs.
4. Status tests: `required: []` + no outputs is `MISSING` with only output keys missing; ambiguous overlay `ia_path` + no outputs is `AMBIGUOUS` with input ambiguous and outputs missing. Invalid-path throw cases and CLI non-zero test unedited.
5. Every prior `RESOLVED` fixture in `handoff-resolver.test.ts` (single-file, directory, deliverable-backed, media skip, all page-assembly resolve, non-page-assembly, all project-binding resolve) plus `phase-advance-replays.test.ts` bind-trio carries explicit valid outputs (artifact: both keys; log: `log_path` only unless the test already asserts output values). Input, fidelity, and binding assertions stay byte-strict. `MISSING`/`AMBIGUOUS` tests unedited.
6. `bun test` on both touched test files passes.

## 3. Read-first

- Plan D8-D11 in `plan.md` under the leaf folder for exact rows and expectations
- `.claude/hooks/tests/handoff-resolver.test.ts:1-120` — `draftWithOutputPath`, `existsFromSet` helpers to reuse
- `.claude/hooks/infrastructure/handoff-resolver.ts:382-430,861-928` — field/step helpers and insertion order (landed by brief-1)
- `.claude/hooks/AREA.md` — run `bun test` from repo root with `./` prefix
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `.claude/hooks/tests/handoff-resolver.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`. No other paths. Prereqs: brief-1 must land (needs `getRequiredOutputKeys`, `handoff_contract`, resolver block). Consumes brief-1 message template and field shape unchanged.

Valid values: `log_path: '.spec/test/logs/path-policy.md'`, `deliverable_dir: '.spec/test/deliverables/'`. Work passes via `userOverlay.work`. Minimal validator handoff: `{ $schema: 'handoff-v1', id, skill, mode: 'direct', inputs: {}, outputs, work }`.

## 5. Do-not, reasons and exceptions

- Do not compute expected arrays with `getRequiredOutputKeys` — the parity test must keep independent expectations.
- Do not weaken input, fidelity, or binding assertions when adding outputs — criterion 7 requires equal strictness.
- Do not edit `MISSING`/`AMBIGUOUS` tests, source files, docs, or checksums — out of scope; resolver appends outputs last so those pass unchanged.
- Do not edit `validate-handoff-schema.test.ts` — plan requires zero edits there.
- A conflict with the plan returns as mismatch with evidence; exception is a revised brief from A.

Restated: literal expectations, strict old assertions, only the two test files; conflicts are mismatches.

## 6. Ordered steps

1. Write the 16-row table failing against current behavior, then confirm it passes on brief-1 code (criteria 1-2).
2. Add preserve/partial/non-existent tests (criterion 3) and status tests (criterion 4).
3. Add explicit outputs to every criterion-5 fixture without touching their assertions (criterion 5).
4. Run both test files (criterion 6).

Advisory size: 2 files, under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=7025ba6787cbb129d131ebc6fe745ae3f29ca93a bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test ./.claude/hooks/tests/handoff-resolver.test.ts
bun test ./.claude/hooks/tests/phase-advance-replays.test.ts
```

Run from the brief worktree root. Install deps there first with `bun install`.

## 8. Done-when, evidence and report

Criteria 1-6 hold; pasted outputs for both test files and parity/contracts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
