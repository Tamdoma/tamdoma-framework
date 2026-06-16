# Planning Brief

Imported seed: `issues/deploy-liveness-root-assumption.md`
Issue root: `issues/open/deploy-liveness-routes/`

## User Intent Snapshot

- **Requested change:** Make the Cloudflare Workers deploy lane judge liveness against the routes a package actually serves, instead of assuming `GET / == 200`. A landing-page package with no homepage (root `/` returns 404 by design) must pass both bring-up and go-live liveness without faking a root index or repointing a base-URL field.
- **Outcome sought:** Both outward-facing actions (`phases/bring-up`, `phases/go-live`) resolve their liveness target from one configurable, route-aware surface that defaults to probing `/` so existing projects are unchanged. Per-route evidence is recorded. A healthy, fully-applied go-live cutover is never reported as failed merely because `/` is 404.
- **Why this matters now:** This already bit a real run (landing-pages Phase 22, 2026-06-15). Bring-up halted at `validation/workers-dev-liveness` on a healthy deployment; the operator worked around it by overloading `workers_dev_url` with a serving route. Go-live could not be worked around at all and would have reported a healthy production cutover as failed. The blueprint that most often drives this lane (`advertising-landing-page`) produces exactly this index-less shape.
- **Constraints and exclusions:** Do not force a root index onto landing-page packages. Preserve full backward compatibility — absent the new field, the lane still probes `/` and requires HTML 200. This issue covers the HTTP route-target liveness contract only; DNS/TLS custom-domain readiness classification is owned by `issues/open/custom-domain-readiness/`, and build-trigger UUID recovery and prep→consume schema drift are separate seeds. Cutover rollback mechanics beyond surfacing the served-route verdict are out of scope.
- **Decision trigger:** Approve the planning decision (config surface shape, evidence shape, and go-live ordering posture) so implementation planning can begin.

## Scope

In scope — the shared deploy primitive and its config/evidence contracts:

- `checkLiveness(url, phase)` — `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:201` — the single-URL liveness evaluator (HTTP 200 + `text/html`, 5 retries) shared by both actions.
- Bring-up liveness call — `deploy-core.ts:302` — currently `checkLiveness(config.worker.workers_dev_url, "validation/workers-dev-liveness")`, where `workers_dev_url` is a configurable field overloaded as both base URL and probe target.
- Go-live liveness call — `deploy-core.ts:373` — currently `checkLiveness(\`https://${config.worker.canonical_host}/\`, "validation/custom-domain-liveness")` — the bare canonical-host root, hardcoded, no override.
- Go-live ordering — `deploy-core.ts:353-373` — custom-domain attach via the `config_declared` wrangler redeploy (`362-371`) and `createCanonicalRedirect` (`372`) run **before** the liveness probe (`373`), so a failed probe leaves the cutover applied but the run reporting failure.
- Project config schema — `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `worker` object is `additionalProperties: false` with a fixed `required` list; it has no route-level liveness surface.
- Project config type + prep mapping — `contracts.ts` `ProjectDeployConfig.worker` (`scripts/libraries/contracts.ts:29`) and `projectConfigFromPrep` (`deploy-core.ts:94`).
- Evidence contract — `liveness_check: HttpLivenessCheck` (single object) in `contracts.ts:132` and `deploy-log.schema.json` `$defs/liveness` — must carry per-route evidence.
- Prep handoff inputs + skill input docs — `PrepHandoff.inputs` (`contracts.ts:68`) and `SKILL.md` prep variant inputs (`SKILL.md:20-74`).
- Docs: `SKILL.md` subroutine rows for `validation/workers-dev-liveness` and `validation/custom-domain-liveness` (`SKILL.md:134,140`); the `advertising-landing-page` blueprint's "Pages Required" / route assumptions.
- Tests — `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (fixtures and liveness behavior).

## Non-Goals

- DNS/TLS custom-domain readiness classification, resolver-path diagnosis, SNI/certificate evidence — owned by `issues/open/custom-domain-readiness/`.
- Build-trigger UUID persistence/idempotency recovery — separate seed.
- prep→consume schema drift — separate seed.
- Cutover rollback / partial-cutover unwind mechanics beyond reporting the served-route verdict.
- Edge-pinned (`curl --resolve`) verification as a final liveness signal — liveness must use the normal public DNS path (`fetch` already does); edge-pinning is diagnostic-only and belongs to the readiness seed.

