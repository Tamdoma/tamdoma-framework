This round settles delivery, recipients and variation for every satellite contact page. Recommendation: renderer-owned Formspark forms with separate public IDs, a shared monitored inbox and planned contact variants. Paths below use `S = .claude/skills` and `W = .claude/workspaces/seo/satellite-network`. All sources were accessed on 2026-09-28.

### Q1 · How should readers send a message?

Research: operator tier, INTAKE #83 requests varied forms and working delivery. Better-than-training tier, `S/dev-render-satellite/scripts/render-page.ts:70–80` rejects authored HTML. `S/_shared/libraries/formspark/INDEX.md:26–48` already defines static form wiring.

- **A (recommended): Renderer-owned Formspark form on each contact page.** It meets the request without a custom backend. It needs provider setup and delivery verification.
- **B: A visible email address and mailto link.** This has fewer dependencies and permits attachments through the reader's mail client. It exposes the address, depends on that client and abandons varied form fields.
- **C: A link to an operator-supplied hosted form.** The provider owns the interface. Readers leave the site and the framework cannot guarantee its field or layout variation.

Pitfalls: Keep the raw-HTML prohibition. Under A, reuse the shared Formspark rules from a renderer module. Do not ask the writer to insert a form or create a second provider contract.

### Q2 · Should sites share the inbox behind their forms?

