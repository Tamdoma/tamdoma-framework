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

**Decision trigger.** Operator approval; "done" when the global verify is green, the two separately-confirmed acceptance items pass, and any integration defects are fixed in their owning leaf's surface.

## Operator-Locked Decisions (from the planning grill, 2026-06-25)

Inherited, not re-opened: Bun-runner executable boundary; all-accepted gate; `GET /me` credit preflight; canonical-`site` + host-match guard; standard handoff-schema PCC rows (no `.ts` change); checkpoint+contract+skill-HALT hard gate.

## Observed Symptom

After phases 01-02, each leaf is independently accepted, but nothing has run `bun run hooks:verify` + `bun run skills:scan` + handoff-schema validation across the combined change set (new skill + dev-build-astro sitemap change + three wired blueprints). Cross-cutting defects (e.g. a phase-continuity mismatch, a PCC id collision, a renumbered Phase Index that desyncs a Skill Assignments row) only surface in a global pass.

## Expected Behavior

A single sequential pass runs `bun run framework:verify` green end-to-end; all three blueprint Phase Contracts validate; the skill-shape scan is green for `dev-index-urls`; and the two acceptance items the umbrella gate does not itself prove against real wired surfaces — the leaf-02 sitemap host check and real-blueprint handoff continuity — are confirmed separately and recorded as evidence. Only integration-surfaced defects are fixed, and each fix is applied in the surface owned by the leaf that introduced it.

## Scope Of The Leaf

Verification only. The single canonical **acceptance command** is `bun run framework:verify` — one composed `&&` chain (`package.json`) that runs the whole suite this leaf must prove green in sequence. The sub-gates it composes that matter to this change set:

