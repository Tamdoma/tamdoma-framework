# Implementation report: privacy-context-record

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Committed head: `6607dbd31` (branch `privacy-context-record`, clean worktree)

## Changed files and reasons

Worker wave 1 (three parallel units, own worktrees, cherry-picked):

- `9ade25080` U1 — `business-data-discovery.md` (record row + authority line, D1) and the four
  blueprints: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`
  (info-gathering + `analytics-config` `inputs.privacy_context_path` + prose), and
  `advertising-landing-page.md` (Phase 0 skeleton, Phase 1 required files, phase input, prose) —
  D2/D3.
- `aaab6afbe` U2 — `arch-create-analytics-config`: `SKILL.md` 3.3.0 (`privacy_context_path`
  required, `goals` input removed), `kit/contracts.md` (required field, goals retirement,
  `RETIRED_INPUT`/`HANDOFF_CONFLICT` modes, rewritten derivation contract, typed overlay,
  record-authority regions), `kit/quickref.md`, `kit/config-schema.yaml` (`regions` default
  `[us]` → `required: true`), `subroutines/prep/load-handoff.md` 1.1.0 (record load + goals
  halt), `subroutines/prep/analyze-requirements.md` 1.2.0 (prompts deleted, record base +
  presence overlay, `HANDOFF_CONFLICT`, providers before consent, always-written
  `inputs-derived.json`), `subroutines/decisions/clarity-decision.md` 1.1.0 (prompt removed,
  `clarity_source: record`, GTM halt kept), plus sweep edits in `check-credentials.md`,
  `generate-desired-state.md`, `plan-summary.md`, `write-deliverables.md` — D4-D7, D12, D13.
- `b5681afde` U3 — `write-content/subroutines/prep/extract-unit-specs.md` 1.1.0 and
  `units/legal-page.md` 1.1.0 (`inputs.privacy_context` injected into legal specs; governing law
  / jurisdiction consumed) — D8.

Worker wave 2 (one unit, after Wave 1):

- `6607dbd31` U4 — `test/run-fixtures.ts` rewritten as the record-contract mirror; 8 prompt-era
  fixture dirs deleted, 11 record-based cases added; `analytics-config-contracts.test.ts`
  extended (four blueprints' `privacy_context_path` wiring + targeted-route assertion);
  `skill-dependencies.yaml` manual `privacy_context_path` producer entry — D9, D10, D11.

## Commands run (final landed head 6607dbd31)

- `bun run test:consent-jurisdiction` → 12 PASS, exit 0 (cases: record-us-opt-out,
  record-eu-opt-in, record-global-empty-regions, record-clarity-on-us,
  record-clarity-on-ga4-direct, record-clarity-off-credentials, missing-record,
  missing-consent-scope, goals-input-retired, overlay-conflict-record-wins, overlay-false-kept,
  doc-markers).
- `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` → 1 pass, 240 expects.
- `bun run hooks:parity` → 17 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing
  `test-audit-backlink-portfolio` warnings only).
- `bun run test:sb-consent-lifecycle` → PASS (lifecycle gate fixtures green).
- `bun run generate:deps` → run inside U4 as the last write; manual entry preserved
  (52 → 52 entries).
- `git status` → clean; all worker worktrees removed.

## Done-criteria mapping

1. Record produced by 4 blueprints + read by analytics/writer → D1/D2/D3/D8; contract test
   asserts the four phase inputs; blueprint sections collect the record; `extract-unit-specs`
   emits `inputs.privacy_context`, `legal-page` consumes it.
2. No prompting; named missing input → Step 0c and clarity Step 2 deleted; `AskUserQuestion`
   absent (doc-marker guard); `MISSING_INPUT: [privacy_context_path]` cases pass.
3. `[]` deny-first; no `[us]` inference → signals check removed; `record-global-empty-regions`
   keeps deny-first; `[us]` comes only from the record.
4. Clarity record-authority before consent; GTM + lifecycle checks → `record-clarity-*` cases
   pass; `clarity_source: record`; INVALID_CONFIG halts kept; lifecycle gate green.
5. Conflicting handoff value reported → `HANDOFF_CONFLICT` logged and collected before
   generation; `overlay-conflict-record-wins` passes.
6. Goals from conversion.md; `inputs.goals` named stop → `RETIRED_INPUT: [goals]`; always-written
   `inputs-derived.json` carries `derived_goals`.
7. Presence overlay keeps explicit `false`/`[]`; `inputs-derived.json` always written →
   `overlay-false-kept` passes; write moved out of the derived-only branch.
8. Targeted edits / approved-plan consumption don't regenerate → `targeted` route still resolves
   to `targeted/apply-change` only (contract-test assertion).

## Test-Change trailers

The U4 commit carries `Test-Change:` trailers for `run-fixtures.ts`, the deleted
consent-jurisdiction fixture dirs, and `analytics-config-contracts.test.ts` (source: plan D10/D11;
the prompt-era suite contradicted the removed-machinery contract; assertions extended, none
weakened).

## Known limitations

- Runtime behavior of the doc-level contract is proven by the fixture mirror + contract test, not
  by a live skill run (no live blueprint run exists in this repo).
- `check-credentials.md` retains its operator apply/decline `AskUserQuestion` — the Mode Decision
  Matrix election, deliberately not consent/Clarity machinery.
- `consent_scope.regions`/`territories` are injected into legal specs but not yet consumed by
  legal-page prose (spec-carried only, per scope).

## Unverified criteria

None.
