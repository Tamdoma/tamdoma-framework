# Seeded Framework Issue

## User Intent Snapshot

The operator has shared the canonical methodology that the satellite-network blueprint is supposed to encode. In that methodology the network is a uniform set of fake local-business websites that simulate locally-relevant niche-matched partnerships referring the target listing. The framework's current `satellite-network` foundation, blueprint, and skills instead encode a four-type portfolio (`fake_business`, `review_or_comparison`, `info_or_blog`, `local_qa`) and treat the mix as a required, validated, schema-enforced contract.

The intent is to align the framework's satellite-network surfaces (foundation schema, skill inputs, page-mix tables, page-schema mappings, audits, examples, and runbook prose) with the single-type methodology, so the framework stops asking the operator to declare a portfolio distribution that the methodology says should not exist.

## Observed Symptom

When the operator authors a `pbn-network-config.json` for a real campaign, the foundation schema and init-time invariants force the operator to populate `strategy.site_type_distribution` with four integer counts (one per site type) that sum to `package.size`. Downstream the framework then routes those sites through four distinct sitemap shapes, four page-kind mixes, four page-schema mappings, four cross-leaf negative fixtures, and four audit-known site-type enums. The operator is forced to materially diverge from the methodology in order to satisfy the framework's own contract, or to set three of the four counts to zero - which the methodology says is the correct configuration but the framework treats as a degenerate edge case rather than the default.

## Expected Behavior

The satellite-network foundation should encode the methodology as the contract: one site type. The operator should not be asked to declare a distribution. Site-type-driven branching across sitemap generation, page-schema mapping, content weaving, link planning, audit, and design-pool selection should collapse to the single fake-local-business path. The foundation schema, init invariants, page-mix tables, schema mapping, negative fixtures, audits, examples, and runbook prose should all describe one site type, with internal page-kind variety (home, service, service_city, about, contact, blog_post) preserved as intra-site structure rather than cross-site taxonomy.

## Violated Framework Intent

The framework's stated intent for the `satellite-network` blueprint is to implement the operator's authority-link methodology deterministically end to end. The published methodology evidence asserts that every referring site is a fully built-out local business website, because that is what the underlying ranking signal (location-prominence document count plus reference-context topical alignment) rewards. The framework violates that intent by promoting `review_or_comparison`, `info_or_blog`, and `local_qa` to first-class site types alongside `fake_business`, encoded as a required schema enum, a required init-time distribution invariant, a four-cell page-mix table, a four-cell page-schema mapping, and a network-comparison audit that assumes mixed-type sibling sites. The framework's contract therefore models a portfolio strategy that the methodology does not endorse, and forces every consumer to declare a distribution against that incorrect model.

## Why This Is Framework-Owned

The site-type taxonomy is framework-owned in every surface that exposes it: the foundation schema (`pbn-network-config.schema.json`), the foundation README's init invariants, the per-skill input contracts (`arch-randomize-pbn-anatomy` and `arch-discover-page-schema` both register `site_type` as a required enum input with four values), the data tables (`page-mix-tables.json`, `mapping.json`, `parent-child-rules.json`, `sitemap.schema.json`), the audit enums (`test-audit-pbn-network` cross-leaf enum inventory), the negative-fixture corpus (cross-site-type schema-leak fixtures), the network-config examples (including a dedicated `pbn-network-config.local-qa.example.json`), and the foundation runbook prose. No consumer project owns any of those surfaces. The defect is the framework's model of what a satellite network is, not how any single consumer wires its own data into that model.

## Broken Systemic Contract

The foundation contract `strategy.site_type_distribution sums to package.size` is the canonical broken systemic contract. It asserts that a satellite network is a typed-portfolio object whose cardinality is partitioned across four discrete site types. The methodology asserts that a satellite network is a uniform-type object whose cardinality is just the site count. The schema enforces the partition; the methodology forbids the partition; downstream skills branch on the partition; audits validate the partition. Everything below the foundation contract has been built on a model that does not exist in the methodology.

Secondary contract surfaces that inherit the same defect:

- `arch-randomize-pbn-anatomy` registers `site_type` as a required enum input with four values and dispatches on it for page-mix selection and parent-child rules.
- `arch-discover-page-schema` registers `site_type` as a required enum input with four values and dispatches on it for top-entity choice and forbidden-entity enforcement.
- `test-audit-pbn-network` carries a cross-leaf enum inventory that fixes the four-value taxonomy.
- The runbook and foundation README describe network strategy in terms of a four-way distribution.

## Scope Of The Framework Problem

The framework problem is a taxonomy collapse: four satellite-network site types collapse to one. The collapse touches the foundation schema, the four affected skill input contracts, the four affected data tables, the audit enum surface, the cross-site-type negative-fixture corpus, the two example network configs, and the foundation runbook prose. The collapse is a foundation-schema migration boundary and requires a `_schema_version` bump on `pbn-network-config.schema.json` (currently `0.4.0`). The collapse does not touch the operator command surface, the deploy gates, the drip cadence engine's scheduling contract, the link-payload contract, the anchor-distribution contract, the cross-link mode, the dilutor mechanics, the editorial justification protocol, the audit's quality-gate rules other than the cross-leaf enum, the teardown contract, or any operator-tooling design-system surface. Internal page-kind variety inside a fake-local-business site (home, service, service_city, about, contact, blog_post) is intra-site structure and is explicitly out of scope.

