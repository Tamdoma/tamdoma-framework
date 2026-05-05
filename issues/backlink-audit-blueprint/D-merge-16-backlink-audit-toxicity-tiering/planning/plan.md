# Planning Plan — 16 backlink-audit-toxicity-tiering

## User Intent Snapshot

**Requested change.** Encode the four-tier patent-grounded toxicity classification from the sample audit methodology as a framework subroutine. Produce a per-link toxicity CSV that becomes the canonical disavow input for [11]'s `analysis/disavow-tail-build`. Ship a `kit/spam-signals/` reference of vendor tokens, Telegram patterns, and generic anchors. Ship a `kit/toxicity-rules/` reference that pins each tier definition to its patent citation.

**Outcome sought.** Every link in `BacklinkPull.links` that falls inside the toxicity window receives exactly one of Tier 0 / Tier 1 / Tier 2 / Tier 3, with `reason` and `cluster` fields. The classifier writes `seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv` and a paired `raw/toxic-links-summary.json`. [11]'s disavow builder consumes the CSV as the canonical toxicity-detector input, joined with [15]'s Ahrefs `LinkGradeFinding[]` and [08]'s patent-source-topicality findings under the live two-detector consensus rule. The sample run's `toxicity_report.py` becomes a documented framework subroutine; the constants (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, cluster mapping) become per-target manifest inputs.

**Why this matters now.** The original 15-issue decomposition produced a 5-bucket anchor distribution ([06]) and a 6-grade Ahrefs SS classification ([15]). Neither is the 4-tier toxicity classification the portable methodology actually used to produce a defensible disavow file. Without [16], [11]'s candidate pool either falls back to heuristic-only inputs (regression to folklore) or runs against the SS grader alone (regression away from patent-grounded reasoning). [16] is the explicit bridge between classified anchors and patent-cited toxicity tiering, feeding [11]'s consensus gate as one of the three required detector families.

**Constraints and exclusions.**
- Four tiers only: Tier 0 (clean), Tier 1 (exact-match keyword), Tier 2 (programmatic concatenation), Tier 3 (direct spam). Any fifth- or sixth-tier extension is out of scope.
- Each Tier 1/2/3 binds to at least one patent `citation_key` resolvable through `kit/patent-reference/INDEX.md` ([02]). Tier 0 is residual and carries no patent citation.
- The classifier consumes free-text stripping from `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` ([06]). It does not re-implement the regex order.
- Site config (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, cluster mapping, competitor-domain tokens, body-scrape sentinels) is per-target manifest, owned by [04]'s `prep/target-resolution.md`. The kit ships site-agnostic constants only (`SPAM_VENDOR_TOKENS`, `TELEGRAM_PATTERNS`, `GENERIC_ANCHORS`).
- First-seen window default is 90 days (per user direction: quarterly cadence). Per-target manifest may override.
- Target-only scope. The classifier does NOT run on competitor pulls. "Competitor-domain hit" inside Tier 3 means a target backlink whose anchor or referring page contains a token from `target_site_tokens.competitor_domain_tokens`; it is not permission to dispatch the classifier over competitor pulls.
- [16] is a detector, not a renderer. It produces the toxicity CSV and summary; [11] is the sole disavow-file renderer, and no Tier 1/2/3 row alone authorizes a `disavow.txt` line.
- Per-link CSV is a raw-folder artifact. [14]'s promotion list excludes it (alongside disavow files).
- The portable methodology document (`issues/fixture-service.test-toxic-link-methodology_2026-04-29.md`) and `.spec/workspaces/seo/logs/toxicity_report.py` are not present in this worktree. This planning brief is the canonical specification of the four tiers, the evaluation order, the free-text stripping consumption, and the harvested token lists. Implementation may not claim parity with the Python script — it implements this brief.

**Decision trigger.** Both consultants converge on tier definitions and patent bindings, kit composition (spam-signals + toxicity-rules), per-target manifest schema, free-text stripping consumption from [06]'s library, the 90-day window default, the per-link CSV column set, the JSON summary artifact and schema, and the integration shape with [11] (candidate-pool input under two-detector consensus, not single-detector render authority). User approves this synthesized brief before I-draft.

## Scope

