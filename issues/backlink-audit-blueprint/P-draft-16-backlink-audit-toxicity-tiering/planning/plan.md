# Planning Plan — 16 backlink-audit-toxicity-tiering

## User Intent Snapshot

**Requested change.** Encode the four-tier patent-grounded toxicity classification from the Buffalo Exterminators methodology (`buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`) as a framework subroutine. Produce a per-link toxicity CSV that becomes the primary input to [11]'s disavow builder. Ship a `kit/spam-signals/` reference of vendor tokens, Telegram patterns, and generic anchors. Ship a `kit/toxicity-rules/` reference that pins each tier definition to its patent citation.

**Outcome sought.** Every link in `BacklinkPull.links` falls into exactly one of Tier 0 / Tier 1 / Tier 2 / Tier 3, with `reason` and `cluster` fields. The classifier writes `seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv`. [11]'s disavow builder consumes this CSV as the canonical disavow source, with [15]'s Ahrefs SS findings and [08]'s patent-source-topicality findings as augmenters. The Buffalo run's `toxicity_report.py` script becomes a documented framework subroutine; the constants (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, cluster mapping) become per-target manifest inputs.

**Why this matters now.** The original 15-issue decomposition produced a 5-bucket anchor distribution ([06]) and a 6-tier Ahrefs SS grade ([15]). Neither is the 4-tier toxicity classification the Buffalo methodology actually used to produce a defensible disavow file. Without [16], the disavow builder either falls back to heuristic-only inputs (regression to folklore) or runs against the SS grader alone (regression away from patent-grounded reasoning). [16] is the explicit bridge between classified anchors and patent-cited toxicity tiering.

**Constraints and exclusions.**
- Four tiers only: Tier 0 (clean), Tier 1 (exact-match keyword), Tier 2 (programmatic concatenation), Tier 3 (direct spam). Any sixth- or eighth-tier extension is out of scope.
- Each tier binds to at least one patent citation_key resolvable through `kit/patent-reference/INDEX.md` ([02]).
- The classifier consumes free-text stripping from [06]'s `libraries/free-text-stripping/` (single source of truth). It does not re-implement the regex order.
- Site config (`DOMAIN_TOKENS`, `BRAND_TOKENS`, `LOCATION_TOKENS`, `SERVICE_TOKENS`, cluster mapping) is per-target manifest. The kit ships site-agnostic constants only (`SPAM_VENDOR_TOKENS`, `TELEGRAM_PATTERNS`, `GENERIC_ANCHORS`).
- First-seen window default is 90 days (per user direction: quarterly cadence). Per-target manifest may override.
- Target-only scope. The classifier does NOT run on competitor pulls. Competitor toxicity is out of scope for [16] and not a future-need.
- Per-link CSV is a raw-folder artifact. [14]'s promotion list excludes it (alongside disavow files).

**Decision trigger.** Both consultants agree: tier definitions and patent bindings, kit composition (spam-signals + toxicity-rules), per-target manifest schema for site config, free-text stripping consumption from [06]'s library, the 90-day window default, the per-link CSV column set, and the integration shape with [11]. User approves before I-draft.

## Scope

In scope:

- `subroutines/analysis/toxicity-tiering` — reads `BacklinkPull.links`, applies the 4-tier classifier, emits `ToxicLinkRow[]` and writes `raw/toxic-links.csv`.
- `kit/toxicity-rules/` — tier definitions with patent citations, evaluation order, free-text stripping reference, threshold derivation against the canonical fixture.
- `kit/spam-signals/` — site-agnostic constants: `SPAM_VENDOR_TOKENS`, `TELEGRAM_PATTERNS`, `GENERIC_ANCHORS`.
- Per-target manifest extension in [04]: `target_site_tokens` (domain/brand/location/service vocabulary, cluster taxonomy).
- Per-link CSV deliverable (`raw/toxic-links.csv`) with column shape and ordering rules.
- Cross-reference back-edits to [04], [06], [11].

Out of scope:

