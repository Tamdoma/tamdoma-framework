# Position

Codex recommends implementing this as a narrow connector-and-schema migration inside the existing satellite/pitch deploy and teardown surfaces, not as a wholesale adoption of the website Workers deployer. The implementation plan is still scaffold-level, but the approved planning decision is execution-grade enough to drive an independent implementation position: keep the host-agnostic deployment core intact, add a platform discriminator around the Pages-vs-Workers connector leaves, and preserve mixed-platform operation for natural attrition (`issues/open/migrate-deploy-workers/planning/plan.md`).

The first implementation move should be to make the shared Workers leaf boundary real. The reusable pieces are the REST request/retry/redaction pattern, `wrangler deploy` runner shape, static-assets Wrangler config rendering, Workers quota detection, custom-domain attach, and liveness helpers; the non-reusable pieces are the website deployer's GitHub repo identity, Workers Builds wiring, `prep | bring_up | go_live` orchestration, and config-sync smoke gate (`.claude/skills/dev-cf-workers-deploy/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). That boundary should be expressed as a tiny importable library surface rather than a second deploy orchestrator. The repo already has shared-library precedent under `.claude/skills/_shared/libraries/`, while both Cloudflare deploy skills currently keep local `scripts/libraries/` modules; the implementation should choose the smallest shared placement that lets both deploy lanes import the common Workers leaves without importing website orchestration (`.claude/skills/_shared/libraries/secret-env/index.ts`, `.claude/skills/dev-cf-pages-deploy/scripts/libraries/`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/`).

After that, update schemas and contracts before mutating runtime behavior. `hosting_platform` should be additive, with absent legacy records treated as `cloudflare_pages`; new Workers records should carry explicit Worker fields such as worker name and compatibility date. The existing ledger state enums can remain unchanged because the coupling is in fields such as `cf_pages_project_name`, not in terminal states like `live` or `archived` (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`, `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`). This schema-first move gives deploy, teardown, status, audit, and drip consumers a stable mixed-platform shape before any lane starts producing Workers records.

The deploy runtime change should then be a platform-dispatched connector swap in `dev-cf-pages-deploy`, preserving its satellite and pitch handoff contracts. Satellite mode should generate per-site Workers config outside immutable `07-build/dist/`, use `wrangler deploy`, attach the custom domain through the Workers custom-domain API, emit `workers_dev: false`, and verify liveness only on the custom domain. Pitch mode should reuse the same Worker upload and domain primitives while preserving pitch-specific evidence and its no-satellite-ledger-transition behavior (`.claude/skills/dev-cf-pages-deploy/SKILL.md`, `.claude/skills/dev-cf-pages-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`).

The teardown change is the only genuinely net-new Cloudflare operation. Existing stage 2 archives Pages projects through an `archive-project` handoff and `TAMDOMA_TEARDOWN_CF_PAGES_ARCHIVE_ENTRYPOINT`, while the Workers REST client has no DELETE method and no delete-Worker operation today (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). Implementation should add a typed, idempotency-smoked Workers deletion connector before treating delete-after-snapshot as the mandatory Workers end-state. The route-removal plus `workers_dev: false` contingency from planning should be modeled as an explicit implementation decision gate, not a silent fallback path.

# Recommended Direction

Build in this order:

1. Add additive schema support and fixtures for `hosting_platform`, Workers fields, mixed Pages/Workers ledgers, and platform-discriminated config values.
2. Extract or create the narrow Workers static-assets library leaves: config renderer, Wrangler runner contract, custom-domain attach/status, liveness helper, Workers quota detector, and Cloudflare REST request wrapper.
3. Add the missing Workers teardown connector: domain/routing detach semantics plus idempotent Worker script deletion, with a real-Cloudflare smoke that proves absent-delete and bound-domain behavior.
4. Wire `dev-cf-pages-deploy` satellite and pitch paths through a platform-dispatched deploy unit while keeping the existing handoffs, evidence writes, halt codes, redaction, atomic writes, and ledger transitions.
5. Wire `admin-pbn-network-teardown` stage 2 through the same discriminator: Pages sites keep the existing archive path; Workers sites retire domain, detach routing, then delete the Worker or enter the explicitly recorded contingency branch.
6. Update tests, fixture generators, and docs after behavior is in place; postpone any skill rename until deploy and teardown contracts pass, because renaming first would create churn without reducing implementation risk.

This order keeps illegal intermediate states small: schemas can represent both generations first, deploy can start producing Workers records second, and teardown only changes once it can identify platform per site.

# Risks

- Importing the website deployer's orchestration would violate the issue's direct-upload and no-Workers-Builds constraints because that skill is built around GitHub identity, Builds wiring, and a separate go-live action (`.claude/skills/dev-cf-workers-deploy/SKILL.md`).
- Worker deletion is not currently implemented anywhere in the live Workers REST client, so assuming DELETE idempotency before a smoke would make teardown's `archived` state untrustworthy (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`).
- Schema defaults can hide bugs if the implementation treats absent `hosting_platform` as legacy Pages everywhere, including newly written records. New writes must be explicit; legacy compatibility should be read-side only (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`).
- `workers_dev: false` from first deploy is supported by the website Workers config path, but satellite still needs a live timing check proving custom-domain attach and liveness work without a temporary `workers.dev` verification host (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`).
- Natural attrition means both Pages and Workers paths stay alive during the migration window, so mixed-ledger regression coverage is mandatory rather than nice-to-have (`issues/open/migrate-deploy-workers/planning/plan.md`).

# Simpler Alternative