Research: better-than-training tier, Formspark [notification settings](https://documentation.formspark.io/dashboard/email-notification-settings.html) supports recipients per form. Its [installation contract](https://documentation.formspark.io/setup/) puts a form ID in the public action URL. These are different identities.

- **A (recommended): One form ID per site, one shared monitored inbox.** This keeps receipt operations simple while identifying the originating site. Replies from the shared address can reveal common operation.
- **B: One form ID and recipient address per site.** This separates public reply addresses. It adds mailbox or alias administration. Aliases can still forward to one inbox.

Proposed config: add `sites[].publisher_contact` with `kind`, `form_id`, `recipient_email`, explicit `spam_protection` state, `botpoison_public_key` when enabled, and `source_ref`. These fields do not exist today. The site schema is closed at `W/schemas/satellite-network-config.schema.json:924–999`. Keep recipient and provenance in operator config. Pass only the public ID, public key and required render data to the page. Configure the same recipient at Formspark and verify it there.
Pitfalls: A reused form ID or Botpoison public key is a visible cross-site match. Use separate public keys if avoiding that match is required. A shared provider hostname alone does not identify the publisher. Inference from the documented action contract: sharing an account or backend recipient need not expose either in HTML. This is not proof against all attribution.

### Q3 · What must be unique across sites?

Research: practitioner tier, the GOV.UK Design community's [Structuring forms](https://www.gov.uk/service-manual/design/form-structure), updated 2018-08-07, says to ask only for information the service needs. Better-than-training tier, `S/dev-render-satellite/scripts/variant-assignment.ts:134–141` hashes each slot independently and permits collisions. It provides no network uniqueness guarantee.

- **A (recommended): A unique combination of route, field profile and layout.** Vary all three across the network while allowing individual components to repeat. Keep email and message as the common core. Optional name, subject or affected-page URL must have a real editorial purpose.
- **B: Every route, field set and layout is individually unique.** This is stronger differentiation. It exhausts useful field sets quickly and encourages unnecessary questions. Choose it only if that stronger constraint is intended.

Reserve read-only peers' actual combinations first. Allocate affected sites deterministically without replacement from complete variants. Persist the selected values in the plan and page briefs before freezing. Halt with the exhausted capacity when none remain. Different variant IDs with identical output do not count. Preserve published routes and unchanged allocations on updates. `S/arch-plan-satellite-network/scripts/network-plan.ts:531–542` currently reserves peer persona cells, not contact variants.
Pitfalls: Do not vary field names needed for delivery just to look different. Formspark's [direct-reply contract](https://documentation.formspark.io/customization/direct-replies.html) recognizes `email` for Reply-To. Identity-specific contact copy must respect about-facts QQ-O1. Invented staff, hours and addresses remain forbidden.

### Q4 · Which spam protection should accompany Formspark?

Research: better-than-training tier, Formspark [Spam protection](https://documentation.formspark.io/setup/spam-protection.html) recommends Botpoison or Turnstile and warns that honeypots are weak. The repo already supports Botpoison at `S/_shared/libraries/formspark/INDEX.md:96–116`.

- **A (recommended): Botpoison plus the provider's automatic filtering.** Reuses the existing integration. It needs public and secret keys and browser JavaScript.
- **B: Turnstile plus automatic filtering.** A supported provider alternative. It needs a new shared integration contract here.
- **C: Automatic filtering alone.** The simplest plain POST. It provides no challenge and accepts greater spam exposure.

Pitfalls: Static hosting does not mean JavaScript-free delivery when Botpoison is enabled. Match dashboard state explicitly. `S/_shared/subroutines/forms/formspark.md:44–63` forbids guessing it from key presence and makes the SDK the sole submitter.

### Implementation boundaries and prerequisites

- **F1: A page entry alone will fail.** Add contact to every type's mix, allowed kinds and parent rules. Current restrictions are at `S/arch-differentiate-satellite-anatomy/data/page-mix-tables.json:33–145` and `scripts/generate-sitemap.ts:170–174` in that skill. Replace the business-only editorial requirements at `S/write-satellite-content/subroutines/targeted/page-kind-contact.md:11–22`. Add appropriate schema mappings. `S/arch-discover-page-schema/mapping.json:45–51` maps contact to LocalBusiness, and `S/arch-plan-satellite-network/scripts/schema-mapper.ts:305–306` rejects unavailable NAP tokens. Keep supplied business facts for genuine business sites.
- **F2: Readers need a link to the page.** `S/dev-render-satellite/scripts/site-dist.ts:396–397` includes only depth-zero pages in navigation. `render-page.ts:122–123` omits navigation for nav-minimal and its footer at line 168 has no contact link. Guarantee contact access across variants. Carry contact inputs through the v2 plan, brief and renderer. The old phase map at `W/phase-input-map.json:31–42` contains no form inputs and changing that map alone does not wire v2.
- **F3: Static wiring needs complete outcomes.** Apply the library's named-inputs, static-post and control-fields rules. Render working success and error destinations. Formspark [Redirection](https://documentation.formspark.io/customization/redirection.html) documents that an omitted `_error` inherits `_redirect`. That can show success after failure. `_append=false` prevents submitted fields entering redirect URLs.
- **H1: Operator-owned setup.** Supply the real recipient, monitored-mailbox owner, Formspark account/workspace, each form ID and declared protection state. For A in Q4, create Botpoison configurations and install their secrets in Formspark's dashboard. No fake editorial identity can supply these facts. Account, recipient and key readiness were not inspected in this round.
- **H2: Credentials.** Ordinary static POST needs no API secret. If automating provisioning, obtain `FORMSPARK_TOKEN` from dashboard API tokens. Proposed handoff names are `FORMSPARK_WORKSPACE_ID`, `BOTPOISON_PUBLIC_KEY_<SITE_ID>` and `BOTPOISON_SECRET_KEY_<SITE_ID>`. Workspace IDs and public keys are not secrets. Keep tokens and secret keys in the consumer's gitignored `.env`, never deployed output. The secret belongs in the provider dashboard at runtime.
- **H3: Form creation is not human-only.** The current [Formspark API](https://documentation.formspark.io/api/reference.html) supports `POST /forms` with `workspaceId`, `name` and `notificationEmails`. It needs `forms:write`. It rejects enabling a spam provider before its secret is installed through the dashboard. [Token documentation](https://documentation.formspark.io/api/api-tokens.html) covers token creation and scopes. Existing operator-supplied IDs remain the simplest path when available.
- **H4: Delivery remains unproven.** `S/_shared/subroutines/forms/formspark.md:132–138` skips the delivery probe for Botpoison and returns a delivery-unverified warning. Before handoff, prove the chosen protected browser submission reaches provider storage and the intended inbox. Check error behavior separately. Record identity, inputs, results and cleanup under chart-issues' operation-proof rule. This research sent no messages and ran no provisioning calls.

Challenge check: Unique presentation cannot guarantee absence of a footprint. Adding fields solely for uniqueness conflicts with practitioner guidance. Shared operations do not justify pretending sites have independent staff. No search was empty. The outstanding evidence gap is an authenticated delivery test, not missing provider documentation.

Reply `1-A 2-A 3-A 4-A`, or give numbered corrections.
