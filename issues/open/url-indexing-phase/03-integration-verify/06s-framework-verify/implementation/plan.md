# Implementation Brief

Parent seed: `issues/open/implement-seo-indexing.md`
Series: `issues/open/url-indexing-phase/`
Phase: `03-integration-verify`
Issue root: `issues/open/url-indexing-phase/03-integration-verify/06s-framework-verify/`

## Inherited Intent Snapshot

**Requested change.** Run one framework-wide verification across the new `dev-index-urls` skill, the leaf-02 sitemap canonicalization, and all three wired blueprints; fix only integration-surfaced defects in their owning surface.

**Execution outcome sought.** One green `bun run framework:verify` run, plus the two acceptance items the umbrella does not prove against the real wired surfaces — the leaf-02 sitemap host check and real-blueprint handoff continuity — confirmed separately and recorded as evidence.

**Why this implementation matters now.** This is the sequential terminal integration leaf. Per-leaf acceptance proved each unit in isolation; no single pass has proven the whole change set is green together. This leaf is that end-to-end proof.

**Constraints and exclusions.** No new behavior; integration-surfaced fixes only; no scope beyond phases 01-02 deliverables; credential stays env-name-only (no committed `.env.example`); a pre-existing `framework:verify` red on a surface unrelated to URL indexing is a Blocked posture, not in-scope repair.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This is a verification-only leaf: the lowest-complexity move is to run existing gates and existing build behavior, not to add scripts or validators.

**Execution trigger.** Planning approved (leaf at `I-synth` after this synthesis); execution begins on operator approval to `I-ready`.

## Implementation Scope

Verification only. The single canonical **acceptance command** is `bun run framework:verify` — one composed `&&` chain that runs the whole suite this leaf must prove green in sequence (`package.json:50`; first link `hooks:verify`, last link `test:satellite-network-blueprint`). Because it is one `&&` chain it short-circuits on the first failing command: a green run proves every sub-gate passed; a red run names only the *first* failure.

The sub-gates it composes that matter to this change set:

