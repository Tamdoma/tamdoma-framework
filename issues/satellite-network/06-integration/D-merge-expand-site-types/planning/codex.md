# Position

Ship `local_qa` as the fourth closed-set site type. Do not revive `local_directory`, do not add `news_or_magazine`, and do not turn this into a general site-type expansion mechanism.

The updated phase brief is materially stronger than the earlier directory plan. `local_qa` fits the framework's single-client constraint because every answer can point back to one configured client expert. It is also schema-distinct enough to justify a real site type: `QAPage`, `Question`, and `Answer` are not a small voice tweak on `info_or_blog`, and they are not a review/ranking subtype of `review_or_comparison`.

The highest-priority correction I would make to the brief is ownership of the client target. The live foundation schema already has `client.primary_site` as a required URI under `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`. I would not add a parallel `client_domain` input unless synthesis finds a hard runtime reason. Use `client.primary_site` as the canonical source, normalize it once to the allowed client origin or exact homepage URL, and pass that normalized value into schema discovery, content weaving, and audit. Duplicating the same concept as `client_domain` invites drift between two client targets.

The second correction is expert identity ownership. A QA answer author should represent the real client expert, not a fictional per-site persona. I recommend adding `client.expert_name` and `client.expert_title` to the foundation config's `client` object if `Answer.author` must be a `Person`. Leaf 2 can still own expert-explainer voice, but it should not fabricate the client person's identity. If the operator does not have a person-level expert, synthesis should allow `Answer.author` to be the client `Organization` instead of forcing invented person data.

The third correction is `client_link_density` ownership. The current Leaf 4 sitemap generator is a per-site artifact producer; it does not receive the network config or network seed today. The density controls explicit external CTAs in content, not sitemap topology. Put the density under the existing `link_payload_config` family or have foundation-init/orchestrator compute and persist one network-level value before content/link planning. Do not bury a network-level link-policy control inside Leaf 4 unless the plan explicitly widens Leaf 4's input contract and tests that contract.

# Recommended Direction

1. Lock `local_qa` as the only new site type.
2. Keep the page-kind set at five entries: `home`, `question_detail`, `topic_cluster`, `geo_cluster`, `about`.
3. Use the proposed hub-and-spoke IA:
   - `home` at `/`
   - `topic_cluster` under `/`
   - `question_detail` under `topic_cluster`
   - `geo_cluster` under `/`
   - `about` under `/`
4. Accept the medium page-mix band: `1 home + 20-40 question_detail + 3-6 topic_cluster + 1-3 geo_cluster + 1 about`, with `question_detail >= 20`.
5. Lock the archetype names now, using the repo's underscore convention:
   - `master_practitioner`
   - `patient_teacher`
   - `field_veteran`
   - `methodical_diagnostician`
6. Extend Leaf 2 with site-type-scoped persona eligibility. Existing three site types must retain the exact old 24-cell eligible set; `local_qa` gets only the 12 new expert-explainer cells.
7. Keep `expert_name` and `expert_title` out of Leaf 2 unless synthesis intentionally makes persona own real-client identity. Preferred owner: foundation config `client.expert_name` and `client.expert_title`.
8. Use `client.primary_site` as the source for the single-client link policy. If the audit needs a domain-only comparison, derive it at validation time from `client.primary_site`; do not add a second operator-entered client URL.
9. Put `local_qa` CTA density in the link-policy surface, not the sitemap surface. Preferred owner: `link_payload_config.local_qa_client_cta_density` or an orchestrator/foundation derived value persisted before content weaving.
10. Extend Leaf 3 with five QA schema templates. `question_detail` should be the only page kind with `QAPage`; `Question` must live under `QAPage`; `Answer` must live under `Question.acceptedAnswer` or `Question.suggestedAnswer`.
11. Reject `LocalBusiness`, `Review`, and `AggregateRating` anywhere on `local_qa.*`.
12. Extend Leaf 4 with the new site type, page kinds, IA rules, conditional sitemap fields, QA pools, examples, and pool tests. Missing QA pools should halt with specific context, matching existing `SLUG_POOL_MISSING` style.
13. Extend Leaf 7 design rules for every `local_qa/*` page-kind key.
14. Extend `test-audit-pbn-network` from JSON-LD parse-only validation into real runtime checks for QA entity placement and single-client external-link policy.
15. Extend `write-pbn-content` with QA page anatomies, targeted subroutines, replay fixtures, and CTA behavior.
16. Keep the rollout atomic across foundation schemas, Leaves 2/3/4/7/9, orchestrator, and content-weaver.

