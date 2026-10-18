# Slot B: rebuttal, satellite-hosting-assignment

I concede merged items 7–9. L1 can freeze a distinct site-to-account mapping from the supplied pool without creating a shared store. My full-lifecycle L1 was too broad while the allocation authority remains unsettled. Keep inventory, cross-network balancing, reservations and release together in held L2. L1 removes the within-network assignment defect but does not complete the chart's inventory destination (`issues/chart/satellite-hosting-assignment/INTAKE.md:3-6`).

## R1. Do not carry the old blanket picker halt into narrow L1

`forks-map-A.md:22` proposes halting whenever round-robin would reuse an account, while `:27` and merged item 7 preserve existing hashed networks. The shared picker still serves those networks. Purchase approval invokes it for unlabelled sites, and the existing test deliberately assigns ten sites across two accounts. A blanket halt would prevent an existing network from completing its unchanged allocation. Evidence: `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:94-112`, `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts:43-60`, `.claude/skills/dev-cf-pages-deploy/test/subroutines/prep/pick-hosting-account.test.ts:52-75`.

**Exact fix:** Explicitly supersede A's old picker-halt proposal. Apply the new uniqueness rule and sticky-map creation only to fresh-network initialization. Check for an existing ledger before assignment or the new uniqueness validation, retain its existing hash checks, and report legacy collisions without changing its config or picker behavior. Add a regression proving an existing hashed round-robin network can resolve its remaining sites unchanged. Existing-ledger handling is at `.claude/skills/arch-plan-satellite-network/scripts/init.ts:102-118`.

## R2. Live Cloudflare usage is not the complete allocation authority

`forks-map-A.md:12,17` calls Cloudflare usage authoritative for the stock. It can observe deployed resources, but not assignments frozen before deployment. The blueprint places init before research, planning, content, approval and deployment (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:12-24,70-83`). The existing API consumer lists Worker scripts and forecasts one additional project, without reading planned assignments (`.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:89-118`). Two new networks can therefore see the same live counts before either deploys.

**Exact fix:** In L2, describe Cloudflare listings as occupancy observations to reconcile with the shared reservation authority, not a replacement for it. Define how observed managed resources and pending reservations are counted without duplication. If L2 instead chooses a proposal-only snapshot with no reservation transaction, label its least-used result advisory and do not claim concurrent balancing. This does not block narrow L1.
