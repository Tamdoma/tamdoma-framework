# Leaf draft disagreements · B

Reviewed the five d1 drafts against the Taken decisions and live code on 2026-09-28. `skills/` below means `.claude/skills/`.

## R1. The compatibility boundary is incomplete

`one-client-link` gates verify and audit by plan version but changes planning, config and brief generation globally. `skills/arch-plan-satellite-network/scripts/network-plan.ts:433-444` validates the config before reading its ledger and requires the original config hash. The config schema accepts only 0.5.0 and rejects additional fields at `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json:6,38-39`. Removing existing controls from that schema prevents existing networks from updating. Planning also reallocates existing pages at `network-plan.ts:692-705` and checks their snapshot at `:766-767`.

The 0.2.0 bump is a reasonable discriminator for this incompatible plan shape. The shutdown dependency is real. `repair-shutdown-deploy/brief.md` criterion 2 introduces the actual page-plan reader. Today's `teardown-core.ts:68-72,263,601-609` instead recognizes a synthetic 0.2.0 signature format. Reusing the version number does not make that reader compatible. No simpler safe replacement follows from the inspected code.

Replace the compatibility paragraph in `one-client-link.design.md` and add it to the acceptance criteria:

> A new config version selects the new client-link policy and emits 0.2.0 plans. Retain the prior config validator and policy for existing networks without changing their config bytes or ledger hash. Planning, peer accounting, appended pages, briefs, assembly, finalization, verify and audit preserve the prior behavior for 0.1.0 plans. A recorded renderer pin remains unchanged. An existing-network update fixture must pass through plan, content and render under the old rule. Merely checking an old plan with verify is insufficient. Keep the dependency on repair-shutdown-deploy and extend its real page-plan reader, not the obsolete signature-only 0.2.0 mock.

Apply the same old-network boundary to `readable-outbound-links`. Its new provider fields, source evidence and citation checks must not reject frozen older artifacts merely because they lack the new fields or use the former citation form.

## R2. Optional client links need more owned content surfaces

`one-client-link.design.md` names prepare and verify but omits the scripts that dereference or recreate the link. `assemble-page.ts:291-292,316-317,472,487-493` assumes it exists. `finalize-network.ts:193-207` falls back from the brief to the plan and would record footer links as if the writer emitted them. Verify then requires those targets in body content at `verify-network.ts:415-419`. The batch skill's literal command also dereferences the link at `skills/write-satellite-batch/SKILL.md:65`.

Replace its content ownership bullet:

> Own prepare-briefs, assemble-page, content-weaver-contract, finalize-network, verify-network, their schemas and tests, and the literal assembly command in write-satellite-batch. For new-rule pages without a body client link, assembly emits none and performs no client-link dereference. Finalization does not reconstruct a footer link as an authored body link. Repair briefs do not invent one. Update the client-link injection and repair instructions with the same distinction. Preserve the old behavior behind the old contract version.

## R3. Verification order and physical link counts contradict the route

The blueprint runs content verification before building at `.claude/workspaces/seo/blueprints/satellite-network-v2.md:85`. `verify-network.ts:338-347` reads Markdown. It cannot count rendered chrome at that stage. Criterion 8's “exactly one client link per site in the built HTML” is also false for the required footer sites. Distinct-URL counting would miss duplicated anchors to the same URL.

Replace `one-client-link` criterion 6 and the HTML assertion in criterion 8:

> Before build, content verify checks authored links against the plan. A homepage site has one client-domain body hyperlink on its homepage and none on other pages. A footer site has no authored client-domain hyperlinks. After build, audit checks each sitemap route. Every route of a footer site has exactly one client-domain anchor, inside the site footer, with the resolved site anchor text. A homepage site has exactly one such anchor in homepage main content and none anywhere on other routes. Count anchor occurrences, including repeated URLs. Name the site and offending routes. Appended routes on footer sites inherit the shared footer link but add no body referral or anchor-quota slot. The six-site proof asserts these per-route rules, not six total HTML anchors.

## R4. Writer-phrased partial anchors have no complete path