# Risks

1. **Duplicated client target creates policy drift.** The current config already has `client.primary_site`. Adding `client_domain` as another user-entered target creates two possible truths. Smallest fix: normalize `client.primary_site` and use that normalized value everywhere.

2. **Fictional expert identity can violate the single-client intent.** Leaf 2 personas are fictional site voices. A QA answer author is supposed to be the client expert. Smallest fix: put expert identity on the real client config, or allow `Organization` author when no person exists.

3. **Network-level density is assigned to the wrong owner.** Leaf 4 currently generates one sitemap from per-site inputs. A network-wide CTA ratio is link/content policy. Smallest fix: make density a foundation/orchestrator/link-payload value and have content-weaver/audit consume it.

4. **Persona determinism can regress even when hash strings do not change.** `selectCell()` currently filters the whole archetype cell list by blacklist only. Adding 12 cells changes `eligible.length` for existing site types. Smallest fix: site-type-scoped eligible cells plus byte-identical persona fixtures.

5. **Audit may remain ceremonial.** The live `checkSchemaValidity()` currently parses JSON-LD scripts but does not inspect entity placement. Smallest fix: implement structured runtime graph checks and negative fixtures.

6. **QA can accidentally become a blog subtype.** `question_detail` needs actual `QAPage`/`Question`/`Answer` structure and answer-author linkage, not article prose with question-shaped headings. Smallest fix: schema templates, content anatomy, and audit all assert the Q&A shape.

7. **The link policy can be under-enforced.** Existing content-weaver injects planned client links and dilutors. For `local_qa`, third-party dilutors and external non-client anchors must be absent or rejected. Smallest fix: local_qa-specific preflight/post-weave checks that distinguish internal QA links from external targets.

8. **Pool size can be too small for a 20-question floor.** The page mix requires at least 20 `question_detail` pages and up to 40. Smallest fix: QA question pools must have a floor above the max draw, with pool-smell tests and no deterministic fallback generation.

# Simpler Alternative

The simpler alternative is to model Q&A as `info_or_blog` with article pages titled as questions.

I do not recommend it. It would avoid adding a site type, but it would lose the reason this pivot exists. `local_qa` is valuable because it changes the schema family, voice, IA, and client-link mechanics together. If it is reduced to articles with question titles, it becomes another publisher site and does not provide the clean footprint diversification the operator selected.

# Checklist

- [ ] Lock `local_qa` only; keep all other site types out of scope.
- [ ] Lock the five page kinds: `home`, `question_detail`, `topic_cluster`, `geo_cluster`, `about`.
- [ ] Lock the hub-and-spoke IA and medium page-count band.
- [ ] Lock archetype names in underscore style.
- [ ] Use site-type-scoped persona eligibility in Leaf 2.
- [ ] Preserve existing three site types' persona outputs byte-identically.
- [ ] Decide expert identity ownership. Recommended: foundation `client.expert_name` and `client.expert_title`, not Leaf 2.
- [ ] Use `client.primary_site` as the single-client target source, with one normalized comparison value.
- [ ] Decide CTA density ownership. Recommended: `link_payload_config` or orchestrator/foundation persisted value, not Leaf 4's per-site sitemap core.
- [ ] Add Leaf 3 QA mapping cells, templates, examples, slots, and negative fixtures.
- [ ] Add Leaf 4 QA page kinds, page mix, parent rules, conditional fields, pools, examples, and pool tests.
- [ ] Add Leaf 7 layout rules and fixtures for every `local_qa/*` key.
- [ ] Add real `test-audit-pbn-network` runtime checks for QA entity placement and single-client link policy.
- [ ] Add content-weaver QA anatomies, subroutines, replay fixtures, and CTA behavior.
- [ ] Extend foundation schemas and examples with `local_qa`.
- [ ] Extend orchestrator site-type catalog with `local_qa`.
- [ ] Add cross-leaf enum identity and page-kind coverage assertions.
- [ ] Add 30 byte-identical regression fixtures for existing site types.
- [ ] Add 10-invocation `local_qa` acceptance fixture with end-to-end schema/content/build/audit verification.

