# Disavow Rules Adopted

Retrieval date for web sources: 2026-05-03.

## Inclusion rules

### Rule: tier-primary-toxic-tail

- Rule ID: `tier-primary-toxic-tail`
- Adoption status: adopted
- Applies to: detector [16] rows from `raw/toxic-links.csv`.
- Candidate entries:
  - Target-scope Tier 1, Tier 2, and Tier 3 rows enter the candidate pool.
  - Tier 0 rows do not enter the candidate pool.
  - No [16] row emits a disavow line by itself, including Tier 3.
  - [16] candidates render only when a same-source-host [15] or [08] detector also supports the line.
- Entry type: `domain`, unless a future upstream row provides a URL-specific finding under an adopted URL rule.
- Provenance:
  - Local patent kit: `kit/patent-reference/us-8577893.md`, `us-8407231.md`, `us-7603345.md`, and `us-10235423.md`.
  - Local [16] tier contract: `kit/toxicity-rules/`.
- Rationale: [16] maps toxic-tail evidence to patent-bound tiers before [11] decides whether the domain has enough independent detector agreement to write an upload line.

### Rule: anchor-content-mass-spam

- Rule ID: `anchor-content-mass-spam`
- Adoption status: adopted
- Applies to: normalized in-window backlink anchors.
- Escalation:
  - The same normalized anchor (lowercase, whitespace collapsed, no word stripping) of at least 200 characters on at least 10 distinct exact source hosts escalates the row to Tier 3 with reason `anchor-mass-spam`, even when the anchor names the target.
  - URL-only anchors are excluded.
  - The escalation renders only with a second detector family; in practice [15] high or critical on the same source host.
- Rendered lines carry the reason label `automated mass spam, likely ignored by Google`.
- Provenance: `issues/chart/backlink-audit-run/forks/disavow-scope.md` (operator 2026-10-12, Q1 1a).
- Rationale: a mass-distributed promotional anchor across many hosts is machine-placed spam; a missed unsolicited spam link costs little while a disavowed good link costs traffic, so the label keeps review framing.

### Rule: link-grade-target-scope-consensus

- Rule ID: `link-grade-target-scope-consensus`
- Adoption status: adopted
- Applies to: target-scope [15] normalized `LinkGradeFinding[]` where `grade == "high"` or `grade == "critical"`.
- Candidate entries:
  - High and critical findings are domain candidates by default.
  - Multiple [15] findings on the same exact source host collapse to one detector contribution.
  - Competitor-scope [15] findings never enter the candidate pool.
- Sponsored/UGC rule:
  - Sponsored and UGC findings are not blanket-dropped.
  - When `link_summary.link_type` is `sponsored` or `ugc` and matched [15] signals do not include `is_spam === true`, rendering requires a same-source-host [16] Tier 2/3 signal or a same-source-host [08] source-topicality signal.
  - If that stricter corroboration is absent, keep the candidate in the single-detector review pool and do not write it to `disavow.txt`.
- Entry type: `domain`.
- Provenance:
  - [15] owns vendor-source provenance through `LinkGradeFinding.rule_hits[].citation_chain`.
  - Google Search Central link-attributes documentation distinguishes paid placements and user-generated content from ordinary links.
  - Ahrefs vendor documentation rejects a single predefined backlink toxicity metric and recommends judging lower-quality links through multiple report filters.
- Rationale: [11] consumes [15]'s normalized finding shape. It does not encode vendor-native field names or re-research vendor signals.

### Rule: topicality-corroborated

- Rule ID: `topicality-corroborated`
- Adoption status: adopted
- Applies to: detector [08] `PatentFinding[]` where `detector_id == "patent-source-topicality"`.
- Candidate entries:
  - A source-topicality finding enters the candidate pool.
  - It renders only when corroborated by a same-source-host [16] toxic-tier candidate or same-source-host [15] high/critical finding.
- Entry type: `domain`.
- Provenance:
  - `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/patent-source-topicality.md`.
  - `.claude/skills/test-audit-backlink-portfolio/libraries/patent-finding-contract.md`.
  - Local patent kit entries `us-7603345` and `us-10235423`.
