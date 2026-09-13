# Review B: empty-park-shape

Base: `247b6640fd6f451674a077d95c322cecfb74ac40`
Reviewed head: `cedd61b1` (branch `empty-park-shape`)

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts` — 64 pass, 0 fail (worker-reported, spot-checked in diff).
- `bun run hooks:selftest` — 1462 pass, 0 fail (B-ran).
- `AKROGON_BASE=247b6640… bun run hooks:parity` — 36 pass, 0 fail (B-ran).
- `bun run contracts:verify` — contracts: ok, pre-existing warnings only (B-ran).
- `bun run hooks:typecheck` — clean (worker-reported).

## What checks out

- Schema 1.3.0: `empty` role added; `required_unless`/`forbidden_when` on `parked_handoff_role in ["empty"]` keeps 1.0.0-1.2.0 verdicts identical (criterion 3 holds — only the three planned assertion edits).
- `evaluateResumeReadiness` runs artifact/prepared_at/verdicts for all roles, gates the four parked predicates behind `parked_handoff_role !== 'empty'` plus the `asParkedResumeState` narrowing guard; `parked_handoff_shape` failure names `resume-state.md` and the role.
- `predicateResumeStateArtifact` prefixes schema failures with the artifact path; dispatch-block test asserts `resume-state.md` + `armed_gate` (criterion 4).
- `inputs.variants` gating of `next_phase_handoff_path` uses the existing conditional-required mechanism; `verified_inputs` enforcement unaffected.
- Tests cover criteria 1, 2 (both directions), 4, 5; no mocks of the unit under test; assertions are substring-based on real validator output.

## Findings

### Fix

- **F1 — Three docs now state false facts about the contract.** `.claude/docs/llm-context.md:109` says schema `1.2.0` records a handoff path and digest with an explicit `armed_gate` or `reentry_reference` role. `.claude/docs/framework-overview.md:435` says "the schema `1.2.0` decision register" and describes only the two roles. `.claude/docs/concepts.md:15` defines Workspace Resume State as preserving "one handoff path and digest" with exactly `armed_gate`/`reentry_reference`. All three are false after this diff: the schema is 1.3.0, `empty` is a third role, and path/digest are conditional. `llm-context.md` is the primary agent context file; the false version pin and role set will mislead every future session. This is the documented sibling-doc-claim failure mode. Repair: update the three passages to name 1.3.0 and the three shapes (minimal edits, same sentence slots).

### Nits

- **N1 — `forbidden_when` treats `null` as absent.** Plan D2 specified null counts as present for `forbidden_when`; the implementation checks `value !== undefined && value !== null`, so `empty` + `next_phase_handoff_path: null` passes validation. Unobservable in practice (predicates skip parked checks for `empty`), but the semantics differ from the plan.
- **N2 — SKILL.md Step 2 item 5 scoping.** "Validate that the parked handoff parses…" doesn't restate the non-empty scope that item 4 establishes; for `empty` nothing was read, so items 5-7 are vacuous only by inference. A literal reader could stumble. One clause would fix it.

## Verdict

`fix` — F1 is a concrete defect (false claims in contract-level docs). N1/N2 are non-blocking.
