# contact-route rebuttal: C

D1. Agree with B, with a sizing rule. `dev-render-satellite/scripts/variant-assignment.ts:134-147` seeds each slot from `site_id|seed|slot|version` and knows nothing about peers, so it cannot promise distinct form shapes. Allocation without replacement, peers reserved first, matches the QP-O1 record pattern. The tuple is (field profile, layout) only. Routes are already unique per network through the slug pool, so putting the route in the tuple would make every tuple unique and the check empty. The profile and layout pools together must hold at least `package.size` combinations, or the halt fires on every full network.

D2. Agree with B. The Formspark OpenAPI spec (api.formspark.io/public/v1/openapi.json, accessed 2026-09-28) lists `POST /forms` with required body `name` and `workspaceId` under bearer auth. My file said the operator pastes each id by hand, and that is wrong. The token is a secret and belongs in an env-named field like the deploy `api_token_env` pattern (`satellite-network-config.schema.json:506,521`), never in config. The Botpoison secret per form stays a dashboard step, and the spec I read does not show a spam-settings field, so I do not claim the API installs it.

D3. Agree. `site-dist.ts:396-397` builds nav from depth 0 pages only, `render-page.ts:122-123` `nav-minimal` emits no nav at all, and `footerModule` (`:168-174`) writes only the copyright and client link. The contact route must be emitted by the footer module on every site, for every variant.

D4. Agree, with the existing probe. `_shared/subroutines/validation/form-integration.md:99-113` already defines a server-side JSON probe with a labelled test value and treats an unavailable probe as WARN. For satellites the probe runs per site before handoff, and a `formspark-status` other than `ok` is FAIL, since the framework created the form and owns the id.

No line misstates my file.