## Deliverables

1. A route-aware liveness surface on the project config (`worker.liveness_routes`), schema + type + prep mapping + prep handoff input + SKILL.md input docs.
2. One route-aware liveness evaluator reshaped from the existing `checkLiveness`, consumed identically by bring-up and go-live (host differs by phase; route list does not).
3. Per-route liveness evidence in `deploy-log.schema.json` and `contracts.ts`, backward-compatible with existing single-route evidence consumers.
4. A go-live ordering decision that prevents a healthy cutover from being reported as failed, scoped to HTTP route reachability (no DNS/TLS classification).
5. Documentation: SKILL.md liveness rows updated; `advertising-landing-page` blueprint updated so an index-less, root-404 package is a stated, supported, default-permissible shape.
6. Test coverage for: default `/` behavior unchanged; declared-routes pass when root 404s; per-route evidence recorded; go-live not reported failed when declared routes serve 200.

## Inputs Reviewed

- Seed report `issues/deploy-liveness-root-assumption.md` (resolved import source; recorded as `seed_path` in `state.yaml`).
- Live grounding pass over `deploy-core.ts`, `contracts.ts`, `project-deploy.schema.json`, `deploy-log.schema.json`, `halt-codes.ts`, `SKILL.md`, the `advertising-landing-page` blueprint, and `test/deploy-core.test.ts`.
- Sibling open issue `issues/open/custom-domain-readiness/` (boundary check for DNS/TLS scope).

## Findings

Evidence-backed, from the grounding pass:

