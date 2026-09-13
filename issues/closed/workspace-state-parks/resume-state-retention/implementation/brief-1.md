# Sub-brief 1: schema, skill contract, runbook

## 1. Goal

Declarative surfaces for the archive sidecar (plan D1, D3–D6). No TypeScript changes.

## 2. Acceptance criteria

1. `resume-state.schema.yaml` has an optional `archive` field of `type: object`; `version` stays `1.3.0`; `_schema_version` enum unchanged.
2. `admin-create-resume-state/SKILL.md` Step 1 documents reading prior registers and resolving a declared `archive` pointer (missing/unreadable/unparseable archive → `HALT: INVALID_PRIOR_ARTIFACT`).
3. SKILL.md Step 3 documents the retirement rule exactly: verdict superseded by a later `verified_at` verdict for the same `phase`; authorization superseded by a later `authorized_at` entry with identical `authorization` text; open item retires when the park input marks it closed; decision retires only when `touches_boundary` is `false`. Never by age or park count. Prior archive entries carry forward. Archive written before the live artifact; live artifact pins `archive.path` + `archive.digest` (sha256 of archive bytes). Archive frontmatter: `_schema_version: "1.3.0"` + the four registers, no timestamps. `mini_blueprints_completed` stays live-only.
4. `produces:` gains `archive_path` with `output_path_pattern: "/.spec/workspaces/[workspace]/orchestrator/resume-state-archive.md"`.
5. Step 5 `## Verification Notes` reports retired-vs-live counts per register in addition to existing authority counts.
6. `compact-boundary-resume.md` resume step 5 gains a clause: re-grounding reads the live `resume-state.md` only; the archive is never consulted at resume. All existing pinned phrases preserved verbatim (see Do-not).
7. Existing tests still pass.

## 3. Read-first

- `issues/open/workspace-state-parks/resume-state-retention/plan.md` D1, D3–D6
- `.claude/schemas/resume-state.schema.yaml` (full file; note `required_unless`/`forbidden_when` precedent on handoff fields)
- `.claude/skills/admin-create-resume-state/SKILL.md` (Steps 0–5, halt table, `produces`)
- `.claude/workflow/orchestrator/compact-boundary-resume.md` (resume step 5)
- `.claude/hooks/tests/pretool-agent.test.ts` tests `parking skill authors accepted decision provenance artifacts`, `parking skill validates identity and role…`, `parking skill self-validates…`, `parking skill and resume runbooks name the empty park shape`, `resume runbooks carry the complete re-grounding obligation` — these pin verbatim phrases you must not break.
- `ponytail.md` in this skill folder

## 4. Change list and needed interfaces

- `.claude/schemas/resume-state.schema.yaml`: add under `fields:`:
  ```yaml
  archive:
    type: object
    description: "Optional pointer to the retired-register archive; path and digest enforced by the archive_digest readiness predicate"
  ```
- `.claude/skills/admin-create-resume-state/SKILL.md`: edits per criteria 2–5. Keep `_schema_version: "1.3.0"` line, `decisions_register` rules, `Do not launder carried decisions`, Step 2 pinned sentences, `INVALID_ARTIFACT` self-validation and halt table intact.
- `.claude/workflow/orchestrator/compact-boundary-resume.md`: step 5 clause per criterion 6. Preserve `` `touches_boundary` is `true` or absent ``, `the decision, the framework path consulted, and a `confirmed` or `rejected` verdict`, `A `rejected` verdict halts dependent dispatch`, `` `operator_authorizations_carried_forward` and `last_green_verdicts` `` verbatim.

## 5. Do-not, reasons and exceptions

- Do not bump schema version or touch the `_schema_version` enum — empty-park-shape owns 1.3.0.
- Do not add `path`/`digest` sub-rules to the schema — the validator has no nested-object rules; the predicate enforces shape (plan D1/D2).
- Do not edit `startup.md`, any `.ts` file, or `kit/quickref.md` — not owned surfaces.
- Do not weaken or rephrase pinned phrases listed above — contract tests assert them verbatim.
- Do not add retirement by age or park count — foreclosed by the operator decision.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: version bump, nested schema rules, unowned files, pinned-phrase edits and age/count retirement are all out; conflicts come back to B with evidence.

## 6. Ordered steps

1. Schema `archive` field (criterion 1). Run `bun test --isolate .claude/hooks/tests/pretool-agent.test.ts` — expect green (additive optional field).
2. SKILL.md `produces`, Step 1 note, Step 3 retirement procedure, Step 5 counts (criteria 2–5).
3. Runbook step 5 clause (criterion 6).
4. Re-run the changed-test command; all green.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```bash
bun test --isolate .claude/hooks/tests/pretool-agent.test.ts
AKROGON_BASE=684edc6c8d0e596f9cdedcc00133caf312300f56 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Schema validates existing fixtures; SKILL.md and runbook carry the new contract with pinned phrases intact; commands above exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