- `bun run hooks:verify` -> `hooks:typecheck` + `hooks:selftest` (incl. the `test-handoff-schema-subroutine-contracts` fixture self-test) + the rest (`package.json:68`).
- `bun run skills:scan` + `bun run sections:scan` (skill-shape scan incl. `dev-index-urls`).
- `bun run contracts:verify` -> `contracts-verify.ts` (Phase Contract coverage of the **real wired** blueprints, incl. the global cross-blueprint `failure_code` uniqueness check).
- `bun run validators:verify-secret-env` (env-name-only credential contract, incl. `MONKEY_INDEXER_API_KEY`).
- `bun run test:index-urls-runner` (the new skill's `scripts/test/` suite).

**Sub-gates are triage/attestation labels, not a parallel acceptance checklist.** Re-running an individual sub-gate is *diagnosis on failure* or *attestation after green* — never acceptance. Only a whole-umbrella green re-run is acceptance.

## Non-Goals

- No new feature, skill, phase, contract, or validator; no fallback behavior.
- No re-litigation of decisions settled in planning or in phases 01-02.
- No scope beyond the prior phases' deliverables.
- No repair of a pre-existing `framework:verify` failure on a surface unrelated to URL indexing (see Ordered Execution Structure step 4, unrelated-red posture).
- No committed `.env.example` (the cross-cutting credential-env consolidation is a separate seed, `issues/open/unify-credential-env.md`).

## Deliverables

A green `bun run framework:verify` run plus the two separately-confirmed acceptance items (leaf-02 sitemap host check; real-blueprint handoff continuity for the three re-pointed `url-indexing` handoffs), each recorded as evidence in this brief, with any integration-surfaced fixes routed to their owning leaf surface.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Gating the wrong tree (highest).** Running `framework:verify` before confirming all three phase-01/02 deliverables co-exist yields a green that proves nothing about the integration. Mitigation: the step-1 presence precondition (evidence, not a second gate).
- **Accepting a sub-gate re-run as acceptance.** After a fix, re-running only `contracts:verify` or `test:index-urls-runner` and calling it done. The `&&` chain short-circuits, so only the full re-run proves the *post-fix* combined state (`package.json:50`). Mitigation: re-run the whole umbrella every time.
- **Letting the two separate items ride on the umbrella.** The suite does not build a site and read its emitted sitemap host, and does not run continuity against the three real re-pointed handoffs (`validateBlueprintContinuity` is exercised only by the fixture self-test inside `framework:verify`). Mitigation: steps 5-6 are mandatory and evidence-recorded.
- **Mis-classifying red.** Calling a genuine URL-indexing integration defect "unrelated" (blocking instead of fixing), or the inverse — absorbing an unrelated framework repair to force the chain green (scope creep). Mitigation: classify the *first* failing gate by its owning surface against Owner Routing before any edit.
- **Continuity evidence from the wrong source or row.** Sourcing the declared-subroutines list from `issues/open` series artifacts (mutable snapshots, not a verification source — `.claude/docs/framework-overview.md:526`), or matching the wrong handoff row, would pass vacuously. Mitigation: source from the live blueprint files and match the `url-indexing` phase explicitly by name+scope.

## Ordered Execution Structure

1. **Precondition — confirm the combined change set is present (evidence, not a gate).** Before running anything, confirm in the verification checkout that all three deliverables co-exist: the `dev-index-urls` skill folder, the leaf-02 `dev-build-astro` canonical-host/sitemap change, and `url-indexing` wiring in all three live blueprints (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`). Record this as evidence that the correct tree is under test. It edits nothing — a presence assertion, not a pre-fix — and it does not displace `framework:verify` as the acceptance command.

2. **Run the umbrella once and capture the whole result.** `bun run framework:verify`, recording the exit code and full stdout/stderr. This single command is acceptance; do not pre-run sub-gates.

3. **On green.** Record the green result, then *attest* (not re-accept) that the relevant sub-gates were exercised by the chain: `hooks:verify` (typecheck + selftest incl. `test-handoff-schema-subroutine-contracts`), `skills:scan`/`sections:scan` (incl. `dev-index-urls`), `contracts:verify` (real-blueprint Phase Contract coverage + global `failure_code` uniqueness), `validators:verify-secret-env` (`MONKEY_INDEXER_API_KEY` name-only), and `test:index-urls-runner`. Attestation, never independent acceptance.

4. **On red.** Read the *first* failing gate (the chain stops there), classify it before editing, and branch:
   - **URL-indexing surface** → fix in the owning surface per Owner Routing → re-run the **whole** umbrella from step 2 (never accept a targeted sub-gate re-run).
   - **Would require new behavior** → stop, route back to planning; do not widen this leaf.
   - **Surface unrelated to URL indexing** → do **not** repair here. Record `Status: Blocked` / `Blocked by: <gate+surface>` / `Unblocks when: <resolved in its own issue>` in this brief and open/route a separate issue. Blocked is a classification *after* the verifier speaks; the run still starts at `framework:verify`.

5. **Separate acceptance item 1 — sitemap host check.** The umbrella verifies framework contracts but never builds a site and reads its emitted host (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`). Lowest-complexity path: reuse leaf-02's recorded build artifact/acceptance evidence if still present; otherwise produce one build through the existing `dev-build-astro` path (running existing behavior, not adding any) and read the emitted `sitemap*.xml`. Record three fields: the artifact path or deployed URL inspected, the expected canonical host, and the observed `<loc>` host. Pass = canonical host; fail = workers.dev / placeholder / relative.

6. **Separate acceptance item 2 — real-blueprint handoff continuity (explicit pass, sourced from live files).** For each of the three blueprints, reproduce `validateBlueprintContinuity` against the **live blueprint/handoff surface**, not `issues/open` artifacts: match the `url-indexing` phase by name+scope, then compare the phase's declared `subroutines` to the carried handoff `subroutines` element-wise — length first, then every index (`.claude/hooks/validation/validate-handoff-schema.ts:137-169`). Mechanism is either an explicit by-hand live-file pass **or** a runtime handoff exercise; either is acceptable as long as it records, per blueprint: the phase subroutine list, the handoff subroutine list, and the match/mismatch result.

7. **Record all evidence and confirm symptom closure.** Write the umbrella result, the sitemap-host fields, and the per-blueprint continuity results into this brief. Confirm the seed's symptom is fully closed: `dev-index-urls` registered in `.claude/docs/reference-index.md`, and all three blueprint families still carry `url-indexing` with `dev-index-urls` and `phases/index-from-sitemap`.

## Owner Routing (fix ownership)

| Failure class | Owning surface to fix in |
|---|---|
| `dev-index-urls` runner or skill-shape failure (Direct Mode, sitemap mode, one-line JSON stdout, no-secret-logging) | `.claude/skills/dev-index-urls/SKILL.md` |
| Monkey Indexer credential or transport failure | the credential-boundary library `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts` (`createMonkeyIndexerRestClient` -> `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")`, lines 209-210) |
| Phase Contract coverage / PCC `failure_code` / continuity desync | the affected blueprint file: `.claude/workspaces/website/blueprints/local-business-website.md`, `ecommerce-website.md`, or `national-brand-website.md` |
| Sitemap host mismatch | the `dev-build-astro` site-url / canonical-host surface (`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`) |
| Credential-name failure | the env-name-only secret binding contract (NOT a committed `.env.example`) |
| Unrelated pre-existing framework red | a separate issue (Blocked posture, step 4) |

## Review Addendum

### Review - Claude

- Last review date: 2026-06-26
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8 (Claude Code session)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Verification-only contract met. The captured umbrella log is green start-to-end and an independent re-run of `bun run framework:verify` on the current integrated main exited 0; the two separate acceptance items and scope hygiene are all supported by live surfaces. No required fixes.

#### Fix Checklist
- [x] Umbrella acceptance independently confirmed: re-ran `bun run framework:verify` on control-root main (post `unify-credential-env` + `graph-id-renderer` merges) — exit 0, chain reached the final link `test-satellite-network-blueprint`, zero failure markers; sub-gates `dev-index-urls: COMPLIANT`, `sections:scan COMPLIANT`, `secret-env verifier ok`, `index-urls-runner 19 pass` all present. Matches the captured `framework-verify-2026-06-26.log`.
- [x] Scope hygiene verified against the `9bafa6cb` implementation commit: only the log, `plan.md`, and `state.yaml` changed — no code edits, no committed `.env.example`, no fallback path.
- [x] Acceptance item 2 (real-blueprint continuity) verified against live blueprints: all three declare the `url-indexing` phase with `phases/index-from-sitemap` (local-business `:197/:201`, ecommerce `:198/:202`, national-brand `:199/:203`) and carry the six named terminal `*-indexing-handoff` rows targeting `url-indexing`; the recorded element-wise lists match the live files.
- [x] Symptom closure verified: `dev-index-urls` registered in `.claude/docs/reference-index.md`; all three blueprints retain `url-indexing` + `dev-index-urls` + `phases/index-from-sitemap`.
- [x] Acceptance item 1 (sitemap host) verified as plan-sanctioned reuse of leaf-02 evidence (`dev-cf-workers-deploy/test/deploy-core.test.ts`): the verifier accepts the canonical `<loc>` host and fails closed on workers.dev / `[your-domain].com` / relative / empty hosts (`:517`, `:534`), and is wired into the live bring_up/go_live path with `config.worker.canonical_host` (`:556`); recorded fields match the test outputs.
  - Residual risk (not a required fix): this item rests on fixture/verifier + wiring evidence (fixture host `www.example.test`), not a real-blueprint build emitting and inspecting its own canonical host. The plan explicitly authorized reusing leaf-02 acceptance evidence, so this is within contract; flagged for operator awareness only.
- [x] Worktree/control-root reconciliation recorded: the `worktree-framework-verify` branch (b8d03ca9) is at `I-ready`, clean, and behind main; the verification-only deliverable (evidence + log + state) correctly lives in the control-root consult artifact per the consult-issue Active Worktree Rule. Review persisted to the control-root `plan.md`, not the stale worktree snapshot.

### Review - Codex

- Last review date: 2026-06-26
- Checked by agent: Codex
- Checker LLM: not recorded in the implement-issue QA pass
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Implement-issue QA self-pass; bullets preserved verbatim below.

#### Fix Checklist
- [x] Contract compliance checked against the implementation brief, captured framework log, and live managed worktree surfaces.
- [x] Precondition evidence, umbrella output capture, sub-gate attestation, sitemap host evidence, reference-index registration, and no-code-change scope hygiene are supported by the reviewed evidence.
- [x] Real-blueprint handoff continuity is now supported by runtime handoff-schema validation evidence: synthetic blueprint-mode handoff objects for all three live blueprints carry `subroutines: ["phases/index-from-sitemap"]`, validate successfully, and return no `phase-*` or subroutine continuity errors.
- [x] No lifecycle transition, auto-commit, or code-surface edit was performed during QA.

## Regression Checklist

- [x] **Precondition:** the `dev-index-urls` skill, the leaf-02 sitemap/canonical-host change, and `url-indexing` wiring in all three blueprints co-exist in the verification checkout (evidence recorded).
- [x] `bun run framework:verify` green end-to-end; exit code + full output captured.
- [x] On green: sub-gates attested as exercised (`hooks:verify`, `skills:scan`/`sections:scan`, `contracts:verify`, `validators:verify-secret-env`, `test:index-urls-runner`) — attestation, not independent acceptance.
- [x] On red: not applicable because the captured umbrella run reached the green path; no first-failure classification was needed.
- [x] **Acceptance item 1 (sitemap host):** artifact/URL inspected, expected canonical host, observed `<loc>` host — all recorded.
- [x] **Acceptance item 2 (continuity):** per blueprint (sourced from the live file), phase `subroutines` list, handoff `subroutines` list, element-wise match recorded. Runtime handoff-schema validation confirmed matching carried `subroutines` for `website/local-business-website`, `website/ecommerce-website`, and `website/national-brand-website` with no continuity errors.
- [x] `dev-index-urls` registered in `.claude/docs/reference-index.md`; all three blueprints still carry `url-indexing` + `dev-index-urls` + `phases/index-from-sitemap`.
- [x] No committed `.env.example` introduced by this leaf; credential stays name-only.
- [x] No integration-surfaced fix was required; no new behavior was introduced.

### Preservation constraints
- [x] Do not introduce new behavior or fallback paths.
- [x] Do not edit beyond integration-surfaced fixes.
- [x] Do not expand scope past phases 01-02 deliverables.

## Implementation Evidence

Recorded 2026-06-26 from managed worktree `issues/worktrees/framework-verify`.

- **Precondition:** `dev-index-urls` exists; `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` exists; all three live website blueprints carry `url-indexing`, `dev-index-urls`, and `phases/index-from-sitemap`.
- **Umbrella acceptance:** `bun run framework:verify` exited 0. Full stdout/stderr captured at `issues/open/url-indexing-phase/03-integration-verify/06s-framework-verify/implementation/framework-verify-2026-06-26.log`.
- **Sub-gate attestation from the green umbrella:** the chain exercised `hooks:verify`, `contracts:verify`, `skills:scan`, `sections:scan`, `validators:verify-secret-env`, and `test:index-urls-runner`; `dev-index-urls` reported `COMPLIANT`, `secret-env verifier ok`, and `index-urls-runner.test.ts` reported 19 passing tests.
- **Sitemap host acceptance item:** reused leaf-02's live deploy verifier evidence. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "sitemap host verifier accepts only canonical absolute loc entries"` exited 0. Inspected URL `https://fixture-site.tamdoma.workers.dev/sitemap.xml`; expected host `www.example.test`; observed `<loc>` host `www.example.test`; checked entry count 2.
- **Sitemap bring-up evidence item:** `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "bring_up live liveness produces config-sync smoke evidence"` exited 0 and asserted `sitemap_verification` evidence with expected host `www.example.test`, sitemap URL `https://fixture-site.tamdoma.workers.dev/sitemap.xml`, checked entry count 1, status `ok`.
- **Real-blueprint continuity, local-business:** live phase `url-indexing` declares `["phases/index-from-sitemap"]`; terminal handoff rows `local-business-seo-fix-indexing-handoff` and `local-business-seo-offer-indexing-handoff` target `url-indexing`; carried handoff subroutines `["phases/index-from-sitemap"]`; element-wise match.
- **Real-blueprint continuity, ecommerce:** live phase `url-indexing` declares `["phases/index-from-sitemap"]`; terminal handoff rows `ecommerce-fix-indexing-handoff` and `ecommerce-offer-indexing-handoff` target `url-indexing`; carried handoff subroutines `["phases/index-from-sitemap"]`; element-wise match.
- **Real-blueprint continuity, national-brand:** live phase `url-indexing` declares `["phases/index-from-sitemap"]`; terminal handoff rows `national-brand-seo-fix-indexing-handoff` and `national-brand-seo-offer-indexing-handoff` target `url-indexing`; carried handoff subroutines `["phases/index-from-sitemap"]`; element-wise match.
- **Runtime continuity exercise:** imported the existing `validateHandoffSchema` export from `.claude/hooks/validation/validate-handoff-schema.ts` and validated three blueprint-mode `dev-index-urls` handoff objects, one per live blueprint, each with `phase: "url-indexing"`, `objective`, `canonical_domain: "www.example.test"`, and `subroutines: ["phases/index-from-sitemap"]`. Results: `valid: true`, `continuity_errors: []`, `all_errors: []` for `website/local-business-website`, `website/ecommerce-website`, and `website/national-brand-website`.
- **Symptom closure:** `.claude/docs/reference-index.md` registers `.claude/skills/dev-index-urls/`; all three blueprint families still carry `url-indexing` with `dev-index-urls` and `phases/index-from-sitemap`.
- **Scope hygiene:** no code edits were required; no `.env.example` or fallback path was introduced; no integration defect required owner-routed repair.

## Rollout Notes

No runtime rollout. This is a verification pass; the only durable artifacts are the recorded evidence (umbrella result + the two separate items) and any owner-routed integration fix.

## Done Means

One green `bun run framework:verify` run, plus the two separately-recorded acceptance items — the leaf-02 sitemap host check (expected vs observed host) and real-blueprint handoff continuity for the three re-pointed `url-indexing` handoffs (per-blueprint subroutine lists + match) — prove the new skill, the sitemap canonicalization, and all three wired blueprints work together. Any integration defect found was fixed in its owning surface; any unrelated pre-existing red was recorded as Blocked and routed to a separate issue.

## Grounding Anchors

- `package.json`
- `.claude/hooks/validation/validate-handoff-schema.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/skills/dev-index-urls/SKILL.md`
- `.claude/skills/dev-index-urls/scripts/libraries/monkey-indexer-rest.ts`
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/docs/secret-env-operator-setup.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`

## Doc/Code Tensions

- **Stale implementation brief vs live lifecycle (resolved by this synthesis).** The prior brief carried `Status: Blocked` / `Blocked by: Planning not approved (leaf at P-draft); also gated by completion of phases 01 and 02`, but the control-root phase read returns `I-draft` — planning is approved by definition of that state, and the prior phases are complete. This synthesis removes the scaffold blocker and inherits the planning decision; the residual "is the tree actually complete" concern is handled at execution time by the step-1 presence precondition, not a brief-level block.
- **Continuity evidence sourcing (resolved by Codex's rebuttal).** Real-blueprint handoff continuity must be grounded in the live blueprint/handoff files, not `issues/open` lifecycle artifacts. The framework treats copied `issues/open/**` data as inert, possibly-stale snapshots rather than a verification source (`.claude/docs/framework-overview.md:526`). This corrects the independent position's use of `issues/open/url-indexing-phase/SERIES.md` for the declared-subroutines list; the live blueprints declare `url-indexing` / `dev-index-urls` / `phases/index-from-sitemap` directly.
- **Static-gate coverage reach (confirmed, not a contradiction).** Inside `framework:verify`, Phase Contract coverage IS statically validated against the real wired blueprints incl. the global cross-blueprint `failure_code` uniqueness check (`contracts-verify.ts`), but `validateBlueprintContinuity` runs only against the fixture self-test, not the three real re-pointed handoffs (`validate-handoff-schema.ts`; `package.json:50`). This is why real-blueprint handoff continuity is a separate acceptance item.
- **Operator `.env.example` request vs env-name-only convention (resolved upstream).** The live convention stores env-var **names** only; the skill resolves `MONKEY_INDEXER_API_KEY` at dispatch via `resolveSecret("MONKEY_INDEXER_API_KEY", ".env")` (`monkey-indexer-rest.ts:209-210`), and `validators:verify-secret-env` enforces the name-only contract. A committed `.env.example` is out of scope for this verification-only leaf; the cross-cutting consolidation lives in `issues/open/unify-credential-env.md`.

## Addendum Log

- 2026-06-25: Implementation scaffold seeded during series materialization; blocked pending planning approval and completion of phases 01-02.
- 2026-06-26: Implementation synthesis. Rewrote the brief into the merged execution contract and removed the stale `Status: Blocked` / `P-draft` header (the control-root read returns `I-draft`). Both consultant positions converged on the umbrella-acceptance shape; no decision fork. Merged refinements: (1) the precondition is framed as evidence that the correct tree is under test, not a second acceptance gate; (2) real-blueprint handoff-continuity evidence is sourced from the live blueprint/handoff files, not `issues/open` artifacts (`framework-overview.md:526`); (3) the continuity mechanism may be a by-hand live-file pass or a runtime handoff exercise, as long as the per-blueprint subroutine lists + match are recorded; (4) owner routing splits the Monkey Indexer credential boundary (`monkey-indexer-rest.ts:209-210`) from `dev-index-urls` skill-shape (`SKILL.md`). Confirmed live: `framework:verify` is one `&&` chain (`package.json:50`). Leaf advances `I-draft -> I-synth` pending operator approval to make it execution-ready.
- 2026-06-26: Implementation execution. Verification-only pass completed from `issues/worktrees/framework-verify`: precondition confirmed, `bun run framework:verify` exited 0 with full output logged, sitemap host evidence confirmed via the leaf-02 deployed-sitemap verifier, and live-blueprint continuity matched for local-business, ecommerce, and national-brand terminal `url-indexing` handoffs. No code repair was needed.
- 2026-06-26: QA reviewer pass. Marked supported checklist items complete, left real-blueprint handoff continuity open pending live handoff-object or runtime handoff-exercise evidence, and made no code, lifecycle, or auto-commit changes.
- 2026-06-26: Runtime continuity evidence added after QA. Three blueprint-mode `dev-index-urls` handoff objects were validated through `validateHandoffSchema`; all carried `phases/index-from-sitemap`, returned `valid: true`, and had no continuity or schema errors. Acceptance item 2 marked complete pending follow-up QA confirmation.
- 2026-06-26: Check-issue contract review (Claude, claude-opus-4-8). Independently re-ran `bun run framework:verify` on the current integrated main — exit 0, full chain, zero failures — corroborating the captured green log. Verified scope hygiene against commit `9bafa6cb` (log + plan.md + state.yaml only), real-blueprint continuity against the three live blueprints, symptom closure in `reference-index.md`, and the sitemap-host acceptance via the reused leaf-02 verifier tests. No required fixes. Recorded one residual note (sitemap-host item is verifier+wiring evidence on a fixture host, plan-sanctioned) and the worktree/control-root reconciliation (worktree branch at `I-ready`/clean; review persisted to control-root `plan.md`). Verdict: merge-ready, awaiting operator approval. Held at `C-ready` (no transition; review never self-advances to `D-merge`).