## Recommended Direction

Treat the satellite network as a uniform-type object. Replace `strategy.site_type_distribution` with a single integer site-count derived from `package.size`, or remove the field entirely and let `package.size` carry the cardinality alone. Drop `site_type` from `arch-randomize-pbn-anatomy` and `arch-discover-page-schema` input contracts; inline the fake-local-business cell as the only path. Reduce `page-mix-tables.json`, `mapping.json`, and `parent-child-rules.json` to their fake-business cells. Retire the three non-fake-business example fixtures and negative-leak fixtures from `arch-discover-page-schema`. Retire `pbn-network-config.local-qa.example.json` as an example. Bump `pbn-network-config.schema.json` to `_schema_version: 0.5.0` and document the migration. Update `test-audit-pbn-network`'s cross-leaf enum inventory to one value. Update the foundation README's init-invariant section to drop the distribution invariant. Add a short prose anchor in the foundation README that names the methodology and explains why the framework's network is uniform.

Treat this as a foundation-schema migration coordinated through `consult-issue` and then `implement-issue`, because the change fan-out crosses ~47 framework files and four skill contracts.

## Acceptance Criteria

- `pbn-network-config.schema.json` no longer requires four site-type counts; the operator does not declare a distribution.
- `_schema_version` on `pbn-network-config.schema.json` bumps with a migration note in the implementing issue.
- `arch-randomize-pbn-anatomy` does not accept `site_type` as a required input and produces fake-local-business sitemaps directly.
- `arch-discover-page-schema` does not accept `site_type` as a required input and produces fake-local-business schema payloads directly.
- `page-mix-tables.json`, `mapping.json`, `parent-child-rules.json`, and `sitemap.schema.json` describe one site type.
- Negative-fixture corpus for cross-site-type schema leaks is retired.
- `pbn-network-config.local-qa.example.json` is retired and `pbn-network-config.example.json` is rewritten so that all sites are fake local businesses.
- `test-audit-pbn-network`'s cross-leaf enum inventory and audit rules no longer enforce a four-value taxonomy.
- The foundation README and runbook describe a uniform-type satellite network and name the methodology that justifies it.
- No skill, hook, schema, or test references `review_or_comparison`, `info_or_blog`, or `local_qa` as satellite-network site types after the change.

## Constraints And Exclusions

- Do not change the link-payload contract, the anchor-distribution contract, the dilutor mechanics, the cross-link mode, or the body-link target unsatisfied policy.
- Do not change the drip cadence scheduling contract, the operator command surface, the approval-checkpoint contract, the deploy gate, the teardown contract, or the audit-evidence TTL.
- Do not collapse page kinds inside a fake-local-business site; intra-site page-kind variety is out of scope.
- Do not delete historical example files silently; retire them with a migration note that survives the schema-version bump.
- Do not introduce app-specific remediation in any consumer-project repo as part of this framework issue; consumer apps consume the corrected foundation contract once it ships.
- Do not change Schema.org type-purity enforcement for fake-local-business pages; the enforcement is correct and only the surrounding taxonomy needs to collapse.

## Sanitized Evidence Summary

The operator surfaced a canonical methodology brief that describes a satellite network as a set of niche-matched, locally-relevant websites simulating local-business partnerships. Inside the framework, the foundation schema's `strategy.site_type_distribution` block requires four counts and the foundation README declares that those counts must sum to `package.size`. Two architecture skills register `site_type` as a required four-value enum input, and downstream data tables, page-schema mappings, audit enums, negative fixtures, and example configs all inherit the same four-value model. The methodology and the framework contract disagree about whether a satellite network is a partitioned portfolio or a uniform-type object; the framework currently asserts the partition that the methodology forbids.

## Framework Context Anchors

### Skills

- `.claude/skills/arch-randomize-pbn-anatomy/SKILL.md`
- `.claude/skills/arch-randomize-pbn-anatomy/data/page-mix-tables.json`
- `.claude/skills/arch-discover-page-schema/SKILL.md`
- `.claude/skills/arch-discover-page-schema/mapping.json`
- `.claude/workspaces/seo/satellite-network/README.md`
- `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`

### Documentation

- `.claude/docs/reference-index.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted for this seed.

### Root Artifacts

- None consulted for this seed.

## Doc/Code Tensions

- `.claude/workspaces/seo/satellite-network/README.md` declares the init-time invariant `strategy.site_type_distribution sums to package.size`, asserting a typed-portfolio model. The operator-supplied methodology brief asserts a uniform-type model. The README codifies a contract the methodology does not endorse; the README and the methodology must be reconciled in the implementing issue.
- `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.local-qa.example.json` ships `local_qa` as a worked example, which materially conflicts with the methodology. The example exists only because the schema currently treats `local_qa` as a first-class site type.
- `.claude/skills/arch-discover-page-schema/fixtures/negative/info_or_blog-localbusiness-leaks.json` and `review_or_comparison-localbusiness-top-level.json` exist to guard against `LocalBusiness` leaking into non-fake-business site types. Under the uniform-type model the guard target disappears, but the negative-fixture corpus still asserts it. The fixtures and the methodology disagree about what kinds of pages can ever exist in a satellite network.
