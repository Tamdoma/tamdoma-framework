# Brief 1: schema, validator, predicates, code tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/empty-park-shape`

## 1. Goal

Land the 1.3.0 `empty` park shape in the schema, the frontmatter validator, the freshness predicates, and the dispatch validator, with tests. Plan decisions D1-D4, D8 in `../../plan.md`.

## 2. Acceptance criteria

1. `resume-state.schema.yaml` is version `"1.3.0"`; `_schema_version.values` gains `"1.3.0"`; `parked_handoff_role.values` gains `"empty"`. `next_phase_handoff_path` and `next_phase_handoff_digest` leave `required_fields` and carry `required_unless: {field: parked_handoff_role, in: ["empty"]}` plus `forbidden_when: {field: parked_handoff_role, in: ["empty"]}` on their field rules. `next_phase_dispatch_cue` stays required.
2. `validate-yaml-frontmatter.ts` `validateFrontmatter` evaluates both new rule keys after the `required_fields` loop, for every schema (generic mechanism, not resume-state-specific):
   - `required_unless`: when the field is absent (`undefined` or `null`) and the referenced field's value is not in `in`, push `Missing required field: <field> (<ref-field>: "<actual-value-or-absent>")`.
   - `forbidden_when`: when the field's value is not `undefined` and not `null` and the referenced field's value is in `in`, push `<field>: must be absent when <ref-field> is "<matched-value>"`.
   - Malformed rule objects are ignored (repo-authored schema, not external input).
3. `freshness-predicates.ts`:
   - `ResumeStateFrontmatter.parked_handoff_role?: 'armed_gate' | 'reentry_reference' | 'empty'`; `next_phase_handoff_path?: string`; `next_phase_handoff_digest?: string`.
   - Export `ParkedResumeStateFrontmatter` (Omit + required `next_phase_handoff_path: string`, `next_phase_handoff_digest: string`) and `asParkedResumeState(s: ResumeStateFrontmatter): ParkedResumeStateFrontmatter | null` returning null when either field is not a string.
   - `evaluateResumeReadiness`: artifact, `prepared_at_fresh`, `last_green_verdicts_consistent` run for every role. When `parked_handoff_role !== 'empty'`, run `asParkedResumeState`; on null return `{ok:false, failed: fail('parked_handoff_shape', 'resume-state.md declares parked_handoff_role "<role>" without next_phase_handoff_path/next_phase_handoff_digest'), resumeState}`; otherwise run the four parked predicates (`parked_handoff_path`, `parked_handoff_digest`, `parked_handoff_role`, `last_green_verdicts_consistent` parked-phase check) against the narrowed value. Keep predicate names and existing verdict strings.
   - `predicateResumeStateArtifact` schema-failure message names the artifact: `resume-state.md at <resumeStatePath>: <schemaResult.message>`.
4. `validate-orchestrator-work.ts`: the `reentry_reference` secondary assertion narrows `readiness.resumeState` via `asParkedResumeState` (or inline presence check) so optional fields typecheck; behavior unchanged.
5. Tests in `.claude/hooks/tests/pretool-agent.test.ts` `resume-state-contract` block:
   - Extend `writeResumeState` options: `parkedHandoffRole` accepts `'empty'`; add an `emptyShape?: boolean` (or equivalent) that omits the `next_phase_handoff_path`/`next_phase_handoff_digest` lines.
   - New: 1.3.0 `empty` fixture (with `decisionsRegisterYaml: '[]'`) → `dispatchResult()` allowed AND `validateResumeDispatch(null)` allowed.
   - New: 1.3.0 `armed_gate` with digest line removed → `validateYamlFrontmatter` rejects; message contains `next_phase_handoff_digest` and `armed_gate`.
   - New: 1.3.0 `empty` with path present (and a second case with digest present) → rejects; message names the field and `empty`.
   - New: 1.3.0 `empty` dispatch-block message check — write `armed_gate` fixture missing digest, `dispatchResult()` blocked, message contains `resume-state.md` and `armed_gate`.
   - Forced edits only: `'[1.0.0, 1.1.0, 1.2.0]'` → `'[1.0.0, 1.1.0, 1.2.0, 1.3.0]'` (two tests); `resume schema rejects unsupported versions` uses `1.4.0`; `parking skill authors accepted decision provenance artifacts` asserts `_schema_version: "1.3.0"` (the SKILL.md edit lands in brief-2; this assertion will be red until then — leave it, note in report).
   - Do NOT add doc-assertion tests (brief-2 owns them).
6. All other existing tests keep their verdicts.

## 3. Read-first list

- `../../plan.md` decisions D1-D4, D8.
- The four source files and the test file named above.
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- `.claude/schemas/resume-state.schema.yaml` — D1 edits.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — D2 rule evaluation in `validateFrontmatter`. `SchemaFieldRules` gains optional `required_unless`/`forbidden_when` typed as `{field: string; in: string[]}` (add an interface).
- `.claude/hooks/validation/freshness-predicates.ts` — D3 type changes, guard, branch in `evaluateResumeReadiness`, artifact-path prefix in `predicateResumeStateArtifact`.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — import `asParkedResumeState`, narrow before `matchesParkedReentryHandoff`.
- `.claude/hooks/tests/pretool-agent.test.ts` — fixture helper + new/forced tests.

## 5. Do-not, reasons and exceptions

- No `archive` field — retention leaf owns it.
- No pretool hook edits — sibling leaf owns call sites.
- No changes to `parked_handoff_role` predicate verdict strings or predicate names — existing tests pin them.
- Do not weaken or rewrite existing test cases beyond the listed forced edits.
- Do not add the doc-assertion tests — brief-2 owns them.
- If a plan detail conflicts with live code, return a mismatch with evidence instead of improvising; exception is a revised brief from B.

Restated: exclusions exist to keep sibling ownership and pinned verdicts intact; the only exception is a revised brief from B.

## 6. Ordered steps

1. Schema edits (criterion 1).
2. Validator rule evaluation (criterion 2).
3. Predicates + orchestrator-work (criteria 3-4).
4. Test helper extension, then new tests, then forced edits (criterion 5-6). Write tests, watch new ones fail against unedited source if you reorder, or land code first and confirm green — either is fine since red evidence for schema behavior is inherent in the new-case design.
5. Run commands below; repair within this brief's scope.

Advisory size: ~5 files, under 60 turns.

## 7. Commands

- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`
- `AKROGON_BASE=247b6640fd6f451674a077d95c322cecfb74ac40 bun run hooks:parity && bun run contracts:verify`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Criteria 1-6 verified with pasted output. The `parking skill authors accepted decision provenance artifacts` test may remain red until brief-2 lands the SKILL.md edit — report it explicitly as expected-red if so.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