Q2-O1 requires the writer to phrase partial anchors. `link-allocator.ts:204-207` still derives them from the page title. `content-weaver-contract.ts:157-160,198-199` injects the planned text. The draft removes client links from every footer-site brief, while requiring the renderer to use the planned anchor. No named writer can resolve a partial footer anchor under those contracts. Removing the default exact-match share also leaves the remaining defaults summing to 0.95 at `satellite-network-config.schema.json:265-298`. Peer recovery counts every page anchor at `network-plan.ts:270-273`, which would count a shared footer repeatedly.

Add this binding paragraph to `one-client-link.design.md` and replace the anchor portion of criterion 3:

> The plan owns the site's destination, placement and anchor type. Quota accounting counts one assignment per site, including read-only peers, regardless of how many routes repeat its footer. The homepage writing unit resolves a partial anchor for either placement and records the resolved site anchor in the weave manifest. A footer-site writer does not inject it into the body. The renderer reads that resolved anchor for the shared footer. Body injection and manifest records use the same resolved text for homepage sites. Carry the judgment with the resolved anchor. Preserve the relative branded, partial and naked default shares by normalizing 0.6, 0.25 and 0.1 to sum to one, with exact_match zero in the default mix. Tests include a partial footer anchor and a partial homepage anchor that differ from the page title.

This requires the manifest schema and renderer input to be owned explicitly. It also requires the draft's “writer instructions never tell the writer that a link sits in the footer” to become “reader prose never describes the client reference as being in the footer.” The writer still needs its actual task.

## R5. The review-site homepage and permitted outbound targets are ambiguous

`readable-outbound-links` forbids every provider website link in “review content.” `one-client-link` requires a client website link on a homepage site even when its site type is review_or_comparison. The existing homepage writer has a body host at `skills/write-satellite-content/subroutines/targeted/page-kind-home.md:22`. The source-only ban on “unplanned outbound URL” would also reject profile links unless the allowed set includes the dossier's profile URLs.

Replace the scope and allowed-target wording in readable criteria 2, 4 and 5:

> The provider-citation rule applies to provider facts wherever they appear. On provider_review, topn_list and comparison bodies, provider hyperlinks may target only the corresponding recorded Google Business Profile. The one planned homepage client referral remains allowed on a homepage-mode site, including a review_or_comparison site. The shared footer referral remains allowed on footer-mode sites. Neither exception permits an extra provider-fact website citation. Allowed outbound targets are the page's planned authority URLs, the provider-profile destinations used by its sourced facts, and its permitted homepage client referral. Preserve planned internal and cross-site links under their own contracts. Test both homepage and footer modes on review sites.

## R6. “Google's host” does not identify a Business Profile

Readable criterion 3 does not name the new field or establish that its URL resolves to the correct provider. A generic Google search URL satisfies its stated host test. Existing provider types have only the website, sourced facts and Google measurements at `skills/arch-discover-providers/scripts/build-providers.ts:26-32`. Google's [Maps URL documentation](https://developers.google.com/maps/documentation/urls/get-started), read 2026-09-28, distinguishes general searches from place-specific URLs and recommends a place ID for a specific establishment.

Replace criterion 3:

> Add google_business_profile to each new provider observation and frozen provider record. Its value is null when none was found, otherwise a sourced value with value, source_url and observed_at. Research resolves shared links and records an HTTPS Google Maps place URL for the identified provider and geography. Accept a resolved www.google.com/maps/place/ URL or a www.google.com/maps/search/ URL with api=1, query and query_place_id. Do not accept an arbitrary Google-host URL as a profile. Research evidence must identify the provider and location. Tests reject a generic search URL, a non-Google destination and a profile belonging to another provider. Citation validation compares the emitted destination with that provider's recorded profile value.

Add to criterion 5:

> Keep the claim's original source_url separate from the profile link destination. A normalized profile URL may differ from the URL where the fact was observed. Each evidence binding identifies the provider, the supported claim and its exact original source URL and observation date. Website-only facts retain those bindings without a reader hyperlink.

## R7. The evidence contract and its consumers are missing