In scope:

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` — single-file analysis subroutine (matches the live skill convention) that reads `BacklinkPull.links`, applies the 4-tier classifier, and emits `ToxicLinkRow[]` plus `raw/toxic-links.csv` plus `raw/toxic-links-summary.json` plus `manifest.toxicity_summary`.
- `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/` — tier definitions with patent citations, evaluation order, free-text stripping reference.
- `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/` — site-agnostic constants: `SPAM_VENDOR_TOKENS`, `TELEGRAM_PATTERNS`, `GENERIC_ANCHORS`.
- Per-target manifest extension in [04]'s `prep/target-resolution.md`: `target_site_tokens` block plus `toxicity_window_days` field (default 90) — confirm or extend the existing schema, do not invent a parallel config path.
- Per-link CSV deliverable (`raw/toxic-links.csv`) with column shape and ordering rules.
- Paired JSON summary deliverable (`raw/toxic-links-summary.json`) with fixed schema; identical payload to `manifest.toxicity_summary`.
- Cross-reference back-edits to [04], [06], [10], [11], [12], [13], [14], [15].

Out of scope:

- The 5-bucket anchor classification ([06]).
- Ahrefs SS-based grading ([15]).
- Patent-source-topicality detector ([08]).
- The disavow files themselves ([11] — `disavow.txt`, `disavow-tld-aggressive.txt`, `disavow-cumulative.txt`).
- Justification gate ([04]'s `prep/justification-gate.md`).
- Free-text stripping algorithm itself ([06]'s `libraries/free-text-stripping.md`).
- A broader subroutine-layout migration. [16] uses the existing single-md-file convention.

## Non-goals

- Do not introduce a fifth tier. The methodology is explicit on four.
- Do not consume Ahrefs SS as a tier-determining input. [16]'s tiers are anchor-pattern driven; SS reasoning belongs to [15].
- Do not bake site-specific tokens into the kit. The core-service vocabulary is not the kit's vocabulary.
- Do not run the classifier on competitor pulls. Competitor disavow is not a deliverable.
- Do not write the disavow files. That is [11]'s job.
- Do not let any Tier 1/2/3 row render into `disavow.txt` on its own. Two-detector consensus at [11] is the rendering gate.
- Do not reference `spam_score_raw` or any `SS<30` threshold. [15]'s live contract deliberately omits raw spam scores; sponsored/UGC handling uses [15]'s `is_spam` plus [16] Tier and [08] topicality, not numeric spam-score thresholds.
- Do not introduce a nested `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` directory shape. Match the existing single-md-file convention used by `disavow-tail-build.md`, `anchor-classification.md`, etc.

## Deliverables

### Tier definitions

Stored under `kit/toxicity-rules/` with one file per tier, indexed by `INDEX.md`:

| Tier | Description | Patent `citation_keys` |
|---|---|---|
| Tier 0 | Clean. Branded, naked URL, generic, fallthrough. Residual class. | None — residual. |
| Tier 1 | Exact-match keyword anchors. After URL → bare-domain → brand stripping, the residual is a service keyword (with optional location). | `us-8577893`, `us-8407231` |
| Tier 2 | Programmatic concatenations of `[domain] + [keyword] + [location]` or `[brand] + [keyword] + [location]`. | `us-8577893` |
| Tier 3 | Direct spam: Telegram channel injections, SEO-vendor sales blurbs, body-content scrapes, competitor-domain injections in target backlinks. | `us-7603345`, `us-10235423` |

Each tier file (`tier-1.md`, etc.) carries:

```markdown
---
tier_id: tier-1
patent_citation_keys: [us-8577893, us-8407231]
description: Exact-match keyword anchor after URL/domain/brand stripping.
---

## Mechanism summary
US 8,577,893 (Patterson and Haahr) ranks based on reference contexts; sudden-surge
counts on a fingerprint window. Exact-match keyword anchors at scale form the
surge fingerprint this patent algorithmically discounts.
US 8,407,231 scores documents based on link-based criteria including anchor-text
first-appearance and change date.

## Detection-pattern hooks
After free-text stripping (URL → bare-domain → brand) via
libraries/free-text-stripping.md:
- Free-text residual contains any token from target_site_tokens.service_tokens.
- No domain or brand string survives stripping.

## Caveats
A single exact-match anchor is not toxic. Tier 1 is a per-link signal that aggregates
into [11]'s disavow decision under the two-detector consensus rule. The patent's
claim is algorithmic discounting at the index level — not "Google penalises sites
with this pattern." Speculative-mapping flags from kit/patent-reference/ propagate.

## Citation strings (for renderer)
- "(US 8,577,893 — Ranking based on reference contexts)"
- "(US 8,407,231 — Document scoring based on link-based criteria)"

## Source
kit/patent-reference/us-8577893.md
kit/patent-reference/us-8407231.md
```

### Evaluation order

Stored as `kit/toxicity-rules/EVALUATION-ORDER.md`. Deterministic, first-match-wins:

```
For each link in BacklinkPull.links where first_seen >= now() - toxicity_window_days:
  1. Tier 3 first (highest specificity, hard-flag patterns):
     a. Telegram pattern hit (anchor or referring URL contains t.me/ or telegram).
     b. Spam-vendor token hit (anchor contains any SPAM_VENDOR_TOKENS entry).
     c. Competitor-domain hit (anchor contains any target_site_tokens.competitor_domain_tokens entry).
     d. Long-form (>80 chars) anchor with no domain/brand match AND body-scrape sentinel hit.
  2. Strip free text (URL → bare-domain → brand) using libraries/free-text-stripping.md.
  3. Probe: has_domain, has_brand, has_service, has_location.
  4. Tier 2:
     a. has_domain AND has_service → "naked-URL concatenated with keyword".
     b. has_brand AND has_service AND has_location → "brand concatenated with keyword and location".
     c. has_brand AND has_service → "brand concatenated with service keyword".
  5. Tier 1: has_service AND NOT has_domain AND NOT has_brand → "exact-match keyword anchor".
  6. Tier 0:
     a. has_domain AND NOT has_service → "naked URL".
     b. has_brand AND NOT has_service → "branded".
     c. anchor in GENERIC_ANCHORS or anchor.length < 25 → "generic".
     d. fallthrough → "other".
  7. Cluster lookup: substring match of anchor against per-target cluster_taxonomy.
     Only Tier 1 and Tier 2 rows get a cluster_id. Tier 0 and Tier 3 cluster is empty.