- **The shared evaluator already exists; only its inputs diverge.** `checkLiveness(url, phase)` (`deploy-core.ts:201`) is one function called by both actions. Bring-up passes a configurable field (`workers_dev_url`, line 302); go-live passes a hardcoded literal (`https://${canonical_host}/`, line 373). So "unify on one evaluator" is mostly about unifying the *target resolution*, not writing a new evaluator — a reshape-in-place, not a parallel path.
- **`workers_dev_url` is genuinely overloaded.** Bring-up treats it as the probe target. The field-finding workaround (repointing it to `/internal-medicine-expert-witness/`) confirms the schema conflates "workers.dev base URL" with "liveness probe path." A route list lets `workers_dev_url` revert to a base origin.
- **The config schema is strict.** `worker` is `additionalProperties: false` with a fixed `required` array (`project-deploy.schema.json:19-36`). Any new field is a deliberate, additive schema change mirrored in `contracts.ts`, `projectConfigFromPrep`, the prep handoff, and SKILL.md input docs — five surfaces in lockstep.
- **Evidence is single-route today.** `liveness_check` is one `HttpLivenessCheck` object in both `contracts.ts:132` and `deploy-log.schema.json` `$defs/liveness`. Per-route evidence (acceptance #5) requires extending that shape. Because the evidence schema is also `additionalProperties: false`, the cleanest backward-compatible move is an **optional** `routes` array added to the non-skipped liveness variant, leaving existing single-route fields intact.
- **Go-live orders the probe after the mutations.** `config_declared` wrangler redeploy (`362-371`) and `createCanonicalRedirect` (`372`) precede liveness (`373`). The probe therefore cannot prevent a bad cutover; it can only label one. Scoping the post-cutover probe to declared routes removes the false-negative; an optional pre-cutover reachability check on workers.dev routes is what would let the lane gain confidence *before* the irreversible step.
- **Liveness already uses the public DNS path.** `checkLiveness` calls `fetch` (line 205), which resolves via normal public DNS — satisfying the field finding that final liveness must not be edge-pinned. No change needed there; edge-pinning stays out of scope.
- **The blueprint currently contradicts the seed.** `advertising-landing-page.md` lists "Pages Required: 1. Landing Page (`/`)" (line 1156) and emits a static `/` route (Phase 4c, line 668). The seed's lived reality is named campaign routes with no root. Deliverable #5 is therefore not just an additive note — it must reconcile a real doc-vs-field divergence. Captured under `## Doc/Code Tensions`.
- **Existing halt vocabulary suffices.** `WORKERS_DEV_LIVENESS_FAILED` and `LIVENESS_HTTP_ERROR` (`halt-codes.ts:18,23`) already cover "a probed route did not serve." No new halt code is required for the core fix; per-route failure context can ride in the existing halt `context` map.

## Decision Framing

Real forks planning must resolve (option space stated; settled operator constraints are not re-opened):

- **Fork A — config surface shape.** `worker.liveness_routes: string[]` alone, vs. `liveness_routes` *plus* a separate `root_404_permitted` boolean (both offered by the seed). Question: is a standalone flag needed, or is "root not in the list" sufficient to permit a 404 root?
- **Fork B — evidence shape.** Add an optional `routes` array to the existing non-skipped `liveness_check` variant (minimal, backward-compatible) vs. replace `liveness_check` with a routes-first structure (cleaner, more disruptive). `_schema_version` is pinned to `const "1.0.0"` — does per-route evidence justify a version bump?
- **Fork C — go-live ordering.** Minimal (C1): keep ordering, scope the post-cutover probe to `liveness_routes` so a 404 root no longer fails. Bigger (C2): add a pre-cutover HTTP reachability check on the workers.dev routes before the irreversible mutations, keeping the post-cutover probe as confirmation. The seed lists ordering as "reconsider" and partially fences rollback mechanics out of scope.

## Judge Synthesis

Pending: written after both consultant independent positions and both rebuttal addendums exist.

## Decision

Pending synthesis. Phase remains `P-draft` until both planning consultant files contain substantive independent positions plus substantive rebuttal addendums; then `P-synth` until approval.

## Dependencies

- None blocking. Boundary coordination only with `issues/open/custom-domain-readiness/` so DNS/TLS classification is not duplicated here.

## Detailed Checklist

### Workstream 1 — Config surface (route-aware liveness target)

- [ ] Add `worker.liveness_routes` (array of path strings, each expected HTTP 200) to `project-deploy.schema.json` `worker.properties`; keep it optional (not in `required`) so absent config is unchanged.
- [ ] Mirror the field on `ProjectDeployConfig.worker` in `contracts.ts` as `liveness_routes?: string[]`.
- [ ] Carry it through `projectConfigFromPrep` (`deploy-core.ts:94`) with the same `undefined`-omitted spread pattern used for `build_poll_budget_seconds`.
- [ ] Add `liveness_routes` to `PrepHandoff.inputs` (`contracts.ts:68`) and to the `prep` variant inputs in `SKILL.md` (`SKILL.md:20-74`).
- [ ] Confirm `workers_dev_url` reverts to a base-origin role (probe paths come from `liveness_routes`); document the disambiguation.

### Workstream 2 — Unified route-aware evaluator

- [ ] Reshape `checkLiveness` into a route-list evaluator that takes a base URL + ordered route list + phase, probes each route (HTML 200, existing 5-retry policy), and returns per-route results. Reuse the existing retry/timeout/halt logic; do not add a parallel function.
- [ ] Bring-up: resolve base origin from `workers_dev_url`, routes from `liveness_routes ?? ["/"]`, call the evaluator at `deploy-core.ts:302`.
- [ ] Go-live: resolve base from `canonical_host`, routes from `liveness_routes ?? ["/"]`, call the evaluator at `deploy-core.ts:373`.
- [ ] Default path (`liveness_routes` absent) probes exactly `/` and requires 200 — identical to today.

### Workstream 3 — Per-route evidence

- [ ] Extend the non-skipped `liveness` `$def` in `deploy-log.schema.json` with an optional `routes` array (each entry: path, status_code, attempts, duration_seconds); keep existing fields.
- [ ] Mirror in `HttpLivenessCheck` (`contracts.ts:132`).
- [ ] Decide and record whether `_schema_version` bumps (Fork B).
- [ ] Populate per-route evidence in both `runBringUp` and `runGoLive` evidence objects.

### Workstream 4 — Go-live ordering posture

- [ ] Implement the chosen ordering decision (Fork C). At minimum (C1): scope the post-cutover probe to `liveness_routes` so a 404 root passes.
- [ ] If C2 adopted: add a pre-cutover workers.dev route reachability check before the `config_declared` redeploy / canonical-redirect mutations, HTTP-only (no DNS/TLS classification).
- [ ] Ensure a go-live whose declared routes serve 200 reports success even when `/` is 404.

### Workstream 5 — Documentation

- [ ] Update SKILL.md liveness rows (`validation/workers-dev-liveness`, `validation/custom-domain-liveness`) to describe route-list probing and root-404 permissibility.
- [ ] Update `advertising-landing-page` blueprint so an index-less, root-404 package is a stated, supported, default-permissible shape, reconciling the current "Pages Required: `/`" and `/` route-emit language (see Doc/Code Tensions).

### Workstream 6 — Verification & regression

- [ ] Test: default config (no `liveness_routes`) still probes `/` and requires 200 (bring-up and go-live).
- [ ] Test: config with `liveness_routes` of campaign paths passes when `/` returns 404 but listed routes return 200.
- [ ] Test: per-route evidence is recorded in bring-up and go-live evidence.
- [ ] Test: go-live with declared routes serving 200 is not reported failed when `/` is 404.
- [ ] Test/fixture: update `deploy-core.test.ts` fixtures for the new field; confirm schema validation passes.
- [ ] Run `bun run hooks:typecheck` and the deploy-core test suite green.

### Preservation constraints

- [ ] Absent `liveness_routes`, behavior is byte-for-byte today's (`/` + 200).
- [ ] No new halt codes unless a fork demands one; reuse `WORKERS_DEV_LIVENESS_FAILED` / `LIVENESS_HTTP_ERROR`.
- [ ] `dry_run` still skips liveness and emits the `{skipped:true,reason}` shape.
- [ ] No DNS/TLS classification logic enters this skill.

## Acceptance Criteria

- A landing-page package whose root returns 404 but whose campaign routes return 200 passes both bring-up and go-live liveness without repointing a base-URL field or adding a root index.
- Bring-up and go-live resolve their liveness target from the same configurable surface; neither hardcodes `/`.
- A go-live run whose canonical-host routes serve 200 reports success even when `/` is 404, and does not report a healthy, fully-applied cutover as failed.
- Projects that do not set the new field behave exactly as today (probe `/`, require 200) — backward compatible.
- Per-route liveness evidence is captured in the deploy evidence artifact.
- SKILL.md and the `advertising-landing-page` blueprint state that a 404 root is permissible by default for landing-page packages and why.

## Done Means

The deploy lane verifies the routes a package actually serves through one configurable, route-aware liveness evaluator used identically by bring-up and go-live; an index-less landing package passes cleanly; existing single-page projects are unaffected; per-route evidence is recorded; and the docs no longer assert a mandatory root homepage.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`
- `.claude/docs/reference-index.md`

## Doc/Code Tensions

- **Blueprint vs. field reality (root homepage).** `advertising-landing-page.md` declares "Pages Required: 1. Landing Page (`/`)" (line 1156) and emits a static `/` route (Phase 4c, line 668), but the seed's lived run serves named campaign routes (`/internal-medicine-expert-witness/`) with no root document. Deliverable #5 must reconcile this divergence, not merely append a note. (Diverged.)
- **Seed line numbers vs. live code.** The seed cites bring-up liveness at `deploy-core.ts:308` and go-live at `:379` (with mutations at `359-377`); the live file has drifted to bring-up `:302`, go-live `:373`, mutations `353-373`. Structure matches; line numbers are stale. This brief uses the live line numbers. (Diverged — line numbers only.)
- **`workers_dev_url` semantics.** Schema/docs describe `workers_dev_url` as the "expected workers.dev URL" (`SKILL.md:63-65`), but bring-up uses it as the liveness probe target (`deploy-core.ts:302`), and the field finding shows it was overloaded as a probe path. The route-list surface resolves the conflation. (Diverged — semantic.)
- DNS/TLS resolver and certificate analysis from the field findings belongs to `issues/open/custom-domain-readiness/`; this brief intentionally excludes it so the two issues do not duplicate one another. (No tension; boundary note.)

## Addendum Log

- 2026-06-16 — Imported from seed `issues/deploy-liveness-root-assumption.md` via consult-issue Portable Seed Report Import Flow (single-issue path; no series breakdown present). Slug shortened from the 4-word filename to `deploy-liveness-routes` ("root assumption" → "routes" to name the fix, not the removed assumption). Planning brief authored from the seed plus a live grounding pass; Claude independent planning position written. `planning/codex.md` and both implementation consultant files remain pending scaffolds.