Readable criterion 5 promises checks for numbers, dates and credentials. The existing evidence schema has no source-binding field and rejects additional properties at `skills/write-satellite-content/data/page-evidence.schema.json:6,17-64`. `content-weaver-contract.ts:650-679` maps numeric strings to URLs across all providers. It does not establish which provider's claim a repeated number belongs to. `runReviewPageChecks` at `:799-806` has no evidence argument.

Add this owned interface to `readable-outbound-links.design.md`:

> Own the page-evidence schema, evidence writer instructions, assembly and verify call sites for source bindings. Each binding identifies the body claim, provider, exact dossier fact or measurement, source_url and observed_at. Bindings are covered by the final body hash. Both assembly and verify consume them. Mechanical checks validate existence, freshness and dossier identity. The writing session judges whether a paraphrase is supported. Tests include two providers sharing a numeric value, a credential without digits, a date in a readable source note and stale evidence after a body edit. A matching numeric string elsewhere in the dossier is not sufficient support.

## R8. The JSON-LD criterion exceeds the Taken decision

Readable criterion 7 bans provider website URLs and all client-domain URLs in review-page JSON-LD. QG controls provider hyperlinks in review content. Structured identity URLs are not reader hyperlinks. `skills/arch-plan-satellite-network/scripts/schema-mapper.ts:324-330` deliberately supplies provider.website and client.primary_site. `render-page.ts:216-217` embeds the planned graph unchanged. Removing those fields would expand into schema identity changes that were not taken.

Replace criterion 7:

> Rendered reader text contains no raw source URLs. Inspect JSON-LD separately for prose fields carrying citation formatting. Preserve legitimate machine-readable identity and source URL fields. This leaf does not replace a provider's structured website identity with its Google profile or remove client identity URLs solely because they occur in JSON-LD. Prove the reader-visible result from the real renderer. Do not require an unspecified build data JSON artifact that the v2 renderer does not emit.

## R9. Title equality is not a defect criterion

Readable criterion 8 introduces a warning merely because an authored anchor equals a known page title. Q1-O1 makes the writer responsible for contextual wording. It does not require different wording from a valid title. The existing semantic check judges the anchor's fit at `skills/write-satellite-content/subroutines/validation/anchor-text-probe.md:9-16`.

Replace that negative fixture:

> A writer-selected anchor that differs from the fetched title survives assembly and finalization unchanged. A concise matching title is also accepted when the session judges it accurate in context. An incompatible anchor receives the existing semantic refusal. No warning depends solely on title equality.

## R10. The v2 schema and anchor-document ownership is contradictory

The one-link draft requires updating anchor-distribution.md while keeping the legacy write-network-link-plan copies untouched. The only named document is `skills/write-network-link-plan/anchor-distribution.md`, whose line 7 still defines planned_site_total as total_pages. The live allocator compiles that skill's 0.1.0 schema at `skills/arch-plan-satellite-network/scripts/link-allocator.ts:115-119`. This is not currently a separate v2-owned copy.

Replace the schema and documentation ownership text:

> Retain the existing 0.1.0 link-plan contract for old-policy consumers. Add the 0.2.0 contract and new anchor allocation documentation under arch-plan-satellite-network, and select the schema by the supported plan version. Update the v2 allocator's imports and contract references. Coordinate with legacy-route-retirement so removing the old skill does not delete a contract still needed for existing v2 networks. Do not modify a file while simultaneously excluding its owning directory.

## R11. The proof commands are not specified

The standing design requires at least one verification command with a retained artifact. Both criterion 8 paragraphs describe a run without naming its command. `issues/config.yaml` runs hooks and contract checks, which do not by themselves specify either new fixture flow.

Add an owned test entry to each design and replace the proof invocation text:

> The one-client-link proof runs with bun test .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts. The readable-outbound-links proof runs with bun test .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts. Each command executes the real local pipeline components, exits nonzero on a failed assertion, and retains the fixture artifacts under the OS temp directory. The implementation report records the command, exit result and artifact path. Fixture content substitutes for the writing session. Only external fetches and external audit-tool outputs use recorded fixture inputs.
