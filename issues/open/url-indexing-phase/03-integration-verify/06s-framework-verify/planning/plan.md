# Planning Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `03-integration-verify`
Issue root: `issues/open/url-indexing-phase/03-integration-verify/06s-framework-verify/`

## User Intent Snapshot

**Requested change.** Run one framework-wide verification across the new skill, the sitemap-canonicalization change, and all three wired blueprints, fixing only integration-surfaced defects.

**Outcome sought.** `hooks:verify`, the skill-shape scan, and handoff-schema/Phase-Contract validation all pass with the indexer skill present and all three `url-indexing` phases wired.

**Why this matters now.** Per-leaf acceptance proves each unit in isolation; no single pass proves the whole change set is green together. This sequential leaf is that proof.

**Constraints and exclusions.** No new behavior; only integration-surfaced fixes; no scope beyond the prior phases' deliverables.

**Decision trigger.** Operator approval; "done" when the global verify is green and any integration defects are fixed in their owning leaf's surface.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

Inherited, not re-opened: Bun-runner executable boundary; all-accepted gate; `GET /me` credit preflight; canonical-`site` + host-match guard; standard handoff-schema PCC rows (no `.ts` change); checkpoint+contract+skill-HALT hard gate.

## Observed Symptom

After phases 01-02, each leaf is independently accepted, but nothing has run `bun run hooks:verify` + `bun run skills:scan` + handoff-schema validation across the combined change set (new skill + dev-build-astro sitemap change + three wired blueprints). Cross-cutting defects (e.g. a phase-continuity mismatch, a PCC id collision, a renumbered Phase Index that desyncs a Skill Assignments row) only surface in a global pass.

## Expected Behavior

A single sequential pass runs the framework verification suite; all three blueprint Phase Contracts validate; the skill-shape scan is green for `dev-index-urls`; and the sitemap host verification (leaf 02) passes. Only integration-surfaced defects are fixed, and each fix is applied in the surface owned by the leaf that introduced it.

## Scope Of The Leaf