```

Off-window rows are dropped at step 1 and never enter tier evaluation. They do not appear in the CSV, do not appear in the JSON summary, do not contribute to `by_tier`, and are not emitted as Tier 0. `total_in_window` makes the window-bound truncation visible to the analyst.

The order is part of the contract. Reordering changes tier assignments silently. The `anchor.length < 25` generic rule is intentionally placed late, after Tier 3, stripping, Tier 2, and Tier 1; first-match-wins prevents the rule from over-broad pre-emption.

### Per-link CSV deliverable

Path: `seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv`. Column order (fixed, sorted by `tier_sort_order` then by `first_seen` ascending):

```
Tier, Reason, Cluster, Anchor, Referring domain, Referring page URL, Target URL,
First seen, Last seen, DR, Type, Nofollow, Ahrefs Is spam, Platform, Page type
```

`tier_sort_order = {Tier 1: 0, Tier 2: 1, Tier 3: 2, Tier 0: 3}`. Tier 1 rows appear first because exact-match keyword surge is the most direct anchor-pattern signal an analyst spot-checks; Tier 0 last because it is the residual class.

`patent_citation_keys` is **not** a CSV column. It is on the in-memory `ToxicLinkRow` shape and is also resolvable from `kit/toxicity-rules/INDEX.md` by reading `tier_id`. Downstream consumers ([11], [12]) resolve patent citations at read time from the kit using the row's `Tier` value, not from a CSV column. This keeps the CSV stable across patent-kit updates and makes citation provenance durable through the raw-artifact boundary. The verification checklist requires explicit confirmation that [11] and [12] resolve citations from the kit and not from the CSV row.

### JSON summary deliverable

Path: `seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links-summary.json`. Schema:

```json
{
  "generated_at": "2026-05-04T12:00:00Z",
  "toxicity_window_days": 90,
  "total_in_window": 412,
  "by_tier": {
    "Tier 0": 287,
    "Tier 1": 64,
    "Tier 2": 48,
    "Tier 3": 13
  },
  "by_cluster": {
    "Repair": 18,
    "Core Service (general)": 22
  },
  "by_reason": {
    "exact-match keyword anchor": 64,
    "brand concatenated with service keyword": 31,
    "Telegram channel injection": 5
  }
}
```

`manifest.toxicity_summary` carries the same payload. The JSON file is the durable file artifact that [10]'s diff dimension pins to; the manifest block is the in-process source of truth for the same run. Both are written in the same pass and must always match. [10] consumes the JSON file; nothing in the framework should depend on parsing the manifest for the toxicity summary alone.

### Site config (per-target manifest, owned by [04])

The `target_site_tokens` block lives in the per-target manifest and is authored per audit. The kit does not ship per-vertical vocabulary. Example for the serviceco fixture:

```json
{
  "target_site_tokens": {
    "domain_tokens": ["serviceco.test", "service pro"],
    "brand_tokens": ["ServiceCo", "ServiceCo Inc"],
    "location_tokens": ["Metro", "RG", "Region", "Riverside", "Northfield", "Eastgate", "Westhaven", "West Region"],
    "service_tokens": ["core service", "service provider", "service work", "repair", "installation service", "inspection", "maintenance", "maintenance", "maintenance", "support", "consulting", "assessment", "scheduling", "planning", "follow-up", "urgent service"],
    "competitor_domain_tokens": ["competitor-a.test"],
    "body_scrape_sentinels": ["allergen-reducing", "fumigation services", "property managers rely", "service providers place sticky", "monitoring that catches", "stack treatments"],
    "cluster_taxonomy": {
      "Repair": ["repair"],
      "Installation Service": ["installation service", "installation", "install service"],
      "Inspection": ["inspection service", "inspection provider", "inspections", "inspection"],
      "Maintenance": ["maintenance", "maintenance service", "recurring service"],
      "Support": ["support"],
      "Consulting": ["consulting"],
      "Assessment": ["assessment"],
      "Scheduling": ["scheduling"],
      "Planning": ["planning"],
      "Follow-up": ["follow-up", "follow-up service"],
      "Urgent Service": ["urgent service", "urgent services"],
      "Service Provider (general)": ["service provider", "service work"],
      "Core Service (general)": ["core service"]
    }
  },
  "toxicity_window_days": 90
}
```

[04]'s `prep/target-resolution.md` is the schema owner. [16] consumes; it does not author.

### Site-agnostic kit constants

`.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/`:

- `INDEX.md` — entry index.
- `README.md` — kit composition, site-agnostic boundary, extension contract.
- `spam-vendor-tokens.md` — SEO-vendor sales-blurb tokens harvested from the sample run (`seoexpress.org`, `buybacklinks.agency`, `buyseolink.com`, `rankva.com`, `skylinkseo.com`, `exlinko.com`, `rankzly.com`, `seonexi.com`, `itxoft.com`, `seoboost.agency`, `fiverr`, `premium seo backlinks`, `guest post`, `guest posting`, `dr/da/tf`, `whitehat traffic`, `pbn`, `off-page seo`, plus the seed corpus's full harvested set). Each entry records provenance.
- `telegram-patterns.md` — `t.me/`, `telegram` substring patterns.
- `generic-anchors.md` — site-agnostic generic anchors (`website`, `visit website`, `click here`, `view website`, `view site`, `contact us`, `locations`, `view publisher site`, `visit publisher site`, …).

Site-specific tokens (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, cluster taxonomy, competitor tokens, body-scrape sentinels) are explicitly NOT in the kit and are documented as per-target manifest concerns in `kit/spam-signals/README.md`.

### Subroutine contract

Path: `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md`. Single markdown file with YAML frontmatter, matching the live skill convention. Frontmatter sketch:

```yaml
---
name: "analysis/toxicity-tiering"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Classify in-window target backlinks into the four-tier patent-grounded toxicity
  classification and emit the toxic-links CSV and summary.
