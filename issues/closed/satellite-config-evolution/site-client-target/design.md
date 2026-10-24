# Design: site-client-target

## Binding decisions, verbatim

### config-evolution (issues/chart/satellite-config-evolution/forks/config-evolution.md), A's autopilot pick 2026-10-19, not an operator answer

3. Optional `sites[].client_target_url`; effective target = site value ?? `client.primary_site`, resolved once in planning and passed to `allocateSiteLinks`, never written into config. Not in `per_site_overrides`. Adding or changing it on a bound network remains a hash mismatch. Rejected: overrides or both surfaces, a network-level table.
4. Routing only: link-plan `client_url`, client link URLs and URL-derived anchor handling follow the effective target; naked anchor text stays the hostname. JSON-LD client identity, author url/sameAs, provider discovery and dossier stay on `client.primary_site`. The target must share `primary_site`'s normalized origin, validated at the shared config boundary before writes. The audit's rendered client-link check compares the full href with the planned URL. Rejected: cross-origin targets, identity following the target, allocation-only change.
5. One issue `satellite-config-evolution`, two parallel leaves, no blocked-by: `legacy-config-compat` (1, 2) and `site-client-target` (3, 4). Proof through existing suites and deterministic stage fixtures; no outside calls or paid launches. Adoption into the held CVVA consumer network is A's scope choice to leave off route (B R2): its binding state is unknown, and these leaves do not claim to unblock it.

Excluded here: decisions 1 and 2 (legacy drip compatibility), owned by `legacy-config-compat`. Both leaves edit `satellite-network-config.schema.json` and `satellite-ledger.ts`; file overlap is not a dependency and the second landing rebases.

Carried lock: satellite-network-operations config-migration Taken (operator 2026-09-13, "4a"): no migration walk; the config hash binding stays, so this field is set before a network is bound.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: no model or outside stage is exercised for these criteria. Planning, mapping and the audit link check run real at their script boundaries; criterion 4 uses the existing deterministic plan-to-audit fixture path (`.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` with `one-client-link-e2e-runner.ts`), whose content stage is synthetic fixture input (Markdown templates with substituted placeholders, `test/fixtures/one-client-link-e2e/`) fed to the real deterministic consumers, so the proof covers routing and wiring, not model-written prose; this leaf adds cases to it and builds no runner (A,B). Criterion 1 is the feature's red-first check on the base commit; criterion 4's wrong-location case is a hand-written rendered page labelled synthetic. Tests read site targets from the config under test, never from a copied list.

## Leaf architecture

Owned surfaces: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`$defs/site`), the shared config boundary in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`assertValidSatelliteConfig`, `readSatelliteConfig`), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`planSites`), `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkLinkPayload`), and their tests; the satellite README and runbook config description where they name the client link target.

- Schema: `$defs/site` gains optional `client_target_url` (string, `format: uri`). JSON Schema cannot express the same-origin relation, so the shared boundary runs one origin check after schema validation in both `assertValidSatelliteConfig` and `readSatelliteConfig` (one helper, no second copy), refusing with the site id. Same origin means equal normalized scheme, host and effective port, the comparison `audit-core.ts` `normalizeOrigin` already applies.
- Planning: `planSites` today reads `clientUrl = config.client.primary_site` once and passes it to every `allocateSiteLinks` call. After this leaf the per-site call receives the site's effective target; `schemaClient.primary_site` keeps `config.client.primary_site`. Consumers of the link plan that rely on `client_url`: `link-allocator.ts` (client link URL, naked anchor from hostname, plan header), `write-satellite-content/scripts/prepare-briefs.ts` (reads `linkPlan.client_url`), `verify-network.ts` (prefers actual client link and brief targets). Open for the plan: confirm each reads the per-site plan, not `config.client.primary_site`, and list any that read the config directly.
- Identity stays: `schema-mapper.ts` `client.primary_site` tokens, `build-providers.ts` client website, `audit-core.ts` author-origin check (`checkSchemaValidity`) and dilutor-provenance client-origin check (`checkDilutorProvenance`) keep `client.primary_site`; same-origin targets keep those origin checks valid.
- Audit: `checkLinkPayload` selects rendered anchors by client host. After this leaf an expected rendered client link must equal the site's planned client URL in full: both compared as `new URL(value).href`, so host case and default port serialize equally while path, query and fragment must match (A,B); host, count, placement and text checks stay.
- Hash: the field is optional and never materialized, so configs without it hash unchanged (criterion 5). Setting or changing it on an already bound network is a `config_hash` mismatch by design.
- Exclusions: legacy drip compatibility (`legacy-config-compat`); cross-origin targets; per-site client identity; adopting the field into any consumer network.