- Rationale: source-topicality alone is an interpretive signal. Corroboration keeps the disavow file conservative.

### Rule: two-detector-consensus-gate

- Rule ID: `two-detector-consensus-gate`
- Adoption status: adopted
- Applies to: the collapsed [16], [15], and [08] candidate pool.
- Candidate entries:
  - A candidate may render to `disavow.txt` and `disavow-cumulative.txt` only when it has at least two distinct detector families on the same exact source host (no root collapse, no PSL).
  - Distinct detector families are [16] toxicity tiering, [15] Ahrefs spam signals, and [08] patent-source-topicality.
  - [15] counts as one detector even when multiple high or critical link-grade findings share an exact source host.
  - Single-detector candidates are withheld from disavow files and retained for the team report.
- Provenance:
  - Every rendered line carries merged source IDs, rule IDs, and detector IDs from at least two detector families.
- Rationale: the safe-default disavow policy prevents one detector from authorizing a Google upload line by itself.

### Rule: tld-collapse-reviewer-only

- Rule ID: `tld-collapse-reviewer-only`
- Adoption status: adopted
- Applies to: TLD candidates where a TLD has at least five toxic candidates and at least a 95 percent toxic share against the full backlink export.
- Candidate entries:
  - TLD candidates stay in the shared candidate pool as `entry_type: "tld"`.
  - Only `disavow-tld-aggressive.txt` may render TLD candidates.
  - `disavow.txt` and `disavow-cumulative.txt` must filter TLD candidates out.
- Reviewer rendering:
  - TLD candidates render only as `#`-prefixed comment lines naming the TLD, the corroborated candidate count and the toxic share; no uploadable `domain:{tld}` token is emitted.
  - Runtime status: comment-only.
- Provenance:
  - John Mueller Bluesky post, 2026-03-06, gives `domain:abc` as the TLD-level token and warns that individual domains cannot be exempted.
  - Search Engine Roundtable, 2026-03-11, reports that the method is undocumented and cautioned as a broad action.
- Rationale: TLD collapse is useful only as a reviewer-only companion artifact because the action is broad and undocumented in the official GSC help page.

## File-format rules

The file-format rules below are sourced only from Google Search Console Help, Disavow links to your site, retrieved 2026-05-03.

### Rule: gsc-line-forms

- Rule ID: `gsc-line-forms`
- Adoption status: adopted
- Applies to: all rendered files.
- Valid emitted lines:
  - blank line
  - comment line beginning with `#`
  - bare URL line
  - domain line beginning with `domain:`
- Domain entries must strip protocol and path before render.
- URL entries preserve URL form and must not exceed 2,048 characters.

### Rule: gsc-file-limits

- Rule ID: `gsc-file-limits`
- Adoption status: adopted
- Applies to: all rendered files.
- The file must be `.txt`.
- Encoding must be UTF-8 or 7-bit ASCII.
- Maximum total size is 2 MB.
- Maximum total line count is 100,000, counting blank lines and comment lines.
- Headers, warnings, comments, and caveat banners count toward both limits.
- Overflow blocks the run with a named failure mode. The formatter must not silently truncate.

### Rule: gsc-property-replacement

- Rule ID: `gsc-property-replacement`
- Adoption status: adopted
- Applies to: `disavow-cumulative.txt`.
- Uploading a new property list replaces the existing property list.
- Therefore the cumulative file must preserve the prior submitted lines and union in new entries.
- Prior lines are deduped by normalized key, but the first-seen rendered line is preserved.

### Rule: gsc-caution-threshold

- Rule ID: `gsc-caution-threshold`
- Adoption status: adopted
- Applies to: all files and reviewer banners.
- Disavow output must state when the run lacks a justified disavow status.
- The subroutine reads `manifest.disavow_justification.status`; when it is not `justified`, every output file gets a top banner.
- Banner text must remain present. If the banner pushes the file over a limit, the run blocks.