inputs:
  required:
    - key: "backlink_pull"
      type: "object"
      description: "BacklinkPull from data/csv-normalise. target scope only."
    - key: "manifest"
      type: "object"
      description: "Per-target manifest containing target_site_tokens and toxicity_window_days."
outputs_written:
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv"
    type: "text/csv"
  - path: "seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links-summary.json"
    type: "application/json"
  - path: "[manifest_path]"
    description: "Manifest updated with toxicity_summary block."
outputs:
  - key: "toxic_link_rows"
    type: "ToxicLinkRow[]"
    description: "In-memory tiered link rows."
  - key: "toxicity_summary"
    type: "object"
    description: "manifest.toxicity_summary value."
runs_in_modes: [ahrefs-api, user-csv]
runs_in_scope: target-only
depends_on:
  - libraries/free-text-stripping
  - kit/toxicity-rules
  - kit/spam-signals
  - kit/patent-reference
failure_modes:
  - empty-window: continue, header-only CSV, summary.total_in_window: 0, manifest block populated.
  - missing-target-site-tokens: block.
  - kit-resolution-miss: block.
  - free-text-stripping-library-missing: block.
  - competitor-pull-dispatch: block (target-only guard).
---
```

`ToxicLinkRow` shape (in-memory):

```typescript
interface ToxicLinkRow {
  link_id: string;
  tier: "Tier 0" | "Tier 1" | "Tier 2" | "Tier 3";
  reason: string;
  cluster: string | null;
  anchor_text: string;
  referring_domain: string;
  referring_url: string;
  target_url: string;
  first_seen: string;
  last_seen: string;
  domain_rating: number;
  link_type: string;
  nofollow: boolean;
  ahrefs_is_spam: boolean;       // tie-breaker only; not tier-determining
  platform: string;
  page_type: string;
  patent_citation_keys: string[]; // resolved at runtime from kit/toxicity-rules/INDEX.md
}
```

### Threshold derivation

The 90-day window is the only configurable threshold in [16]. There are no per-rule numeric thresholds — tier assignment is pattern-presence, not magnitude-comparison. The methodology's failure modes (over-disavow, under-disavow) come from token-list errors and free-text-stripping bugs, not threshold drift. [13]'s test corpus calibrates token coverage and stripping order, not threshold values, for [16].

### Integration with [11] (rewritten)

[11]'s `analysis/disavow-tail-build` already requires three detector inputs as separate frontmatter keys: `toxic_links_csv` ([16]), `link_grade_findings` ([15]), and `patent_findings` ([08]). The live contract enforces same-root, two-detector consensus before any line renders into `disavow.txt`. [16]'s role is to populate the candidate pool with patent-cited Tier 1/2/3 rows; [16] does not authorize rendering on its own.

Concrete consensus rules carried forward from the live `disavow-tail-build.md`:

- Every rendered `disavow.txt` and `disavow-cumulative.txt` line carries at least two distinct detector provenance entries.
- [15] target-scope `high` and `critical` findings enter the candidate pool. Competitor-scope [15] findings never enter.
- [08] source-topicality findings require same-root-domain corroboration before rendering.
- Tier 1 alone, Tier 2 alone, Tier 3 alone never authorize a render.
- Sponsored/UGC links: when `link_summary.link_type` is `sponsored` or `ugc` and the matched [15] signal does not include `is_spam === true`, the row may render only when one same-root corroborating detector is **[16] Tier 2 or Tier 3**, **or [08] patent-source-topicality**. If the only second detector is **[16] Tier 1**, the row goes to the single-detector review pool with `withheld_reason: "sponsored-ugc-needs-tier-2-3-or-topicality"`. No `SS<30` or `spam_score_raw` threshold is involved; [15]'s live contract deliberately omits raw spam scores.

[11]'s `kit/disavow-rules/rules-adopted.md` documents this consensus. [16] does not encode disavow rendering rules; it encodes tier classification rules.

## Inputs reviewed

- `issues/fixture-service.test-toxic-link-methodology_2026-04-29.md` — referenced by the seed but **not present** in this worktree or the visible main checkout. This planning brief supersedes the missing source as the canonical specification.
- `.spec/workspaces/seo/logs/toxicity_report.py` — the Python script the methodology embedded; **not present** in this worktree. Implementation builds from this brief, not from the script.
- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `.claude/skills/test-audit-backlink-portfolio/kit/patent-reference/INDEX.md` ([02]) — patent `citation_keys`.
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/` ([05]) — substrate the classifier runs against.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/anchor-classification.md` ([06]) — the 5-bucket classifier and its frontmatter shape.
- `.claude/skills/test-audit-backlink-portfolio/libraries/free-text-stripping.md` ([06]) — shared stripping contract; URL forms → bare-domain → brand → whitespace → lowercase.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/ahrefs-spam-signals.md` ([15]) — augmenter relationship; the live `LinkGradeFinding` and `LinkGradeSummary` shapes; explicit absence of `spam_score_raw`.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/disavow-tail-build.md` ([11]) — live consensus contract that [16] feeds.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/prep/target-resolution.md` ([04]) — manifest schema owner for `target_site_tokens` and `toxicity_window_days`.
- Google Search Central documentation on Disavow (referenced indirectly via [11]'s research).

## Findings

- The 4-tier toxicity classification is a distinct concern from the 5-bucket anchor distribution. Both classify anchors but for different audiences and different downstream use. The 5-bucket distribution is for the report's anchor-distribution table; the 4-tier toxicity is for [11]'s candidate pool. Conflating them produces a brittle classifier with conflicting goals.
- The portable methodology's tier definitions are patent-grounded. Each tier maps to one or two patents; the kit makes those bindings explicit so the renderer can cite them and the source-citation validator can resolve them.
- The free-text stripping algorithm is the disambiguation engine for Tier 1 vs Tier 2 ("ServiceCo core service" → Tier 2 because brand+service; "core service" alone → Tier 1). This belongs in [06]'s shared library because [06] also needs it for branded-vs-exact-match disambiguation. Sharing avoids regex drift.
- The site-config split (per-target manifest for vocabulary, kit for site-agnostic constants) is the "reusing for another site" contract from the methodology. Without this split, every new vertical forks the subroutine; with it, every new vertical edits the manifest.
- Ahrefs `is_spam` is preserved as a tie-breaker, not a verdict. The methodology reports Ahrefs's classifier missed roughly 13 of 79 toxic rows in the sample run. [16] preserves this stance by treating `ahrefs_is_spam` as a CSV evidence column only — never as a tier-determining input.
- [11]'s consensus gate is the safe default for disavow authority. Anchor-pattern detectors miss legitimate sponsored content with keyword anchors; vendor-signal detectors miss patent-grounded surge fingerprints. Two-detector consensus prevents both failure modes.
- Patent citation provenance must remain durable across the raw-artifact boundary. Storing `patent_citation_keys` only in the in-memory `ToxicLinkRow` is unsafe because raw artifacts are the durable handoff between phases. Resolving citations at read time from `kit/toxicity-rules/INDEX.md` keyed by `Tier` keeps the CSV stable while preserving provenance.
- The methodology source files are absent from this worktree. The plan documents this and accepts itself as the canonical replacement; implementation does not need to chase the script down before proceeding.

## Judge synthesis

Both consultants converged on the architecture: [16] is a separate target-only row-level toxicity detector; tier vocabulary stays "Tier N"; free-text stripping is consumed from [06]'s shared library; per-target manifest owns vocabulary; 90-day default; two kits (toxicity-rules + spam-signals); patent citations resolve through [02]; competitor-domain hits are target-link evidence, not competitor-pull dispatch.

Five planning details needed resolution. All five collapse cleanly:

1. **Repo layout.** Codex flagged that the live skill uses single-md analysis subroutine files under `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/<name>.md`, not nested `SUBROUTINE.md` directories. Verified against `disavow-tail-build.md`, `anchor-classification.md`, `ahrefs-spam-signals.md`, etc. Adopted: subroutine and kit paths normalize to the live skill layout.

2. **Disavow authority.** Claude's main body said Tier 1/2/3 was "sufficient on its own"; the addendum log and Codex both said two-detector consensus. Verified against the live `disavow-tail-build.md`, which already requires `toxic_links_csv` + `link_grade_findings` + `patent_findings` as three separate detector inputs and enforces "every rendered line carries at least two distinct detector provenance entries." Adopted: [16] feeds the candidate pool; [11] is the sole renderer; no Tier alone authorizes a render. The "sufficient on its own" wording is removed.

3. **`raw/toxic-links-summary.json`.** Both consultants agreed the artifact must be defined explicitly. Adopted: file written alongside the CSV, schema fixed (`generated_at`, `toxicity_window_days`, `total_in_window`, `by_tier`, `by_cluster`, `by_reason`), payload identical to `manifest.toxicity_summary`. [10] pins to the file.

4. **Off-window CSV behavior.** Codex flagged that the plan did not commit to whether off-window rows appear in the CSV. Picked: off-window rows are dropped at the window filter and never enter tier evaluation. The CSV is an analyst spot-check artifact and a [11] input; loading off-window Tier 0 would defeat both purposes. `total_in_window` makes the truncation visible.

5. **Patent citation provenance.** Codex flagged that storing `patent_citation_keys` only in-memory is unsafe because raw artifacts are the durable phase boundary. Adopted: keep `patent_citation_keys` off the CSV row to keep the CSV stable across patent-kit updates, but make the resolution rule explicit — [11] and [12] resolve citations from `kit/toxicity-rules/INDEX.md` at read time keyed by the row's `Tier` value. Verification step added that asserts both consumers do this and that no in-memory-only path is required.

One additional precision on Codex's correction: Claude's risk section originally said sponsored/UGC links would be filtered by [15]'s `SS<30` baseline. The live `[15]` and `[11]` contracts deliberately omit `spam_score_raw`. The actual rule from `disavow-tail-build.md` is: sponsored/UGC links with `is_spam !== true` may render only when corroborated by [16] Tier 2/3 or [08] topicality; [16] Tier 1 alone is insufficient and the row goes to the single-detector review pool with `withheld_reason: "sponsored-ugc-needs-tier-2-3-or-topicality"`. The synthesized brief uses the live language.

Codex's note on the missing methodology source is accepted: the planning brief is the canonical specification. Implementation may not claim parity with `toxicity_report.py` because the script is not present; it implements this brief.

## Decision

The synthesized brief is execution-ready. Both consultants converged on every architectural decision; all five planning details collapsed by evidence rather than authorship. The plan now:

- Targets the live skill layout (single-md subroutine, kit dirs under the skill).
- Treats [16] as a candidate-pool detector and [11] as the sole renderer under two-detector consensus.
- Adds `raw/toxic-links-summary.json` with a fixed schema mirroring `manifest.toxicity_summary`.
- Excludes off-window rows from CSV and JSON.
- Resolves patent citations at read time from the kit, keyed by `Tier`.
- Uses the live `[15]`/`[11]` sponsored/UGC corroboration rule, not `SS<30`.
- Records that this brief supersedes the missing legacy methodology source.

No real fork remains. The plan awaits user approval before I-draft.

## Detailed checklist

**Workstream A — Toxicity-rules kit.**
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/toxicity-rules/INDEX.md` — index of tier files with `tier_id` → file path and `patent_citation_keys` per tier.
- [ ] `kit/toxicity-rules/tier-0.md` — clean (residual class, no patent citation).
- [ ] `kit/toxicity-rules/tier-1.md` — exact-match keyword (`us-8577893`, `us-8407231`).
- [ ] `kit/toxicity-rules/tier-2.md` — programmatic concatenation (`us-8577893`).
- [ ] `kit/toxicity-rules/tier-3.md` — direct spam (`us-7603345`, `us-10235423`).
- [ ] `kit/toxicity-rules/EVALUATION-ORDER.md` — deterministic order with worked examples.
- [ ] Each tier file follows the patent-kit schema (frontmatter + mechanism summary + detection-pattern hooks + caveats + citation strings + source links).
- [ ] All `patent_citation_keys` resolve through `kit/patent-reference/INDEX.md` ([02]).
- [ ] Speculative-mapping flags from [02]'s patent entries propagate to tier files.

**Workstream B — Spam-signals kit.**
- [ ] `.claude/skills/test-audit-backlink-portfolio/kit/spam-signals/INDEX.md`.
- [ ] `kit/spam-signals/README.md` — composition, scope, "site-agnostic" boundary, extension contract, explicit list of what is NOT in the kit (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, cluster taxonomy, competitor tokens, body-scrape sentinels).
- [ ] `kit/spam-signals/spam-vendor-tokens.md` — full seed-corpus harvested list with provenance per entry.
- [ ] `kit/spam-signals/telegram-patterns.md`.
- [ ] `kit/spam-signals/generic-anchors.md`.

**Workstream C — Toxicity-tiering subroutine.**
- [ ] `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` — single markdown file with frontmatter matching the live skill convention.
- [ ] Frontmatter declares inputs, outputs_written, outputs, runs_in_modes, runs_in_scope (`target-only`), depends_on (libraries/free-text-stripping, kit/toxicity-rules, kit/spam-signals, kit/patent-reference), failure_modes.
- [ ] Subroutine consumes free-text stripping from `libraries/free-text-stripping.md` — no duplicate regex.
- [ ] Subroutine reads tier rules from `kit/toxicity-rules/`.
- [ ] Subroutine reads site-agnostic constants from `kit/spam-signals/`.
- [ ] Subroutine reads per-target tokens from `manifest.target_site_tokens`.
- [ ] First-seen filter respects `manifest.toxicity_window_days` (default 90); off-window rows dropped before tier evaluation.
- [ ] Outputs: `ToxicLinkRow[]` in-memory; `raw/toxic-links.csv`; `raw/toxic-links-summary.json`; `manifest.toxicity_summary`.
- [ ] CSV column order fixed and documented in the subroutine file.
- [ ] CSV sort: Tier 1 → Tier 2 → Tier 3 → Tier 0, then by `first_seen` ascending.
- [ ] JSON summary schema documented in the subroutine file; payload identical to `manifest.toxicity_summary`.
- [ ] Target-only scope; explicit guard against competitor-pull dispatch.

**Workstream D — Cross-reference back-edits.**
- [ ] [04]'s `prep/target-resolution.md`: confirm or extend the manifest schema for `target_site_tokens` and `toxicity_window_days` (default 90). Do not invent a parallel config path.
- [ ] [06]'s `libraries/free-text-stripping.md`: documented as the canonical implementation; cited by [16].
- [ ] [11]'s `analysis/disavow-tail-build.md`: confirm `toxic_links_csv` is wired as a required input (already present); confirm two-detector consensus rule is the only render gate.
- [ ] [11]'s `kit/disavow-rules/rules-adopted.md`: document the tier-feeds-candidate-pool relationship; document that no Tier alone authorizes a render; document the sponsored/UGC corroboration rule using `is_spam !== true` plus Tier 2/3 or [08] (no `SS<30`).
- [ ] [10]'s diff dimension: pin to `raw/toxic-links-summary.json` as the fixed source; remove the temporary patent-source-topicality stand-in.
- [ ] [12]'s team renderer: add "Toxic-link audit (4-tier classification)" section; resolve `patent_citation_keys` from `kit/toxicity-rules/INDEX.md` at render time keyed by `Tier`.
- [ ] [12]'s client renderer: Recommended Actions section references the disavow strategy.
- [ ] [13]'s test corpus: add tier-0/1/2/3 + clean-pass + off-window + empty-window + missing-target-tokens + vocabulary-swap fixtures; add a sponsored-with-tier-1-anchor fixture to verify [11] withholds it.
- [ ] [14]'s phase wiring: insert `analysis/toxicity-tiering` between `analysis/anchor-cluster-keywords` and `analysis/disavow-tail-build`. Promotion list excludes `toxic-links.csv` and `toxic-links-summary.json` (raw-folder only).
- [ ] [15]'s `analysis/ahrefs-spam-signals.md`: document the augmenter relationship explicitly — SS grades enter [11]'s candidate pool alongside [16] tiers; SS is not a tier-determining input for [16].

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/toxicity-tiering`.

**Workstream F — Verification.**
- [ ] Run subroutine against `kit/fixtures/canonical-pull/` with a synthetic per-target manifest declaring serviceco vocabulary.
- [ ] Tier distribution matches seeded fixture composition.
- [ ] Tier 1 fires on exact-match keyword anchors.
- [ ] Tier 2 fires on `domain + service` and `brand + service [+ location]` patterns.
- [ ] Tier 3 fires on Telegram, vendor blurbs, body-scrape sentinels, and competitor-domain anchors.
- [ ] Tier 0 catches branded, naked URL, generic, and fallthrough.
- [ ] First-seen filter excludes off-window rows; off-window rows do not appear in CSV, do not appear in JSON, do not contribute to `by_tier`.
- [ ] `raw/toxic-links.csv` written with the fixed column order.
- [ ] CSV sort verified: Tier 1 → Tier 2 → Tier 3 → Tier 0, then by `first_seen` ascending.
- [ ] `raw/toxic-links-summary.json` written; schema matches the spec; payload matches `manifest.toxicity_summary` exactly.
- [ ] Empty-window run emits a header-only CSV, a JSON with `total_in_window: 0`, and `manifest.toxicity_summary.total_in_window: 0`. Does not block.
- [ ] Missing `target_site_tokens` blocks with structured failure (no fallback).
- [ ] Free-text stripping uses [06]'s library — no duplicate regex.
- [ ] Synthetic plumbing extension test: change `target_site_tokens` to plumbing vocabulary (`pipe`, `drain`, `water heater`); cluster mapping and tier assignments shift accordingly without code change.
- [ ] Sponsored / UGC fixture: a sponsored link with a service-keyword anchor lands in Tier 1 by anchor pattern; [11] withholds it under `withheld_reason: "sponsored-ugc-needs-tier-2-3-or-topicality"`.
- [ ] Patent citation provenance verification: assert that [11] and [12] resolve `patent_citation_keys` from `kit/toxicity-rules/INDEX.md` at read time keyed by the row's `Tier`, not from a CSV column or in-memory-only path.
- [ ] Competitor-pull dispatch guard test: attempt to invoke the subroutine on a competitor-scope `BacklinkPull`; subroutine blocks.
- [ ] No `spam_score_raw` or `SS<30` reference appears anywhere in [16]'s subroutine, kit, or back-edits.
- [ ] Patent citation_keys resolve at runtime through [02]'s `INDEX.md`.

## Acceptance criteria

1. `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/toxicity-tiering.md` exists, registered, runs against the canonical fixture, produces `ToxicLinkRow[]`, `raw/toxic-links.csv`, `raw/toxic-links-summary.json`, and `manifest.toxicity_summary`.
2. `kit/toxicity-rules/` exists with `INDEX.md`, four tier files, one `EVALUATION-ORDER.md`; all patent `citation_keys` resolve through [02].
3. `kit/spam-signals/` exists with site-agnostic constants only; no site-specific tokens leak into the kit.
4. Per-target manifest schema in [04]'s `prep/target-resolution.md` carries `target_site_tokens` and `toxicity_window_days` (default 90).
5. The subroutine consumes [06]'s `libraries/free-text-stripping.md` — no duplicate regex implementation.
6. [11]'s disavow builder consumes `raw/toxic-links.csv` as one of three required detector inputs under two-detector consensus; no Tier 1/2/3 row alone renders into `disavow.txt`.
7. Sponsored/UGC corroboration follows the live `disavow-tail-build.md` rule (`is_spam !== true` + corroboration by [16] Tier 2/3 or [08] topicality); no `SS<30` or `spam_score_raw` reference exists in [16].
8. Patent citation provenance is durable across the raw-artifact boundary: [11] and [12] resolve citations at read time from `kit/toxicity-rules/INDEX.md` keyed by `Tier`. The CSV does not carry a `patent_citation_keys` column.
9. Target-only scope. The classifier blocks on competitor-pull dispatch.
10. Off-window rows are excluded from CSV, JSON, and `by_tier`. `total_in_window` makes the truncation visible.
11. Promotion list in [14] excludes `toxic-links.csv` and `toxic-links-summary.json` (raw-folder only).
12. Test corpus in [13] gains tier-0/1/2/3 + off-window + empty-window + missing-tokens + vocabulary-swap + sponsored-with-tier-1 fixtures.
13. Renderer back-edits in [12] surface the toxic-link audit table (team report) and reference the disavow strategy in Recommended Actions (client report); both renderers resolve patent citations from the kit.
14. [10]'s diff dimension pins to `raw/toxic-links-summary.json`.

## Done means

The blueprint produces a per-link, patent-cited toxicity tiering on every audit. [11] builds the disavow file from this tiering joined with [15] grades and [08] topicality findings under two-detector consensus, with the renderer as the sole authority over `disavow.txt`. New verticals adopt the framework by editing one manifest block (`target_site_tokens`); the framework's spam-signals kit and toxicity-rules kit are reused unchanged. The sample run's `toxicity_report.py` failure mode (hand-driven, ad-hoc, undocumented) is retired, with this planning brief acting as the canonical replacement specification.

## Addendum log

- 2026-05-04: Planning synthesis written. Both consultants converged on the architecture; five planning details collapsed by evidence (repo layout normalized to `.claude/skills/test-audit-backlink-portfolio/...`; disavow authority moved to [11]'s two-detector consensus and the "sufficient on its own" wording removed; `raw/toxic-links-summary.json` promoted to a fixed-schema deliverable mirroring `manifest.toxicity_summary`; off-window rows excluded from CSV and JSON; patent citations resolved at read time from `kit/toxicity-rules/INDEX.md` by [11] and [12]). Sponsored/UGC corroboration rule corrected to the live `disavow-tail-build.md` language (no `SS<30` or `spam_score_raw`). The legacy methodology source files remain absent from the worktree; this brief is the canonical replacement specification. Issue advances to `P-synth`; awaits user approval before I-draft.
- 2026-05-04: Cross-reference back-edit from [15] backlink-audit-link-grading implementation. The safe-default disavow policy applies symmetrically to [16]: Tier 1 alone never writes `disavow.txt`, Tier 2/3 alone never writes `disavow.txt`, and [16]'s contribution to disavow output always requires a second detector from [15] target-scope high/critical `LinkGradeFinding[]` or [08] target-scope patent-source-topicality on the same link/domain. Properly attributed sponsored or UGC links with `is_spam !== true` require stricter corroboration: at least one corroborating signal must be [16] Tier 2/3 or [08] topicality. [16]'s implementation owns any toxicity-tiering contract edits; this addendum records the cross-issue constraint. (Now integrated into the main "Integration with [11]" section.)
- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. Once this issue lands, [10]'s toxic-tail dimension uses `toxic-links-summary.json` as the fixed source and removes the temporary patent-source-topicality source; the switch is a follow-up cleanup, not a runtime file-existence branch. (Now resolved by adding `raw/toxic-links-summary.json` as a defined deliverable with schema.)
- 2026-04-29: Sub-issue created in response to user-flagged coverage gap. The methodology document (`issues/fixture-service.test-toxic-link-methodology_2026-04-29.md`) was the originally cited authoritative reference. That source is no longer present in the worktree; the synthesized planning brief supersedes it. Cross-references back-edits to [04], [06], [10], [11], [12], [13], [14], [15] tracked in this plan and applied to those sub-issues in the same edit pass.