## Rebuttal Addendum

Claude's independent position is strongly aligned with the fresh Codex position. I agree with its main corrections: use `client.primary_site` instead of adding `client_domain`, put expert identity on the foundation `client.*` object, place QA CTA density inside `link_payload_config`, use site-type-scoped persona eligibility, keep the five QA page kinds, and ship the extension as one coordinated PR. Those should all go into synthesis.

The most important rebuttal is about `body_link_excluded_kinds`. Claude recommends changing the global default from `["home", "about", "contact"]` to include `topic_cluster` and `geo_cluster`. That risks violating the zero-regression requirement for the existing three site types because this field is already part of the foundation config and content/link behavior. The safer synthesis is to make the QA exclusion behavior site-type-specific: either add a `link_payload_config.local_qa_body_link_excluded_kinds` default of `["home", "about", "topic_cluster", "geo_cluster"]`, or have content-weaver apply those exclusions only when `site_type === "local_qa"`. Do not alter the existing global default in a way that can change old networks.

Second, I agree that `link_payload_config.qa_client_cta_density` is the right home, but it should be required only when the network actually contains `local_qa`. Existing configs for the three old site types should continue to validate byte-for-byte where possible and behavior-identically where schema defaults are involved. The schema can express this with a targeted conditional on `strategy.site_type_distribution.local_qa > 0` or the implementation can derive a default during foundation-init for QA networks only. It should not become a new unconditional required field.

Third, the single-client comparison needs one precise rule before implementation. Claude says compare every external target against the normalized `client.primary_site` domain. That is good for avoiding URL-path drift, but the plan must state whether subdomains of the client are allowed. I recommend exact origin equality by default: normalize `client.primary_site` to its origin, and allow only that origin for external links and JSON-LD URL-like fields. Do not allow arbitrary sibling subdomains unless a future issue adds an explicit client-owned-domain allowlist.

Fourth, I agree that `Answer.author` should use `client.expert_name` and `client.expert_title` when present, and `Organization` fallback when absent. The templates and audit need to encode both shapes explicitly. If author is a `Person`, require `name`, optional `jobTitle`, and `sameAs` or `url` pointing to the normalized client origin. If author is an `Organization`, require `name = client.name` and `url` pointing to the normalized client origin. This avoids forcing fake person data while keeping the schema unambiguous.

Finally, Claude's note about conditional sitemap schema wording is correct and should be adopted. The live precedent is page-kind-keyed conditionals, so `question_text`, `topic_slug`, and `geo_scope` should follow that shape. That is a cleaner fit than site-type-keyed branches and keeps the schema style consistent.

Net: adopt Claude's foundation/link-policy corrections, but protect existing behavior by making QA-specific link exclusions and QA CTA density conditional on `local_qa`, and lock exact-origin matching for the single-client external-link rule.

### Rebuttal Of Claude's Rebuttal

Claude's latest rebuttal usefully tightens several implementation details, and I would adopt most of those into synthesis. Lock `link_payload_config.qa_client_cta_density` as the single owner; do not leave an alternate orchestrator-derived placement in the plan. Spell out the `site_type_distribution` object changes instead of saying "extend the enum" generically. Call out both `pbn-network-config.schema.json` site-type enum locations, the `ledger.schema.json` enum, Leaf 2, Leaf 4, and the orchestrator in the cross-leaf identity fixture. Also keep the `templateByType` `local_qa` entry as an explicit Leaf 2 deliverable, because that is a concrete runtime halt path.

I still disagree with changing the global `body_link_excluded_kinds` default. Claude is right that QA should not place ordinary body links on `topic_cluster` and `geo_cluster`, but that does not require mutating the existing global default. The regression contract is stricter than "probably no old page kind uses those names." Foundation defaults are part of the network configuration surface. The smaller and safer implementation is a QA-scoped exclusion: `link_payload_config.local_qa_body_link_excluded_kinds` or an equivalent content-weaver rule applied only when `site_type === "local_qa"`. That gives Claude the desired QA behavior without changing the baseline config semantics for existing networks.

