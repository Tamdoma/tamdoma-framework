# Brief 2: skill docs, runbooks, doc-assertion tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/empty-park-shape`

## 1. Goal

Document the three park shapes in the parking skill and runbooks, add the Step 3 self-validation with `INVALID_ARTIFACT`, move `next_phase_handoff_path` to a variant-gated input, and add the doc-assertion tests. Plan decisions D5-D8 in `../../plan.md`. Brief-1 has already landed the schema/validator/predicate changes and the code tests.

## 2. Acceptance criteria

1. `.claude/skills/admin-create-resume-state/SKILL.md` frontmatter: `next_phase_handoff_path` leaves `inputs.required` and becomes `inputs.variants` entry `- when: {parked_handoff_role: [armed_gate, reentry_reference]}` with its existing `type: path` entry under `required:`. `parked_handoff_role` description names all three roles.
2. Step 2: `empty` requires `next_phase_handoff_path` to be absent — a supplied path is `HALT: INVALID_HANDOFF`; `MISSING_NEXT_HANDOFF_CANDIDATE` stays for `armed_gate`/`reentry_reference`; the role list covers all three.
3. Step 3: `_schema_version: "1.3.0"`; `next_phase_handoff_path`/`next_phase_handoff_digest` listed as required only for non-empty roles and omitted for `empty`; new sentence: after writing, validate the artifact against `.claude/schemas/resume-state.schema.yaml` and halt `INVALID_ARTIFACT` on failure before returning `DONE`. Halt table gains `INVALID_ARTIFACT` (artifact written fails schema validation).
4. `kit/quickref.md`: decision tree gains the `empty` branch (no handoff candidate → `empty`, not `MISSING_NEXT_HANDOFF_CANDIDATE`); required-evidence list scopes path/digest to non-empty roles and names `empty` as a role.
5. `compact-boundary-resume.md`: park step 2 documents `empty` (nothing queued, no path/digest); resume step 4 scopes path/digest/role verification to non-empty roles.
6. `startup.md` step 4 (~line 157): same scoping clause — path/digest verification applies to non-empty roles; `empty` verifies artifact freshness and dispatch cue only.
7. New tests in `pretool-agent.test.ts` `resume-state-contract` block:
   - Feed `validateYamlFrontmatter` a 1.3.0 artifact missing `next_phase_dispatch_cue` → rejected; assert SKILL.md contains `INVALID_ARTIFACT` and Step 3 names the self-validation (assert a stable substring like `INVALID_ARTIFACT` near Step 3 or the halt table).
   - Assert SKILL.md and both runbooks (`compact-boundary-resume.md`, `startup.md`) name `empty` — mirror the existing `resume runbooks carry the complete re-grounding obligation` loop pattern.
8. The `parking skill authors accepted decision provenance artifacts` test (edited in brief-1 to expect `"1.3.0"`) now passes.

## 3. Read-first list

- `../../plan.md` decisions D5-D8.
- `.claude/skills/admin-create-resume-state/SKILL.md`, `kit/quickref.md`.
- `.claude/workflow/orchestrator/compact-boundary-resume.md`, `startup.md`.
- Variant pattern: `.claude/skills/dev-cf-pages-deploy/SKILL.md` lines ~20-40.
- Test file: `.claude/hooks/tests/pretool-agent.test.ts` (existing runbook test ~line 800).
- `~/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- `SKILL.md` — manifest variants, Step 2, Step 3, halt table.
- `kit/quickref.md` — decision tree + evidence list.
- `compact-boundary-resume.md` — steps 2 and 4.
- `startup.md` — step 4.
- `pretool-agent.test.ts` — new doc/validator tests only; do not touch brief-1's cases.

## 5. Do-not, reasons and exceptions

- Do not change predicate names, verdict strings, or code — brief-1 owns those.
- Do not edit `pretool-skill.ts` or any pretool hook — sibling leaf owns call sites.
- Keep wording minimal and consistent with existing doc voice; no new sections beyond what the criteria name.
- `startup.md` is a deliberate scope extension beyond the design's owned-surfaces list, already flagged in the plan — do not skip it; the runbook test loops both files.
- Mismatch → return evidence to B; exception is a revised brief from B.

Restated: exclusions protect sibling ownership and landed code; the only exception is a revised brief from B.

## 6. Ordered steps

1. SKILL.md manifest + Step 2 + Step 3 + halt table (criteria 1-3).
2. quickref.md (criterion 4).
3. Both runbooks (criteria 5-6).
4. New tests (criterion 7).
5. Run commands; repair within scope.

Advisory size: ~5 files, under 40 turns.

## 7. Commands

- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`
- `AKROGON_BASE=247b6640fd6f451674a077d95c322cecfb74ac40 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1-8 verified with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
