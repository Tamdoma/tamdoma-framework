# Portal context update — Slot C (`framework-lean`)

## Changes to `signposts-C-2.md`
- **Q1–Q6:** No change.
- **Q7:** Drop **7c** (Pareto cap) — the operator wants full, meticulous coverage across all workspaces/blueprints so every pipeline can feed the rebuilt portal. Keep **7a** (hotspot-first full split).

## Changes to `portal-C.md`
- **Q8 recommendation moves from `8a` to `8b` (minimal local export seam now, no new Portal HTTP client yet).** Because the portal is being rebuilt from scratch, `integrations/portal/` reflects `portal-old` (`portal-api.tamdoma.ai`) — keep it only as reference alongside `integrations/_runner.ts` and `integrations/docs/app-api-contract.md`, not as a frozen schema.
- **Seams every workspace/blueprint cut must preserve or standardize (lightweight, portal-agnostic):**
  1. **Lifecycle & billable-deliverable record:** consistent phase/deliverable state (`Not Started -> Started -> Finished`, deliverable ID, workspace, blueprint, artifact paths) so the portal can run project management and price/charge deliverables.
  2. **Cross-workspace client changelogs:** keep `.claude/skills/cast-draft-changelog/` workspace-agnostic so every workspace emits plain-English `"We ..."` summaries.
  3. **Structured report metrics + visibility flag:** emit small JSON metrics/facts beside markdown/HTML reports (feeding portal charts) and keep a `client` vs `internal` / `hide_from_reports` split (extending `<!-- METADATA -->`).
  4. **Resources & inbound hooks:** keep `.claude/skills/dev-lens-connector/`, `integrations/lens/`, `admin-client-handover/`, and `integrations/docs/app-api-contract.md` (`Agents (Permissions)` + inbound client data/tickets).
