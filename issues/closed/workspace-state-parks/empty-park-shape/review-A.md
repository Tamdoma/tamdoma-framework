# Review A: empty-park-shape

Base: `247b6640fd6f451674a077d95c322cecfb74ac40` · Reviewed head: `cedd61b11` (1 commit, 9 files, +271/−52)

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`: 64 pass, 0 fail.
- `AKROGON_BASE=247b664… bun run hooks:parity`: 36 pass, 0 fail.
- `bun run contracts:verify`: contracts: ok (pre-existing `outputs_written` warnings, unrelated).
- `bun run hooks:selftest`: 1462 pass, 0 fail.
- `bun run hooks:typecheck`: clean.
- Reproduction for F1: `validateYamlFrontmatter` on a 1.3.0 `empty` artifact carrying `next_phase_handoff_path: null` → `allowed: true`, `Frontmatter valid`.
- No AREA.md files in the diff; no area-path check required.
- `inputs.variants` mechanism verified live: `variantConditionMatches`/`activeVariantInputs` in `validate-handoff-schema.ts` gate `next_phase_handoff_path` on `parked_handoff_role` as designed (D5).
- Grounding index `docs/reference-index.md` has no resume-state pointers; nothing stale.

## Findings

### Fix

**F1 — `forbidden_when` treats `null` as absent; D2 specifies it counts as present.** In `validate-yaml-frontmatter.ts` the `forbidden_when` guard requires `value !== null`, so a 1.3.0 artifact with `parked_handoff_role: empty` and `next_phase_handoff_path: null` (or `next_phase_handoff_digest: null`) passes schema validation — verified live (`allowed: true`). Plan D2 states `null` counts as present for `forbidden_when`, and done-criterion 2 forbids an `empty` fixture carrying a path or digest; an explicit `null` is a declared field the contract forbids. No downstream check catches it: `empty` skips the parked predicates, and `asParkedResumeState` returns null on `null` fields so the reentry guard stays inert. Fix is one token: drop `value !== null` from the `forbidden_when` condition so `null` triggers the forbidden error. A test pinning `null`-under-`empty` rejection would close the hole permanently.

### Nits

**N1 — `required_unless` message renders an absent ref as `"absent"`.** `Missing required field: next_phase_handoff_path (parked_handoff_role: "absent")` reads like a literal value. Functional and unambiguous enough; cosmetic only.

## Notes for the record

- `parked_handoff_shape` failure is unreachable in practice (schema rejects missing path/digest first); plan discloses this as intentional narrowing/fail-closed depth. Not a finding.
- `startup.md` and `kit/quickref.md` edits exceed the design's owned-surfaces list; both remove claims that become false under `empty` (unconditional path/digest verification, halt-on-no-candidate tree). Correct per the sibling-doc-claim lesson; flagged in plan.
- quickref decision tree routes "no candidate" to `parked_handoff_role: empty` then re-asks the role question; slightly convoluted but consistent with SKILL.md Step 2 ordering.
- All three forced assertion edits from D8 are present and no other existing case changed; C3 holds.

## Verdict

**fix** — F1 is a broken contract against locked decision D2 and done-criterion 2; N1 non-blocking.

---

## Re-check after check.fix (head `cf97afa09`)

Repair diff inspected: `validate-yaml-frontmatter.ts` drops the `value !== null` guard on `forbidden_when`; new test `resume schema 1.3.0 rejects null handoff fields for the empty park shape` pins the rejection; SKILL.md Step 2.5 scoped to non-empty roles; `concepts.md`, `framework-overview.md`, `llm-context.md` updated to name 1.3.0 and the `empty` role.

- F1 confirmed fixed: live reproduction now returns `allowed: false` with `next_phase_handoff_path: must be absent when parked_handoff_role is "empty"`.
- `forbidden_when`/`required_unless` appear only in `resume-state.schema.yaml`; no blast radius on other schemas.
- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`: 65 pass, 0 fail. `hooks:parity`: 36 pass. `contracts:verify`: ok. `hooks:typecheck`: clean.
- No defect introduced by the repair. Doc edits stay within sibling-doc-claim scope.

**Re-check verdict: ready**

---

## Merge evidence (slot A)

- Rebased onto `origin/main` `aadfaff6f` (included `resume-gate-skill-lane` Skill-lane `validateResumeDispatch` call site); rebase clean, no conflicts. New head `684edc6c8`.
- Post-rebase checks: `hooks:parity` 36 pass 0 fail; `contracts:verify` ok (pre-existing warnings); `hooks:selftest` 1469 pass 0 fail; `hooks:typecheck` clean.
- Push `HEAD:main` fast-forward `aadfaff6f..684edc6c8`; `git merge-base --is-ancestor` confirms landed.
- `akrogon phase merged` printed `moved merged` — parent issue not complete, no broadcast.