Verification only. The single canonical gate is `bun run framework:verify`, which already composes the whole suite this leaf must prove green:
- `bun run hooks:verify` (typecheck + hook self-tests, incl. `test-scan-skill-shape` and the `test-handoff-schema-*` suite).
- `bun run skills:scan` + `bun run sections:scan` (skill-shape scan incl. `dev-index-urls`).
- `bun run contracts:verify` (blueprint Phase Contract validation, incl. the three new `url-indexing` PCC rows).
- `bun run validators:verify-secret-env` (env-name-only credential contract, incl. `MONKEY_INDEXER_API_KEY`).
- `bun run test:index-urls-runner` (the new skill's `scripts/test/` suite).

Run `bun run framework:verify` as the one pass; the bullets above name the sub-gates to confirm and to triage against on failure. The only acceptance item it does NOT contain is the leaf-02 sitemap host verification (inspect a build's emitted `sitemap.xml` host), which is confirmed separately.

Out of scope: introducing any new behavior; editing anything beyond fixing an integration-surfaced defect.

## Non-Goals

- No new feature, skill, phase, or contract.
- No re-litigation of decisions settled in phases 01-02.
- No scope beyond the prior phases' deliverables.

## Deliverables

A green framework verification run (hooks verify, skills scan, handoff-schema/Phase-Contract validation, sitemap host check, skill test suite) with any integration-surfaced fixes recorded.

## Inputs Reviewed

- Phase 01-02 leaf plans (the deliverables this pass verifies).
- `CLAUDE.md` Development Workflow (`bun run hooks:typecheck`, `bun run hooks:verify`).
- `.claude/workflow/skill-shape-contract.md` (the `skills:scan` surface).

## Findings

- **F1.** The verification surfaces already exist (`hooks:verify`, `skills:scan`, handoff-schema validation, the per-skill test suite). This leaf composes them; it does not add a verifier.
- **F2.** Integration risks concentrate at the blueprint phase-continuity checks (the validator's `validateBlueprintContinuity`) and PCC id uniqueness across each blueprint.

## Decision Framing

1. **Fix-ownership routing.** When a defect surfaces, fix it in the owning leaf's file (skill / dev-build-astro / specific blueprint), not here. Confirm this routing convention.
2. **Scope discipline.** If a defect implies new behavior rather than an integration fix, stop and route back to planning rather than expand this leaf.

## Detailed Checklist

- [ ] `bun run framework:verify` green end-to-end (the single composed gate; sub-gates below are what it confirms).
- [ ] `bun run hooks:typecheck` + `bun run hooks:verify` green.
- [ ] `bun run skills:scan` + `bun run sections:scan` green (incl. `dev-index-urls`).
- [ ] Handoff-schema validation green for all three new `url-indexing` transitions.
- [ ] All three blueprint Phase Contracts validate via `bun run contracts:verify` (no PCC id collision; phase continuity intact).
- [ ] `bun run validators:verify-secret-env` green; `MONKEY_INDEXER_API_KEY` bound name-only (no committed `.env.example` introduced).
- [ ] Leaf-02 sitemap host verification green (canonical pass; workers.dev/placeholder/relative fail).
- [ ] `dev-index-urls` `scripts/test/` suite (`bun run test:index-urls-runner`) green.
- [ ] `dev-index-urls` is registered in `.claude/docs/reference-index.md` (the seed's symptom is fully closed).
- [ ] Any integration-surfaced defect fixed in its owning leaf surface; no new behavior introduced.

### Preservation constraints
- [ ] Do not introduce new behavior.
- [ ] Do not edit beyond integration-surfaced fixes.
- [ ] Do not expand scope past phases 01-02 deliverables.

## Acceptance Criteria

- `hooks:verify` green; `skills:scan` green; all three blueprint Phase Contracts validate.
- Sitemap host verification and the skill test suite pass.
- Only integration-surfaced fixes were made.

## Constraints And Exclusions

- No new behavior; integration-surfaced fixes only; no scope beyond the prior phases' deliverables.

## Done Means

One green framework verification pass proves the new skill, the sitemap canonicalization, and all three wired blueprints work together.

## Grounding Anchors

- `CLAUDE.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `issues/open/url-indexing-phase/SERIES.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- **Operator `.env.example` request vs. env-name-only convention (resolved).** The operator asked whether an empty `MONKEY_INDEXER_API_KEY` must live in a committed `.env.example`. The live convention forbids it: `.claude/docs/secret-env-operator-setup.md` states the framework owns no secret store and stores env-var **names** only; the skill resolves the key at dispatch via `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")` in `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210` (Bun auto-loads a local, uncommitted `.env`); and `bun run validators:verify-secret-env` actively enforces the name-only contract. The only `*env.example*` artifact in the tree is `dev-build-astro/kit/pattern-env.example`, a template stamped into generated client sites, not a framework credential file. The parent seed already resolved this same tension with the operator (`implement-seo-indexing.md` Doc/Code Tensions). Resolved term: **env-name-only credential binding (`MONKEY_INDEXER_API_KEY`); no committed `.env.example`.** Adding one is out-of-scope new behavior for this verification-only leaf and out-of-scope for the whole `url-indexing-phase` series; an operator override would be a separate new issue.
- **Series template anchor vs. live checkout (unresolved).** `issue-series-structure.md` is listed as a structural reference by the series leaf template, but no live `issue-series-structure.md` file exists in this checkout. Treat `issues/open/url-indexing-phase/SERIES.md` as the live series routing reference for this leaf; synthesis must not depend on the missing template-prescribed anchor as evidence.

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Sequential single-leaf integration phase; verifies the combined phase-01/02 change set with fixes routed to owning leaves.
- 2026-06-26: Planning grounding refresh. Centered the gate on `bun run framework:verify` (the composed suite incl. `validators:verify-secret-env` and `test:index-urls-runner`); recorded the operator `.env.example` divergence and its resolution under Doc/Code Tensions. Leaf stays `P-draft` (Codex independent position + both rebuttals pending).
- 2026-06-26: Rebuttal-of-rebuttal grounding refresh recorded the absent `issue-series-structure.md` anchor as an unresolved Doc/Code Tension; live series routing remains `issues/open/url-indexing-phase/SERIES.md`.