- The 5-bucket anchor classification ([06]).
- Ahrefs SS-based grading ([15]).
- Patent-source-topicality detector ([08]).
- The disavow file itself ([11]) — [16] produces the CSV, [11] writes the disavow files.
- Justification gate ([04]).
- Free-text stripping algorithm itself ([06]'s libraries/).

## Non-goals

- Do not introduce a fifth tier. The methodology is explicit on four.
- Do not consume Ahrefs SS as a tier-determining input. [16]'s tiers are anchor-pattern driven; SS reasoning belongs to [15].
- Do not bake site-specific tokens into the kit. The pest-control vocabulary is not the kit's vocabulary.
- Do not run the classifier on competitor pulls. Competitor disavow is not a deliverable.
- Do not write the disavow files. That is [11]'s job.

## Deliverables

**Tier definitions** (in `kit/toxicity-rules/INDEX.md`, with one file per tier):

| Tier | Description | Patent citation_keys |
|---|---|---|
| Tier 1 | Exact-match keyword anchors. Free text after URL/brand stripping is a service keyword (with optional location). | `us-8577893` (Patterson and Haahr — sudden-surge counts on a fingerprint window), `us-8407231` (anchor-text first-appearance and change date) |
| Tier 2 | Programmatic concatenations of `[domain] + [keyword] + [location]` or `[brand] + [keyword] + [location]`. | `us-8577893` (context-fingerprint pattern: many surface variants collapsing to a small number of identical fingerprints) |
| Tier 3 | Direct spam: Telegram channel injections, SEO-vendor sales blurbs, body-content scrapes. | `us-7603345` (anchor must be topical to linked page's body), `us-10235423` (n-gram source-quality discounting) |
| Tier 0 | Clean. Branded, naked URL, generic, or off-window. Residual class. | None — residual class. |

Each tier file (`kit/toxicity-rules/tier-1.md`, etc.) carries:

```markdown
---
tier_id: tier-1
patent_citation_keys: [us-8577893, us-8407231]
---

## Description
Exact-match keyword anchors. After free-text stripping (URL → bare-domain → brand),
the residual is a service keyword with optional location.

## Detection rule
- Free-text after stripping contains any token from `target_site_tokens.service_tokens`.
- No domain or brand string survives stripping.

## Patent grounding
US 8,577,893 ranks based on reference contexts; sudden-surge counts on a fingerprint
window. Exact-match keyword anchors at scale form the surge fingerprint this patent
algorithmically discounts.
US 8,407,231 scores documents based on link-based criteria including anchor-text
first-appearance and change date. Exact-match keyword surges trip both.

## Caveats
A single exact-match anchor is not toxic. The tier assignment is a per-link signal
that aggregates into the disavow decision in [11], where the decision rule is
"≥2 admissible sources or patent kit support" plus the toxicity tier.

## Citation strings (for renderer)
- "(US 8,577,893 — Ranking based on reference contexts)"
- "(US 8,407,231 — Document scoring based on link-based criteria)"
```

**Evaluation order** (deterministic, in `kit/toxicity-rules/EVALUATION-ORDER.md`):

```
For each link in BacklinkPull.links where first_seen >= now() - toxicity_window_days:
  1. Tier 3 check first (highest specificity, hard-flag patterns):
     a. Telegram pattern hit → Tier 3 ("Telegram channel injection").
     b. Spam vendor token hit → Tier 3 ("SEO-vendor sales blurb").
     c. Competitor-domain hit (per-target manifest list) → Tier 3 ("unrelated competitor domain").
     d. Long-form (>80 chars) anchor with no domain/brand match AND body-scrape sentinel → Tier 3.
  2. Strip free text (URL → bare-domain → brand) using [06]'s library.
  3. Probe: has_domain, has_brand, has_service, has_location.
  4. Tier 2:
     a. has_domain AND has_service → Tier 2 ("naked-URL concatenated with keyword").
     b. has_brand AND has_service AND has_location → Tier 2 ("brand concatenated with keyword and location").
     c. has_brand AND has_service → Tier 2 ("brand concatenated with service keyword").
  5. Tier 1: has_service AND NOT has_domain AND NOT has_brand → Tier 1 ("exact-match keyword anchor").
  6. Tier 0:
     a. has_domain AND NOT has_service → Tier 0 ("naked URL").
     b. has_brand AND NOT has_service → Tier 0 ("branded").
     c. anchor is in `GENERIC_ANCHORS` set or anchor.length < 25 → Tier 0 ("generic").
     d. fallthrough → Tier 0 ("other").
  7. Cluster lookup: substring match of anchor against per-target cluster taxonomy.
     Only Tier 1 and Tier 2 rows get a cluster_id. Tier 0 and Tier 3 cluster is empty.
```

First-match-wins; the order is part of the contract. Reordering changes tier assignments silently.

**Per-link CSV deliverable** (`raw/toxic-links.csv`):

Column order (fixed, sorted by tier_sort_order then first_seen):

```
Tier, Reason, Cluster, Anchor, Referring domain, Referring page URL, Target URL,
First seen, Last seen, DR, Type, Nofollow, Ahrefs Is spam, Platform, Page type
```

Tier sort order: `Tier 1 → Tier 2 → Tier 3 → Tier 0`. This puts the highest-confidence-toxicity rows first so an analyst spot-checking the file sees them immediately.

**Site config** (per-target manifest extension, owned by [04] but consumed here):

```json
{
  "target_site_tokens": {
    "domain_tokens": ["pestpro.test", "pest pro"],
    "brand_tokens": ["Pest Pro", "Pest Pro Inc"],
    "location_tokens": ["Buffalo", "NY", "New York", "Niagara Falls", "Sanborn", "Lockport", "Depew", "West New York"],
    "service_tokens": ["pest control", "exterminator", "extermination", "bed bug", "bee removal", "ant", "mice", "mouse", "rodent", "wasp", "mosquito", "tick", "flea", "termite", "roach", "rat"],
    "competitor_domain_tokens": ["lockportexterminating.com"],
    "body_scrape_sentinels": ["allergen-reducing", "fumigation services", "property managers rely", "exterminators place sticky", "monitoring that catches", "stack treatments"],
    "cluster_taxonomy": {
      "Bed Bug": ["bed bug"],
      "Bee Removal": ["bee removal", "bee", "bees"],
      "Ant": ["ant control", "ant exterminator", "ants", "ant"],
      "Mice / Rodents": ["mice", "mouse", "rodent"],
      "Wasp": ["wasp"],
      "Mosquito": ["mosquito"],
      "Tick": ["tick"],
      "Flea": ["flea"],
      "Termite": ["termite"],
      "Roach": ["roach", "cockroach"],
      "Rat": ["rat", "rats"],
      "Exterminator (general)": ["exterminator", "extermination"],
      "Pest Control (general)": ["pest control"]
    }
  },
  "toxicity_window_days": 90
}
```

The kit ships site-agnostic constants only. The pest-control taxonomy lives in the per-target manifest and is the analyst's responsibility to author for each new target.

**Site-agnostic kit constants** (`kit/spam-signals/`):

- `kit/spam-signals/INDEX.md` — entry index.
- `kit/spam-signals/spam-vendor-tokens.md` — list of SEO-vendor sales-blurb tokens harvested from the Buffalo run (`seoexpress.org`, `buybacklinks.agency`, `buyseolink.com`, `rankva.com`, `skylinkseo.com`, `exlinko.com`, `rankzly.com`, `seonexi.com`, `itxoft.com`, `seoboost.agency`, `fiverr`, `premium seo backlinks`, `guest post`, `guest posting`, `dr/da/tf`, `whitehat traffic`, `pbn`, `off-page seo`, etc.). Each entry has provenance (which Buffalo cluster it came from) and an "extension hook" comment ("add new vendor names as they appear").
- `kit/spam-signals/telegram-patterns.md` — `t.me/`, `telegram` substring patterns.
- `kit/spam-signals/generic-anchors.md` — generic-anchor set (`website`, `visit website`, `click here`, `view website`, `view site`, `contact us`, `locations`, `view publisher site`, `visit publisher site`, etc.). Site-agnostic.
- `kit/spam-signals/README.md` — kit composition, "site-agnostic" clarification, extension contract.

**Subroutine contract** (`subroutines/analysis/toxicity-tiering/SUBROUTINE.md`):

```yaml
inputs:
  - source: BacklinkPull (from [05]'s csv-normalise)
  - source: per-target manifest (target_site_tokens, toxicity_window_days)
  - kit: kit/toxicity-rules/INDEX.md (tier definitions and evaluation order)
  - kit: kit/spam-signals/INDEX.md (site-agnostic constants)
  - library: libraries/free-text-stripping/ (from [06])
output:
  - in-memory: ToxicLinkRow[]
  - filesystem: <run>/raw/toxic-links.csv
  - manifest update: toxicity_summary { total_in_window, by_tier, by_cluster }
side_effects:
  - writes raw/toxic-links.csv
  - writes manifest.json toxicity_summary block
runs_in_modes: [ahrefs-api, user-csv]
runs_in_scope: target-only          # NOT competitors
failure_modes:
  - empty-window (continue, emit empty CSV with header, set toxicity_summary.total_in_window: 0)
  - missing-target-site-tokens (block: per-target manifest must declare target_site_tokens)
  - kit-resolution-miss (block: any tier file fails to resolve through kit/toxicity-rules/INDEX.md)
  - free-text-stripping-library-missing (block: [06]'s library must be available)
```

**Threshold derivation rule:**

The 90-day window is the only configurable threshold in [16]. There are no per-rule numeric thresholds — tier assignment is pattern-presence, not magnitude-comparison. This is intentional: the methodology's failure modes (over-disavow, under-disavow) come from token-list errors and free-text-stripping bugs, not threshold drift. Thus [13]'s test corpus calibrates token coverage, not threshold values, for [16].

**Integration with [11]:**

[11]'s `disavow-tail-build` consumes:

- Primary: `raw/toxic-links.csv` (4-tier rows where Tier ∈ {1, 2, 3}).
- Augmenter A: `analysis/ahrefs-spam-signals` LinkGradeFinding[] where grade=critical.
- Augmenter B: `analysis/patent-source-topicality` findings.

The disavow builder unions the toxic root set across all three sources, deduped by `root_domain(referring_domain)`. The kit's `kit/disavow-rules/rules-adopted.md` documents the precedence: anchor-pattern toxicity (Tier 1/2/3) is sufficient on its own; SS-critical alone is sufficient; topicality alone requires corroboration by either of the first two. This is the "≥2 admissible sources or patent kit support" rule from [11], with [16]'s tiering treated as a patent-kit-supported source.

## Inputs reviewed

- `issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md` (the methodology document this sub-issue codifies).
- `issues/P-draft-seo-backlink-portfolio-blueprint.md` (parent seed).
- `kit/patent-reference/INDEX.md` ([02]) — for patent citation_keys.
- `kit/fixtures/canonical-pull/` ([05]) — substrate the classifier runs against.
- `subroutines/analysis/anchor-classification/` ([06]) — for the relationship between 5-bucket distribution and 4-tier toxicity.
- `.spec/workspaces/seo/logs/toxicity_report.py` (the Buffalo script the methodology embeds verbatim).
- `subroutines/analysis/ahrefs-spam-signals/` ([15]) — augmenter relationship.
- Google Search Central documentation on Disavow (referenced indirectly via [11]'s research).

## Findings (initial)

- The 4-tier toxicity classification is a distinct concern from the 5-bucket anchor distribution. Both classify anchors but for different audiences and different downstream use. The 5-bucket distribution is for the report's anchor-distribution table; the 4-tier toxicity is for the disavow file. Conflating them produces a brittle classifier with conflicting goals.
- The Buffalo methodology's tier definitions are patent-grounded. Each tier maps to one or two patents; the kit makes those bindings explicit so the renderer can cite them and the validator ([13]'s source-citation-check) can resolve them.
- The free-text stripping algorithm is the disambiguation engine for Tier 1 vs Tier 2 ("Pest Pro pest control" — Tier 2 because brand+service; "pest control" alone — Tier 1). This belongs in [06]'s library because [06] also needs it for branded-vs-exact-match disambiguation. Sharing avoids regex drift.
- The site-config split (per-target manifest for vocabulary, kit for site-agnostic constants) is the "reusing for another site" contract from the methodology. Without this split, every new vertical forks the subroutine; with it, every new vertical edits the manifest.
- The methodology reports Ahrefs `Is spam` as a tie-breaker, not a verdict ("Ahrefs' classifier missed 13 of the 79 toxic rows"). [16] preserves this stance by having Ahrefs SS as an augmenter (via [15]), not a tier-determining input.

## Decision framing

Three real decisions:

1. **Tier vocabulary is "Tier N", not severity labels.** The methodology uses "Tier 0/1/2/3"; severity labels (`info/low/medium/high/critical`) belong to [08] and [15]. Mixing them across detector outputs causes confusion in the renderer. Recommend [16] keeps the methodology's "Tier N" labels verbatim.

2. **Site-config in manifest, not in kit.** The kit's site-agnostic constants (vendor tokens, Telegram patterns, generic anchors) ship with the framework. Per-target vocabulary (DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS, cluster taxonomy) lives in the per-target manifest and is authored per audit. This is the "reusing for another site" contract from the methodology. Recommend [04]'s `target-resolution` is back-edited to accept and write the `target_site_tokens` block.

3. **Window default is 90 days, not 60.** The methodology default was 60; the user has explicitly set 90 (quarterly cadence). Per-target manifest can override. Recommend the kit and the subroutine document 90 as the framework default and reference the user's quarterly cadence as the rationale.

## Detailed checklist

**Workstream A — Toxicity rules kit.**
- [ ] `kit/toxicity-rules/INDEX.md` — index of tier files with patent citation_keys.
- [ ] `kit/toxicity-rules/tier-0.md` — clean (residual class).
- [ ] `kit/toxicity-rules/tier-1.md` — exact-match keyword (us-8577893, us-8407231).
- [ ] `kit/toxicity-rules/tier-2.md` — programmatic concatenation (us-8577893).
- [ ] `kit/toxicity-rules/tier-3.md` — direct spam (us-7603345, us-10235423).
- [ ] `kit/toxicity-rules/EVALUATION-ORDER.md` — deterministic ordering with examples.
- [ ] Each tier file follows the patent-kit schema (frontmatter + mechanism summary + detection-pattern hooks + caveats + citation string).
- [ ] Patent citation_keys resolve through `kit/patent-reference/INDEX.md` ([02]).

**Workstream B — Spam-signals kit.**
- [ ] `kit/spam-signals/INDEX.md` — entry index.
- [ ] `kit/spam-signals/spam-vendor-tokens.md` — vendor blurb token list with provenance.
- [ ] `kit/spam-signals/telegram-patterns.md` — Telegram patterns.
- [ ] `kit/spam-signals/generic-anchors.md` — site-agnostic generic anchors.
- [ ] `kit/spam-signals/README.md` — kit composition, extension contract, "site-agnostic" boundary.
- [ ] Site-specific tokens (DOMAIN_TOKENS, BRAND_TOKENS, LOCATION_TOKENS, SERVICE_TOKENS) explicitly NOT in kit; documented as per-target manifest concerns.

**Workstream C — Toxicity-tiering subroutine.**
- [ ] `subroutines/analysis/toxicity-tiering/SUBROUTINE.md` — inputs, outputs, side effects, failure modes, evaluation order.
- [ ] Subroutine consumes free-text stripping from [06]'s `libraries/free-text-stripping/`.
- [ ] Subroutine reads tier rules from `kit/toxicity-rules/`.
- [ ] Subroutine reads site-agnostic constants from `kit/spam-signals/`.
- [ ] Subroutine reads per-target tokens from manifest's `target_site_tokens`.
- [ ] First-seen filter respects `manifest.toxicity_window_days` (default 90).
- [ ] Output: `ToxicLinkRow[]` in memory; `raw/toxic-links.csv` on disk; `manifest.toxicity_summary` block.
- [ ] Target-only scope. NOT dispatched on competitor pulls.

**Workstream D — Cross-reference back-edits.**
- [ ] [04] manifest schema gains `target_site_tokens` (block) and `toxicity_window_days` (default 90).
- [ ] [04]'s `target-resolution` subroutine accepts and writes the `target_site_tokens` block.
- [ ] [04]'s justification gate (separate addendum) writes alongside the toxicity-window field.
- [ ] [06]'s `libraries/free-text-stripping/` is documented as the canonical implementation and cited by [16].
- [ ] [11]'s disavow builder reads `raw/toxic-links.csv` as primary input.
- [ ] [11]'s `kit/disavow-rules/rules-adopted.md` adopts a tier-based rule with patent provenance.
- [ ] [12]'s team renderer adds a "Toxic-link audit (4-tier classification)" section.
- [ ] [12]'s client renderer's Recommended Actions section references the disavow strategy.
- [ ] [13]'s test corpus adds tier-0/tier-1/tier-2/tier-3 fixtures plus a clean-pass fixture.
- [ ] [14]'s phase wiring inserts `analysis/toxicity-tiering` between `analysis/anchor-cluster-keywords` and `analysis/disavow-tail-build`. Promotion list excludes `toxic-links.csv` (raw-folder only, not promoted).
- [ ] [15]'s relationship clarified: SS grades are augmenters to the toxicity CSV, not the primary disavow signal.

**Workstream E — Registration.**
- [ ] Run `meta-update-skill-subroutines` to register `analysis/toxicity-tiering`.

**Workstream F — Verification.**
- [ ] Run subroutine against `kit/fixtures/canonical-pull/` with a synthetic per-target manifest declaring pestpro vocabulary.
- [ ] Tier distribution matches seeded fixture composition.
- [ ] Tier 1 fires on exact-match keyword anchors.
- [ ] Tier 2 fires on `domain + service` and `brand + service [+ location]` patterns.
- [ ] Tier 3 fires on Telegram, vendor blurbs, and competitor-domain anchors.
- [ ] Tier 0 catches branded, naked URL, generic, and fallthrough.
- [ ] First-seen filter excludes off-window rows.
- [ ] `raw/toxic-links.csv` written with the fixed column order.
- [ ] Column sort order: Tier 1 → Tier 2 → Tier 3 → Tier 0, then by First seen ascending.
- [ ] `manifest.toxicity_summary` populated with counts.
- [ ] Empty window emits a header-only CSV and `toxicity_summary.total_in_window: 0`. Does not block.
- [ ] Missing `target_site_tokens` blocks with structured failure.
- [ ] Free-text stripping uses [06]'s library — no duplicate regex.
- [ ] Synthetic plumbing extension test: change `target_site_tokens` to plumbing vocabulary (`pipe`, `drain`, `water heater`); cluster mapping and tier assignments shift accordingly without code change.
- [ ] Sponsored / UGC links from the fixture are NOT flagged Tier 1/2/3 unless their anchors trip pattern rules independently of link_type. (Tier assignment is anchor-pattern-driven, not link-type-driven.)

## Acceptance criteria

This sub-issue lands when:

1. `subroutines/analysis/toxicity-tiering` exists, registered, runs against the canonical fixture, produces `ToxicLinkRow[]` and `raw/toxic-links.csv`.
2. `kit/toxicity-rules/` exists with one INDEX, four tier files, one EVALUATION-ORDER doc; all patent citation_keys resolve through [02].
3. `kit/spam-signals/` exists with site-agnostic constants only; no site-specific tokens leak into the kit.
4. Per-target manifest schema in [04] gains `target_site_tokens` and `toxicity_window_days`.
5. The subroutine consumes [06]'s `libraries/free-text-stripping/` — no duplicate regex implementation.
6. [11]'s disavow builder consumes `raw/toxic-links.csv` as the primary input; [15] and [08] are augmenters.
7. Target-only scope. The classifier does not dispatch on competitor pulls.
8. Promotion list in [14] excludes `toxic-links.csv` (raw-folder only).
9. Test corpus in [13] gains tier-0/1/2/3 + clean-pass fixtures.
10. Renderer back-edits in [12] surface the toxic-link audit table (team report) and reference the disavow strategy in Recommended Actions (client report).

## Done means

The blueprint produces a per-link, patent-cited toxicity tiering on every audit. The disavow file is built primarily from this tiering, with Ahrefs SS and patent-source-topicality as corroborators. New verticals adopt the framework by editing one manifest block (`target_site_tokens`); the framework's spam-signals kit and toxicity-rules kit are reused unchanged. The Buffalo run's `toxicity_report.py` failure mode (hand-driven, ad-hoc, undocumented) is retired.

## Addendum log

- 2026-05-04: Cross-reference back-edit from [15] backlink-audit-link-grading implementation. The safe-default disavow policy applies symmetrically to [16]: Tier 1 alone never writes `disavow.txt`, Tier 2/3 alone never writes `disavow.txt`, and [16]'s contribution to disavow output always requires a second detector from [15] target-scope high/critical `LinkGradeFinding[]` or [08] target-scope patent-source-topicality on the same link/domain. Properly attributed sponsored or UGC links with `is_spam !== true` require stricter corroboration: at least one corroborating signal must be [16] Tier 2/3 or [08] topicality. [16]'s implementation owns any toxicity-tiering contract edits; this addendum records the cross-issue constraint.
- 2026-05-03: Cross-reference back-edit from [10] backlink-audit-diff-pass. Once this issue lands, [10]'s toxic-tail dimension uses `toxic-links-summary.json` as the fixed source and removes the temporary patent-source-topicality source; the switch is a follow-up cleanup, not a runtime file-existence branch.
- 2026-04-29: Sub-issue created in response to user-flagged coverage gap. The methodology document (`issues/buffaloexterminators.com-toxic-link-methodology_2026-04-29.md`) is the authoritative reference for the 4-tier classification, the free-text stripping algorithm, the per-link CSV deliverable, and the patent groundings. Cross-references back-edits to [04], [06], [11], [12], [13], [14], [15] tracked in this plan and applied to those sub-issues in the same edit pass.
