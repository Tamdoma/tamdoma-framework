# Implementation brief: empty-park-shape

## 1. Goal

Make a park with nothing queued a first-class shape: schema 1.3.0 adds `empty` to `parked_handoff_role`, `next_phase_handoff_path`/`next_phase_handoff_digest` become required only for `armed_gate`/`reentry_reference` and forbidden for `empty`, the readiness predicates skip parked-handoff checks for `empty`, the parking skill accepts an absent path for `empty` and self-validates its artifact, and runbooks document the three shapes. Plan decisions D1-D8 in `../plan.md`.

## 2. Acceptance criteria

1. A 1.3.0 fixture with `parked_handoff_role: empty`, no path, no digest passes `evaluateResumeReadiness`/`validateResumeDispatch` and allows dispatch of a fresh handoff.
2. A 1.3.0 `armed_gate` fixture without digest fails schema validation; an `empty` fixture with a path or digest fails schema validation.
3. Every existing 1.0.0/1.1.0/1.2.0 test case keeps its verdict; only the three forced assertion edits (version list strings, unsupported-version value, skill `_schema_version` pin).
4. Missing digest under a non-empty role blocks with a message naming `resume-state.md` and the role; malformed/unreadable/digest-mismatch cases stay green.
5. `validateYamlFrontmatter` rejects a 1.3.0 artifact missing `next_phase_dispatch_cue`; SKILL.md Step 3 names the self-validation and the halt table contains `INVALID_ARTIFACT`; SKILL.md and both runbooks name `empty`.
6. Schema `_schema_version` enum includes 1.3.0 (the predicates consume this same list via `validateYamlFrontmatter`).
7. `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0.

## 3. Read-first list

- `plan.md` (this leaf) — D1-D8 with exact semantics.
- `.claude/schemas/resume-state.schema.yaml`, `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/hooks/validation/freshness-predicates.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/tests/pretool-agent.test.ts`, `.claude/skills/admin-create-resume-state/SKILL.md` + `kit/quickref.md`, `.claude/workflow/orchestrator/compact-boundary-resume.md`, `.claude/workflow/orchestrator/startup.md`.
- Pattern to copy: `inputs.variants` usage in `.claude/skills/dev-cf-pages-deploy/SKILL.md` (lines ~20-40).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Units

- `brief-1.md`: schema + validator + predicates + orchestrator-work + all non-doc tests in `pretool-agent.test.ts` (criteria 1-4, 6).
- `brief-2.md`: SKILL.md manifest/steps/halt table, kit quickref, both runbooks, doc-assertion tests (criterion 5).

## 5. Do-not

- No `archive` field (resume-state-retention owns it on top of 1.3.0).
- No pretool hook changes (resume-gate-skill-lane owns the pretool-skill.ts call site).
- No narrowing of the embargo; no nullable-fields-without-role design (foreclosed).
- Do not change existing test verdicts beyond the three forced edits.
- Mismatch → return evidence to B, do not improvise scope.

## 6. Order

brief-1 then brief-2, sequential in this worktree.

## 7. Commands

- Changed tests: `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` plus configured `AKROGON_BASE=247b6640fd6f451674a077d95c322cecfb74ac40 bun run hooks:parity && bun run contracts:verify`.
- B runs `bun run hooks:selftest` and `bun run hooks:typecheck` after the last unit.

## 8. Done-when

All criteria verified with pasted command output; code committed on the leaf branch; report filled.

Changed files and reasons: `.claude/schemas/resume-state.schema.yaml` (1.3.0, `empty` role, conditional path/digest rules); `.claude/hooks/validation/validate-yaml-frontmatter.ts` (generic `required_unless`/`forbidden_when` evaluation); `.claude/hooks/validation/freshness-predicates.ts` (optional path/digest, `ParkedResumeStateFrontmatter` + `asParkedResumeState`, role branch in `evaluateResumeReadiness`, artifact-named schema failures); `.claude/hooks/validation/validate-orchestrator-work.ts` (narrowed reentry assertion); `.claude/skills/admin-create-resume-state/SKILL.md` (variant-gated input, three-role Step 2, 1.3.0 + self-validation Step 3, `INVALID_ARTIFACT` halt); `kit/quickref.md` (empty branch); `compact-boundary-resume.md` and `startup.md` (empty shape + scoped verification); `.claude/hooks/tests/pretool-agent.test.ts` (7 new tests, 3 forced assertion edits).
Tests run: `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` 64 pass 0 fail; `bun run hooks:selftest` 1462 pass 0 fail; `AKROGON_BASE=247b6640fd6f451674a077d95c322cecfb74ac40 bun run hooks:parity` 36 pass 0 fail; `bun run contracts:verify` contracts: ok (pre-existing warnings); `bun run hooks:typecheck` clean.
Known limitations: `parked_handoff_shape` failure is unreachable in practice (schema rejects missing path/digest first); kept for narrowing and fail-closed depth. `startup.md`/`kit/quickref.md` edits exceed the design's owned-surfaces list — flagged in plan for review.

Repair round 1 (`cf97afa0`, before `cedd61b1`): A-F1 `forbidden_when` now rejects explicit `null` (one-token condition drop + pinning test); B-F1 `llm-context.md`/`framework-overview.md`/`concepts.md` updated to schema 1.3.0 and the three-role contract; B-N2 SKILL.md Step 2 item 5 scoped to non-empty roles. Post-repair: owner file 65 pass 0 fail, selftest 1463 pass 0 fail, parity 36 pass, contracts ok, typecheck clean.
Unverified criteria: none
