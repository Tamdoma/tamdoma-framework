# Seeded Framework Issue

## User Intent Snapshot

An operator ran the `technical-seo-audit` blueprint (seo workspace) against a live site, fixed the findings, redeployed, and re-crawled to verify. The verification re-crawl reported "zero structured data" on every page even though the live site demonstrably served valid JSON-LD on every page. The operator wants the framework audit to stop emitting this confident false-negative.

## Observed Symptom

The `seo-spider-crawl` phase produces a `structured_data_all.csv` export whose rows are uniformly empty (`Total Types = 0`, `JSON-LD URLs = 0`, zero validation errors) for all crawled HTML pages. The downstream `seo-analysis` phase ingests that export and emits a `structured-data-summary` finding stating no structured data exists on any page. Direct out-of-band inspection of the same live pages showed valid JSON-LD present on every page type. The audit deliverable therefore reported a problem that did not exist, and a later verification re-crawl could never clear it regardless of the site's true state.

## Expected Behavior

When the crawl does not actually capture structured-data extraction, the audit pipeline must not present "0 structured data" as a factual finding. It should either (a) capture structured data faithfully so the finding reflects reality, or (b) classify the missing capture as a data gap (`data_not_available`) so triage surfaces "structured data was not extracted" rather than "the site has none." An evidence-based audit must never let an un-captured signal masquerade as a confirmed-absent signal.

## Violated Framework Intent

The `test-audit-technical-seo` skill advertises structured data as a covered validation dimension and binds a `structured-data-summary` finding category with severity and fixability rules. Its own ingest discipline requires emitting `data_not_available` when an input is missing rather than inventing facts, and prohibits vague or misleading findings. The framework intent is that audit findings are evidence-backed and that absent evidence is reported as a gap, not as a confirmed negative. A confident "zero structured data" finding derived from an export that never extracted structured data violates that intent.

## Why This Is Framework-Owned

The defect is wholly inside framework software and needs no consumer-app internals to fix:

- The crawl request that names the structured-data export tab without enabling structured-data extraction lives in the `seo-spider` integration (a framework-owned `cli-shellout` integration under `integrations/`).
- The classification gap that cannot tell "not extracted" from "genuinely absent" lives in the `test-audit-technical-seo` skill's `validation/spider-findings-ingest` subroutine.

The consumer site only served as the evidence that exposed the mismatch; nothing about the fix depends on that site.

## Broken Systemic Contract

There is an unstated contract between the `seo-spider-crawl` phase and the `seo-analysis` phase: an export named in the crawl request is assumed by the ingest subroutine to be a faithful representation of the crawled site. That contract breaks for any export tab whose underlying extraction is opt-in in the crawler. The crawl requests such a tab but does not enable its extraction, so the tab is emitted present-but-empty. The ingest subroutine's `data_not_available` rule enumerates only a fixed set of conditional handlers and does not include the structured-data handler, so a present-but-empty export is indistinguishable from a true zero and is recorded as a factual finding. The crawl→analysis handoff thus carries a semantically void artifact that the analysis phase trusts as real evidence.

## Scope Of The Framework Problem

- Primary: structured-data extraction is requested as an export tab but never enabled as a crawl extraction setting in the `seo-spider` integration's crawl configuration.
- Secondary and systemic: the ingest subroutine cannot represent "export present but its extraction was not enabled," so the gap is invisible to triage. This class extends to any crawler signal whose extraction is opt-in (for example structured data, and potentially content-quality and performance signals) that the integration lists as an export tab without turning on the corresponding extraction.
- Out of scope: consumer-app schema implementation, the specific site, and any non-`seo-spider` audit path.

## Recommended Direction

1. In the `seo-spider` integration crawl configuration, enable Screaming Frog structured-data extraction (JSON-LD / Microdata / RDFa) wherever the `Structured Data:All` export tab is requested, so the export reflects the crawled HTML. Apply the same "tab requires its extraction enabled" rule to any other opt-in-extraction tab the tiers request.
2. In `validation/spider-findings-ingest`, close the blind spot so a present-but-empty extraction-dependent export is classified as `data_not_available` (extraction not enabled / not captured) rather than a confirmed zero, mirroring the existing conditional-handler discipline already applied to other optional exports.
3. Keep the two layers honest about each other: the analysis phase should never assert a confirmed-absent finding for a signal the crawl phase did not actually capture.

## Acceptance Criteria

- A crawl that requests the structured-data export tab captures real structured-data extraction, so a page carrying valid JSON-LD is reported as containing structured data.
- When structured-data extraction is not captured for any reason, the audit deliverable reports a data gap for structured data instead of a confident "zero structured data" finding.
- The ingest subroutine's coverage rules explicitly account for extraction-dependent exports so the missing-extraction case is representable and tested.
- A verification re-crawl of a site that genuinely has structured data clears the structured-data finding.

## Constraints And Exclusions

- Framework-owned only. Exclude any consumer-app remediation, the specific consumer site, and consumer file paths from scope.
- Do not weaken or remove existing structured-data severity/fixability rules; the goal is faithful capture plus a representable gap state, not suppression of real findings.
- Limit scope to the `seo-spider` integration crawl configuration and the `test-audit-technical-seo` ingest/triage contract. Do not redesign unrelated audit dimensions.
- This report is pre-planning diagnosis only; it stops before dual-consult planning.

## Sanitized Evidence Summary

During a `technical-seo-audit` verification re-crawl, the crawl phase emitted a structured-data export with all-zero rows while the live pages served valid JSON-LD, and the analysis phase reported a confident "no structured data" finding. The crawl requested the structured-data export tab without enabling structured-data extraction, and the ingest subroutine had no rule to treat the resulting empty export as a data gap, so an un-captured signal was presented as a confirmed-absent signal.

## Framework Context Anchors

### Skills
- `.claude/skills/test-audit-technical-seo/` — owns the audit; advertises structured data as a covered validation dimension and binds the `structured-data-summary` finding category.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — the `structured-data` handler and the `data_not_available` conditional-handler list that omits structured data.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — severity/fixability rules for `structured-data-summary`.

### Documentation
- `.claude/docs/reference-index.md` — lookup map.
- `.claude/docs/framework-overview.md` — workspace → blueprint → phase → skill → subroutine model and the integrations layer.
- `.claude/docs/architecture.md` — ownership model and the service-vs-integration / `cli-shellout` integration boundary.

### Workflow
- None consulted beyond the reference index for this report.

### Principles
- `.claude/skills/_principles/principles-test.md` — testing/audit/verification standards (referenced as the relevant standard for evidence-based findings; not re-read this turn).

### Root Artifacts
- `integrations/seo-spider/shared.ts` — crawl export tiers; the `full` tier requests the `Structured Data:All` export tab without enabling structured-data extraction.
- `integrations/seo-spider/commands/resolve.ts` — verification re-crawl command that inherits the same export-tier configuration.

## Doc/Code Tensions

- `test-audit-technical-seo` documents structured data as a covered audit dimension and the ingest subroutine commits to emitting `data_not_available` for missing inputs, but the live ingest contract's `data_not_available` rule enumerates only `content`, `pagination`, `hreflang`, `javascript`, and `pagespeed` — structured data is absent, so a present-but-unextracted structured-data export bypasses the documented gap-reporting discipline and is recorded as a confirmed-zero finding.
- Terminology resolved against the vocabulary surfaces: the discovery-time "audit pack" is the analysis-phase **deliverable**; "the crawl" is the **`seo-spider-crawl` phase**; the consumer-runtime finding identifier was dropped in favor of the framework **`structured-data-summary`** finding category.