The main unresolved disagreement is dilutors. Claude argues that existing authority-site dilutors should continue on `local_qa.*` pages and be exempt from the single-client audit. I do not think that fits the current brief. The plan says every external `<a href>` from `local_qa.*` pages must equal the network's configured client target, and the user intent snapshot explicitly says "no third-party outbound links." That is not just a competitor-link ban. A dilutor exception would be a material policy change because it allows third-party outbound links on the one site type selected specifically for single-client purity.

The synthesis should therefore choose one of two explicit paths, not leave the contradiction implicit. My recommendation is the stricter path: `local_qa` opts out of dilutor planning, content-weaver emits no non-client external anchors on QA pages, and Leaf 9 rejects every external non-client URL whether it came from JSON-LD, explicit CTA insertion, or a generic outbound-link/dilutor mechanism. This matches the written operator constraint and is easier to audit because the rule has no provenance exception. The tradeoff is a potential footprint difference, but that is already accepted by choosing a structurally distinct QA site type with `Answer.author` as the backlink mechanic.

If synthesis wants Claude's narrower interpretation instead, it must be recorded as an operator decision that weakens the current brief: "single-client" would mean only client CTA links and `Answer.author` links, while approved dilutors remain allowed. That path also needs implementation proof that the audit can distinguish dilutor-generated anchors from other external anchors after rendering. Without durable provenance in the rendered artifact or ledger, an audit-side exception is too easy to turn into a blanket allowlist for third-party URLs.

One more precision point: compare against the normalized `client.primary_site` origin, not the registrable domain. "Same domain" can accidentally admit sibling subdomains that were never configured by the operator. Normalize once, persist or pass the exact allowed client origin, and make all `local_qa` external URL checks use that value. Any future need for additional client-owned domains should be a separate allowlist issue, not an inference from the hostname.

Net: adopt Claude's concrete schema and placement tightenings, but keep QA link exclusions scoped to QA and preserve the brief's strict no-third-party-outbound rule for `local_qa` unless the operator explicitly chooses a dilutor exception during synthesis.

## Addendum Log

- 2026-05-10: Initial independent planning position written from `planning/plan.md` and live repo scan. Targeted `local_directory`. Key added findings: include foundation schemas and `design-pick-from-pool` coverage, and protect Leaf 2 determinism by site-type-scoping new archetype eligibility.
- 2026-05-10: Rebuttal addendum written against Claude's independent `local_directory` position. Agreed with the core directory plan; pushed back on hedged `business_detail` schema (recommending lower-risk v1 without `AggregateRating`/`Review[]`); strengthened audit-runtime, design-picker, and foundation-schema coverage as required deliverables.
- 2026-05-10: Plan synthesis completed for `local_directory`; issue advanced to `P-synth-`.
- 2026-05-10: Operator scrapped `local_directory` direction entirely after recognizing the framework-wide single-client constraint is incompatible with multi-business directory schema. Pivoted to `local_qa`. Body of this file reset to placeholder; the prior reasoning trail is preserved here in the addendum log only.
- 2026-05-10: New independent planning position written for `local_qa` from the rewritten `planning/plan.md` and live repo scan, without reading `planning/claude.md`. Key added findings: prefer existing `client.primary_site` over a duplicate `client_domain`, keep expert identity in foundation client config, and place CTA density in link/orchestrator policy rather than Leaf 4's per-site sitemap core.
- 2026-05-10: Rebuttal addendum written against Claude's independent `local_qa` position. Main response: accept Claude's `client.primary_site`, foundation expert identity, and `link_payload_config` corrections; require QA-specific link exclusions, conditional QA CTA density, and exact-origin single-client matching to preserve existing-site regression guarantees.
- 2026-05-10: Second-round rebuttal addendum written at user's explicit request against Claude's rebuttal. Accepted Claude's concrete schema-shape and placement tightenings; maintained QA-scoped link exclusions instead of global default mutation; rejected a silent dilutor exception because the current brief explicitly says no third-party outbound links on `local_qa.*`; recommended strict local_qa opt-out from dilutor planning unless synthesis records an explicit operator decision to allow approved dilutors.