- `bun run hooks:verify` -> `hooks:typecheck` + `hooks:selftest`. `hooks:selftest` runs the hook self-test suite, incl. `test-scan-skill-shape`, `test-contracts-verify`, and the `test-handoff-schema-*` fixture tests (incl. `test-handoff-schema-subroutine-contracts`).
- `bun run skills:scan` + `bun run sections:scan` (skill-shape scan incl. `dev-index-urls`).
- `bun run contracts:verify` -> `contracts-verify.ts` (Phase Contract coverage of the **real wired** blueprints, incl. the global cross-blueprint `failure_code` uniqueness check).
- `bun run validators:verify-secret-env` (env-name-only credential contract, incl. `MONKEY_INDEXER_API_KEY`).
- `bun run test:index-urls-runner` (the new skill's `scripts/test/` suite).

**Sub-gates are triage/attestation labels, not a parallel acceptance checklist.** Because `framework:verify` is one `&&` chain, it short-circuits on the first failing gate: a green run proves every sub-gate passed; a red run names only the *first* failure. So the sub-gates above serve two legitimate roles — the order to diagnose against on failure, and the contracts to attest were exercised once the umbrella is green — but re-running an individual sub-gate is *diagnosis, never acceptance*. Only a whole-umbrella green re-run is acceptance.

**Two acceptance items `framework:verify` does NOT prove against the real wired surfaces, confirmed separately:**

1. **Leaf-02 sitemap host check** — inspect an emitted build's `sitemap.xml` host. The composed script verifies framework contracts but does not build a site and read its emitted host (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`).
2. **Real-blueprint handoff continuity** — `validateBlueprintContinuity` runs on a runtime blueprint-mode handoff object (`.claude/hooks/validation/validate-handoff-schema.ts`); inside `framework:verify` it is exercised only by the `test-handoff-schema-subroutine-contracts` fixture self-test, not against the three real re-pointed `url-indexing` handoffs. Satisfy it without new behavior — exercise each blueprint's handoff (or run an explicit continuity pass over the live files) and record the result as evidence.

Out of scope: introducing any new behavior; editing anything beyond fixing an integration-surfaced defect.

## Non-Goals

- No new feature, skill, phase, contract, or validator.
- No re-litigation of decisions settled in phases 01-02.
- No scope beyond the prior phases' deliverables.
- No repair of a pre-existing `framework:verify` failure on a surface unrelated to URL indexing (see Decision: unrelated-red posture).

## Deliverables

A green `bun run framework:verify` run plus the two separately-confirmed acceptance items (leaf-02 sitemap host check; real-blueprint handoff continuity for the three re-pointed handoffs), each recorded as evidence, with any integration-surfaced fixes routed to their owning leaf surface.

## Inputs Reviewed

- Phase 01-02 leaf plans (the deliverables this pass verifies).
- `CLAUDE.md` Development Workflow (`bun run hooks:typecheck`, `bun run hooks:verify`).
- `.claude/workflow/skill-shape-contract.md` (the `skills:scan` surface).
- `package.json` (`framework:verify` / `hooks:verify` / `hooks:selftest` composition).
- `.claude/workflow/scripts/contracts-verify.ts` (real-blueprint Phase Contract coverage + global `failure_code` uniqueness).
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity` runtime scope).

## Findings

- **F1.** The verification surfaces already exist (`hooks:verify`, `skills:scan`, handoff-schema validation, the per-skill test suite). This leaf composes them via `framework:verify`; it does not add a verifier.
- **F2.** Integration risk concentrates in two distinct, differently-covered classes:
  - **Phase Contract coverage** of the real wired blueprints IS statically validated by `framework:verify` — `contracts:verify` discovers the live `.claude/workspaces/website/blueprints/*.md` files and checks coverage rows, incl. a *global* cross-blueprint `failure_code` uniqueness check (`.claude/workflow/scripts/contracts-verify.ts`). A real coverage-row desync or a cross-leaf PCC `failure_code` collision IS caught by a static run; PCC uniqueness is enforced across blueprints, not merely in-file.
  - **Handoff continuity** is NOT statically covered against the real handoffs inside `framework:verify` — only the fixture self-test exercises `validateBlueprintContinuity`. This is why item 2 of the acceptance set is confirmed separately.
- **F3.** Handoff-schema continuity and Phase Contract coverage are distinct checks owned by different scripts (`validate-handoff-schema.ts` vs `contracts-verify.ts`); a checklist line that blurs them mis-routes failures.

## Judge Synthesis

Both consultant positions converge fully; no decision fork remains. The merged shape:

- **One acceptance command.** `bun run framework:verify` is the umbrella gate and the first command to run. Its sub-gates are triage/attestation labels, not independently sufficient acceptance gates (grounded in the `&&` short-circuit mechanism, `package.json`).
- **Two separately-confirmed acceptance items**, because the umbrella does not prove them against the real wired surfaces: the leaf-02 sitemap host check, and real-blueprint handoff continuity for the three re-pointed handoffs. Both are satisfiable inside verification-only discipline (inspect/exercise + record evidence).
- **Concrete owner-routing** by file family (see Owner Routing) so a failure names a file, not a concept.
- **Distinct checklist lines** for handoff-schema continuity vs Phase Contract coverage.
- **Unrelated pre-existing red is a Blocked posture**, not in-scope repair (see Decision).
- **Credential stays env-name-only**; no committed `.env.example` (see Doc/Code Tensions; the cross-cutting credential-env consolidation is a separate seed, `issues/open/unify-credential-env.md`).

## Decision

Run `bun run framework:verify` first and capture the full result. On green, attest the sub-gates were exercised and confirm the two separate acceptance items. On red, classify the first failure *before editing*:

- If it belongs to a URL-indexing surface (the skill, dev-build-astro host surface, or a wired blueprint), fix it in that owning surface and re-run the whole umbrella.
- If a "fix" would require new behavior, stop and route back to planning rather than widen this leaf.
- **Unrelated-red posture.** If the first failure is on a surface unrelated to URL indexing, do not repair it here. Because the gate is one `&&` chain, an unrelated red blocks the green proof while being out of scope to fix. Record in this plan:
  - `Status: Blocked`
  - `Blocked by: <the unrelated failing gate/surface>`
  - `Unblocks when: <that failure is resolved in its own issue>`

  and route that failure to a separate issue. "Blocked" does not dilute the acceptance command — implementation still starts with `framework:verify`; only after the actual failure is classified does it choose between owner-routed URL-indexing repair and a blocked handoff.

Residual risk: scope creep (an integration pass that starts "improving" things) — mitigated by the new-behavior-stops-and-routes-back rule and the unrelated-red Blocked posture.

## Owner Routing (fix ownership)

| Failure class | Owning surface to fix in |
|---|---|
| `dev-index-urls` runner or skill-shape failure | `.claude/skills/dev-index-urls/` |
| Phase Contract coverage / PCC `failure_code` / continuity desync | the affected blueprint file: `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md` |
| Sitemap host mismatch | the `dev-build-astro` site-url / canonical-host surface |
| Credential-name failure | the env-name-only secret binding contract (NOT a committed `.env.example`) |
| Unrelated pre-existing framework red | a separate issue (Blocked posture above) |

## Detailed Checklist

- [ ] `bun run framework:verify` green end-to-end (the single composed acceptance gate; capture the full command result).
- [ ] On green, attest each sub-gate was exercised (these are attestation, not independent acceptance):
  - [ ] `bun run hooks:typecheck` + `bun run hooks:verify` green.
  - [ ] `bun run skills:scan` + `bun run sections:scan` green (incl. `dev-index-urls`).
  - [ ] Handoff-schema fixture self-tests green (`hooks:selftest`, incl. `test-handoff-schema-subroutine-contracts`).
  - [ ] All three blueprint Phase Contracts validate via `bun run contracts:verify` (no PCC `failure_code` collision incl. global cross-blueprint uniqueness; coverage rows intact).
  - [ ] `bun run validators:verify-secret-env` green; `MONKEY_INDEXER_API_KEY` bound name-only (no committed `.env.example` introduced).
  - [ ] `dev-index-urls` `scripts/test/` suite (`bun run test:index-urls-runner`) green.
- [ ] **Separate acceptance item 1 — Leaf-02 sitemap host check:** record the built `sitemap.xml` path or deployed URL inspected, the expected canonical host, and the observed host (canonical pass; workers.dev/placeholder/relative fail).
- [ ] **Separate acceptance item 2 — Real-blueprint handoff continuity:** exercise (or run an explicit continuity pass over) each of the three re-pointed `url-indexing` handoffs and record the result as evidence; do not rely on the umbrella run alone.
- [ ] Confirm all three blueprint families still carry `url-indexing` with `dev-index-urls` and `phases/index-from-sitemap`.
- [ ] `dev-index-urls` is registered in `.claude/docs/reference-index.md` (the seed's symptom is fully closed).
- [ ] Any integration-surfaced defect fixed in its owning leaf surface (see Owner Routing); no new behavior introduced.
- [ ] If `framework:verify` fails on an unrelated surface, classify, record the Blocked posture, and route to a separate issue (do not repair here).

### Preservation constraints
- [ ] Do not introduce new behavior.
- [ ] Do not edit beyond integration-surfaced fixes.
- [ ] Do not expand scope past phases 01-02 deliverables.

## Acceptance Criteria

- `bun run framework:verify` green end-to-end (umbrella acceptance), with sub-gates attested, not treated as a parallel substitute.
- Leaf-02 sitemap host check confirmed and recorded (expected host, observed host, artifact/URL).
- Real-blueprint handoff continuity confirmed and recorded for the three re-pointed `url-indexing` handoffs.
- Only integration-surfaced fixes were made, each in its owning surface; no new behavior.
- Any unrelated pre-existing `framework:verify` failure is recorded as Blocked and routed to a separate issue, not repaired here.

## Constraints And Exclusions

- No new behavior; integration-surfaced fixes only; no scope beyond the prior phases' deliverables.
- Credential stays env-name-only; no committed `.env.example` introduced (an operator override is a separate issue — see `issues/open/unify-credential-env.md`).

## Done Means

One green `bun run framework:verify` pass plus the two separately-recorded acceptance items (sitemap host check; real-blueprint handoff continuity) prove the new skill, the sitemap canonicalization, and all three wired blueprints work together.

## Grounding Anchors

- `CLAUDE.md`
- `.claude/workflow/skill-shape-contract.md`
- `package.json`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `issues/open/url-indexing-phase/SERIES.md`
- `issue-series-structure.md` - the structural reference this series materialization honors (see Doc/Code Tensions: absent in this checkout).

## Doc/Code Tensions

- **Operator `.env.example` request vs. env-name-only convention (resolved).** The operator asked whether an empty `MONKEY_INDEXER_API_KEY` must live in a committed `.env.example`. The live convention forbids it: `.claude/docs/secret-env-operator-setup.md` states the framework owns no secret store and stores env-var **names** only; the skill resolves the key at dispatch via `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")` in `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts:210` (Bun auto-loads a local, uncommitted `.env`); and `bun run validators:verify-secret-env` actively enforces the name-only contract. The only `*env.example*` artifact in the tree is `dev-build-astro/kit/pattern-env.example`, a template stamped into generated client sites, not a framework credential file. The parent seed already resolved this same tension with the operator (`implement-seo-indexing.md` Doc/Code Tensions). Resolved term: **env-name-only credential binding (`MONKEY_INDEXER_API_KEY`); no committed `.env.example`.** Adding one is out-of-scope new behavior for this verification-only leaf and out-of-scope for the whole `url-indexing-phase` series; the cross-cutting consolidation lives in a separate seed (`issues/open/unify-credential-env.md`).
- **Series template anchor vs. live checkout (unresolved).** `issue-series-structure.md` is listed as a structural reference by the series leaf template, but no live `issue-series-structure.md` file exists in this checkout. Treat `issues/open/url-indexing-phase/SERIES.md` as the live series routing reference for this leaf; synthesis must not depend on the missing template-prescribed anchor as evidence.
- **Static gate coverage reach (confirmed, not a contradiction).** Inside `framework:verify`, Phase Contract coverage IS validated against the real wired blueprints (`contracts-verify.ts`), but `validateBlueprintContinuity` runs only against the fixture self-test, not the three real re-pointed handoffs (`validate-handoff-schema.ts`; `package.json`). Recorded so the acceptance set names real-blueprint handoff continuity as a separate item rather than assuming the umbrella proves it.

## Addendum Log

- 2026-06-25: Materialized from parent seed after planning grill. Sequential single-leaf integration phase; verifies the combined phase-01/02 change set with fixes routed to owning leaves.
- 2026-06-26: Planning grounding refresh. Centered the gate on `bun run framework:verify` (the composed suite incl. `validators:verify-secret-env` and `test:index-urls-runner`); recorded the operator `.env.example` divergence and its resolution under Doc/Code Tensions. Leaf stays `P-draft` (Codex independent position + both rebuttals pending).
- 2026-06-26: Rebuttal-of-rebuttal grounding refresh recorded the absent `issue-series-structure.md` anchor as an unresolved Doc/Code Tension; live series routing remains `issues/open/url-indexing-phase/SERIES.md`.
- 2026-06-26: Planning synthesis. Merged both consultant positions plus both rebuttals and both operator-requested rebuttal-of-rebuttals into one decision brief. Confirmed against live surfaces: `framework:verify` is one `&&` chain (`package.json:50`), `contracts:verify` statically validates the real blueprints incl. global `failure_code` uniqueness (`contracts-verify.ts:326,538,573`), and `validateBlueprintContinuity` is runtime/fixture-only (`validate-handoff-schema.ts:127,956`). Added: sub-gates as triage/attestation only, real-blueprint handoff continuity as a second separate acceptance item, the owner-routing table, the unrelated-red Blocked posture, and the split handoff-schema/Phase-Contract checklist lines. No decision fork remains; leaf stays `P-synth` pending operator approval to begin implementation planning.