The simplest safe implementation posture is to keep the public skill name and existing deploy orchestration in place for now, adding a Workers platform branch under the current satellite/pitch deploy skill and only extracting the truly shared leaf code needed by both deployers. Do not rename `dev-cf-pages-deploy` or re-document the whole lane until the runtime contracts are passing; rename and index cleanup can be a final, low-risk documentation pass.

Copying Workers leaf code directly into `dev-cf-pages-deploy` would be even faster, but it should only be used for one-off experimental smoke code. It would duplicate Cloudflare retry/redaction/quota semantics and work against the planning decision's DRY boundary.

# Checklist

- [ ] Confirm the implementation plan records the operator-approved natural attrition policy before execution planning is synthesized.
- [ ] Add `hosting_platform` and Workers fields to the ledger, network config, deploy evidence, deploy index, teardown handoff, and teardown report schemas with mixed-generation fixtures.
- [ ] Ensure legacy records default to Pages only at read/parse boundaries; new Workers writes must emit the discriminator explicitly.
- [ ] Create or extract a Workers static-assets leaf library without importing GitHub repo identity, Workers Builds, `prep | bring_up | go_live`, or config-sync smoke.
- [ ] Preserve existing deploy invariants: immutable `07-build/dist/`, account selection, env resolution, redaction, liveness retry behavior, atomic evidence writes, halt codes, and satellite ledger transitions.
- [ ] Generate per-site Workers config outside `dist/` with worker name, compatibility date, assets directory, routes/custom-domain settings, and `workers_dev: false`.
- [ ] Replace Pages project/domain connector calls with Workers deploy and custom-domain connector calls for new satellite and pitch deploys.
- [ ] Keep pitch-specific preflight, noindex checks, target host/path semantics, evidence shape, and no-satellite-ledger-transition rule intact.
- [ ] Add a Workers deletion connector and smoke its idempotency, missing-script behavior, and bound-domain cleanup behavior before making delete-after-snapshot mandatory.
- [ ] Dispatch teardown stage 2 per site by platform so mixed-platform networks can retire in one run.
- [ ] Keep Pages archive behavior and Pages-era fixtures green until the final Pages-backed site reaches `archived`.
- [ ] Add Workers-lane unit, contract, fixture, and real-Cloudflare smoke coverage mirroring the current Pages deploy and teardown safety gates.
- [ ] Run the affected test scripts plus `bun run hooks:typecheck` after implementation synthesis becomes execution-ready.

## Rebuttal Addendum

Claude's implementation position is directionally aligned with mine and usefully sharpens the first cuts. I agree with the core correction: the live Workers REST client is not a clean deploy-only import, because `createCfRestClient` exposes Workers Builds methods beside deploy-domain helpers, so the implementation should split a shared request/retry/redaction core from deploy-facing leaves instead of importing the object wholesale (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`). That is not a disagreement with the library-leaf boundary; it is the concrete shape of that boundary.

I also agree that the single-shot Wrangler config deserves its own renderer. The existing base renderer omits routing and `workers_dev`, while the go-live renderer adds them through the website lane's `go_live` durability model and config-sync smoke gate (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`). The satellite lane should not reuse either renderer directly. It should derive a satellite/pitch static-assets renderer that emits the complete first-deploy config outside immutable `dist/`, with `workers_dev: false` and custom-domain routing in the same deploy contract.

My main refinement to Claude's Stage A is that the spikes should produce selected implementation mechanisms, not runtime fallback branches. If the first-deploy custom-domain spike proves config-declared routes are reliable, use that path. If it does not, choose the Workers custom-domain REST attach path before wiring production deploy. The production lane should have one platform-dispatched mechanism for the chosen Workers attach model, because the repository instructions and issue intent both favor explicit contracts over success-shaped fallback behavior (`issues/open/migrate-deploy-workers/planning/plan.md`).

For teardown, Claude's connector-entrypoint observation is important and should be adopted. Stage 2 already shells out to an archive connector and already has report vocabulary for `not_supported_by_api`, `manual_followup`, and `operator_acceptance` (`.claude/skills/admin-pbn-network-teardown/scripts/teardown-core.ts`). That gives the delete-Worker implementation a smaller integration surface than my initial position implied. The deletion connector still remains net-new, and delete-after-snapshot should only become the Workers end-state after the DELETE leaf and idempotency behavior are live-smoked. If deletion cannot be proven, the planning contingency should be represented as an explicit unsupported-by-API operation with operator acceptance, not as a hidden branch inside teardown.

I do not recommend Claude's simpler alternative except as a last-resort spike artifact. Copying the deploy methods plus request engine into a satellite-owned library reduces website-lane blast radius, but it deliberately duplicates Cloudflare retry, redaction, quota, and error-shaping code. The live client split can preserve the website export while adding a deploy-facing face; if that test diff stays mechanical, the shared split is the better DRY and long-term maintenance fit (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`, `.claude/skills/_shared/libraries/secret-env/index.ts`).

Net: incorporate Claude's execution ordering and specific splits into synthesis, especially the up-front live spikes, deploy/build client separation, new single-shot renderer, and connector-entrypoint-shaped teardown. Keep Codex's stricter constraint that the spikes settle production choices before implementation, so the final lane remains small, typed, and explicit.

## Addendum Log

- 2026-06-11: Scaffold created at issue import.
- 2026-06-14: Codex independent implementation position written from the implementation brief, approved planning synthesis, and live deploy/teardown/schema surfaces.
- 2026-06-14: Codex rebuttal addendum written against Claude's independent implementation position.
