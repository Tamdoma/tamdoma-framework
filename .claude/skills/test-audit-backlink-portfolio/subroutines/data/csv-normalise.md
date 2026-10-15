---
name: "data/csv-normalise"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "data"
description: |
  Invoke the rebuild entry to normalise raw Ahrefs CSVs from API mode or user CSV mode into the canonical RebuildResult contract, with classify, cluster, and shares executed by the same code.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/classification.csv"
    description: "Target bucket,count rows written by the rebuild entry."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/cluster.csv"
    description: "Target cluster rows (cluster_signature,normalized_label,member_anchor_set,link_count) written by the rebuild entry."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/shares.json"
    description: "Referring-domain bucket, cluster, and brand shares for the target pull."
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/clustered-anchors.json"
    description: "Target clustered anchor rows feeding analysis/competitor-discovery."
  - path: "[manifest_path]"
    description: "Manifest updated by the entry; --record-pulled-at stamps manifest.pulled_at."
outputs:
  - key: "rebuild_result"
    type: "RebuildResult"
    description: "Canonical RebuildResult value parsed from the entry's stdout."
---

# Subroutine: data/csv-normalise

## Purpose

Read `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`, resolve known Ahrefs export aliases to canonical Ahrefs v3 field names, and return one canonical `RebuildResult` value ({ target, competitors } where each pull carries `classified_anchors` and `clustered_anchors`). When `raw/competitors/` exists, each direct child folder is normalised into a competitor `BacklinkPull` with the same row contracts as the target.

The agent does not normalise by hand. This subroutine invokes the rebuild entry, which implements the contract below in code:

```text
bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path>
```

On success the entry prints the `RebuildResult` JSON to stdout; the subroutine consumes that stdout as its return value. On refusal the entry exits non-zero, prints `CODE: <path>` on stderr naming the refusing input, and writes no outputs; the subroutine propagates the refusal as the matching HALT.

`--record-pulled-at`: pull-completion stamp. Passing `bun .claude/skills/test-audit-backlink-portfolio/scripts/rebuild-analysis-inputs.ts --manifest <manifest_path> --record-pulled-at` additionally stamps `manifest.pulled_at` at the end of the run. Only the pull phase passes this flag; analysis invocations omit it so a rebuild never rewrites pull-completion time.

## Caveats

`spam_score_raw` is CSV-only enrichment. It is not selected by `data/ahrefs-backlinks-pull`, is not an Ahrefs API-owned field in this framework, and no analysis subroutine consumes it. Preserve it only so a user-uploaded CSV can surface the literal value later under the explicit label "User-supplied CSV enrichment (not Ahrefs API)".

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest. |

## Required CSV Columns

The required-column set is derived from Ahrefs API v3 response-schema field names for the corresponding CSV-capable endpoints:

- `anchors.csv`: `anchor`, `links_to_target`, `refdomains`, `refpages`.
- `referring-domains.csv`: `domain`, `domain_rating`, `links_to_target`, `first_seen`, `last_seen`.
- `backlinks.csv`: `url_from`, `url_to`, `anchor`, `link_type`, `domain_rating_source`, `url_rating_source`, `first_seen_link`, `last_visited`, `is_dofollow`.

Validate required-column presence only. Do not validate order, exact full-header equality, row counts, or row content in this doctor.

## RebuildResult Contract

```typescript
interface RebuildResult {
  target: BacklinkPull;
  competitors: Record<string, BacklinkPull>;
}

interface BacklinkPull {
  manifest: {
    run_id: string;
    site_slug: string;
    target_url: string;
    pulled_at: string;
    input_source: "ahrefs-api" | "user-csv";
    quota_cost: number | null;
    competitor_slug?: string;
    target_site_tokens?: {
      domain_tokens: string[];
      brand_tokens: string[];
      location_tokens: string[];
      service_tokens: string[];
      competitor_domain_tokens: string[];
      body_scrape_sentinels: string[];
      cluster_taxonomy: Record<string, string[]>;
    };
    unknown_headers: {
      anchors: string[];
      referring_domains: string[];
      backlinks: string[];
    };
    pulls?: Array<{
      endpoint: string;
      cost: number | null;
      cost_warning?: string;
    }>;
  };
  anchors: AnchorSummaryRow[];
  referring_domains: ReferringDomainRow[];
  links: BacklinkRow[];
  classified_anchors?: ClassifiedAnchorSummaryRow[];
  clustered_anchors?: ClusteredAnchorSummaryRow[];
}

interface AnchorSummaryRow {
  anchor: string;
  links_to_target: number;
  refdomains: number;
  refpages: number;
  dofollow_links: number;
  top_domain_rating: number;
  first_seen: string;
  last_seen: string;
  is_spam: boolean | null;
  extra: Record<string, string>;
}

interface ReferringDomainRow {
  domain: string;
  domain_rating: number;
  links_to_target: number;
  first_seen: string;
  last_seen: string;
  traffic_domain: number | null;
  is_spam: boolean | null;
  extra: Record<string, string>;
}

interface BacklinkRow {
  link_id: string;
  url_from: string;
  url_from_domain: string;
  url_to: string;
  anchor: string;
  link_type:
    | "text"
    | "image"
    | "redirect"
    | "frame"
    | "canonical"
    | "alternate"
    | "rss"
    | "form"
    | string;
  rel_attributes: {
    nofollow: boolean;
    ugc: boolean;
    sponsored: boolean;
  };
  is_redirect: boolean;
  is_spam: boolean | null;
  spam_score_raw?: string;
  domain_rating_source: number;
  url_rating_source: number;
  traffic: number | null;
  first_seen_link: string;
  last_visited: string;
  last_seen: string;
  link_status: "live" | "lost" | "broken" | string;
  snippet_left?: string;
  snippet_right?: string;
  extra: Record<string, string>;
}
```

Target-only runs return `competitors: {}`. Callers branch on `Object.keys(competitors).length === 0`, not on a different return type.

## Competitor target_site_tokens Rule

For each competitor `BacklinkPull`, populate `manifest.target_site_tokens` field-by-field:

| Field | Source for competitor `BacklinkPull` |
|---|---|
| `domain_tokens` | Derived from the competitor host using `libraries/url-normalisation.md`, including apex and `www.` variant. |
| `brand_tokens` | `manifest.competitor_brands[apex].brands`, imported from the site vocabulary's `competitor_brands` section by `prep/target-resolution` (filled by the analysis-phase extraction step; operator edits win). An absent entry produces `[]`; the registrable-domain label is never used as a brand. |
| `location_tokens` | Inherit from audit target `target_site_tokens.location_tokens`. |
| `service_tokens` | Inherit from audit target `target_site_tokens.service_tokens`. |
| `competitor_domain_tokens` | Empty `[]`. |
| `body_scrape_sentinels` | Inherit from audit target `target_site_tokens.body_scrape_sentinels`. |
| `cluster_taxonomy` | Inherit from audit target `target_site_tokens.cluster_taxonomy`. |

Never reuse the audit target's `brand_tokens` for a competitor. The competitor side `manifest.json` no longer carries `brand_tokens`, and no second-level domain-label fallback exists.

The competitor host resolves in this order: `manifest.competitors[].host` keyed by `competitor_slug`, else `raw/competitors/[slug]/manifest.json.target_url` host, else refusal `MISSING_COMPETITOR_HOST: [slug]`. Folder slugs are never de-hyphenated into hosts.

## Alias Map

```yaml
canonical_to_aliases:
  anchor: [Anchor, "Anchor Text"]
  links_to_target: ["Backlinks", "Links to target"]
  refdomains: ["Referring Domains", "Ref. domains"]
  refpages: ["Referring Pages", "Ref. pages"]
  dofollow_links: ["Dofollow Backlinks", "Dofollow links"]
  top_domain_rating: ["Top DR", "Top Domain Rating"]
  first_seen: ["First Seen"]
  last_seen: ["Last Seen", "Last Check"]
  is_spam: ["Is Spam", "Spam"]
  domain: [Domain, "Referring Domain"]
  domain_rating: [DR, "Domain Rating"]
  traffic_domain: ["Domain Traffic", "Domain organic traffic"]
  url_from: ["Backlink URL", "Referring Page URL", "Source URL", URL]
  url_from_domain: ["Source Domain", "Referring Domain", Domain]
  url_to: ["Target URL", Target]
  link_type: ["Link Type", Type, "Type Of Link"]
  is_nofollow: [Nofollow, "Is Nofollow"]
  is_ugc: [UGC, "Is UGC"]
  is_sponsored: [Sponsored, "Is Sponsored"]
  is_redirect: [Redirect, "Is Redirect"]
  is_dofollow: [Dofollow, "Is Dofollow"]
  domain_rating_source: ["Source DR", "Referring DR"]
  url_rating_source: [UR, "URL Rating", "Source UR"]
  traffic: ["Page Traffic", Traffic, "Source Traffic"]
  first_seen_link: ["First Seen", "First Seen Link"]
  last_visited: ["Last Check", "Last Visited"]
  link_status: [Status, "Link Status"]
  snippet_left: ["Anchor Surrounding (left)", "Snippet Left"]
  snippet_right: ["Anchor Surrounding (right)", "Snippet Right"]
  spam_score_raw: ["Spam Score", SS, "Spam Score (0-100)"]
```

## Code Contract

The contract this file documents is implemented by `scripts/lib/pull-rebuild.ts` behind `scripts/rebuild-analysis-inputs.ts`. The contract requires the code to:

1. Validate `--manifest <manifest_path>`; otherwise refuse `MISSING_INPUT`.
2. Read the manifest and resolve `raw_dir` as `seo/[site_slug]/backlink-pulls/[run_id]/raw/` from manifest fields.
3. Load `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`; refuse with the matching per-file missing condition when absent.
4. Read each header row and resolve aliases to canonical names using the closed alias map above. Preserve unknown headers under each row's `extra` and record them under `manifest.unknown_headers.[source_file]`.
5. Refuse `HEADER_REQUIRED_COLUMN_MISSING` when any required canonical column is still absent after alias resolution. The refusal must include the filename and the missing canonical column names.
6. Parse `AnchorSummaryRow[]`, `ReferringDomainRow[]`, and `BacklinkRow[]`, coercing numbers and boolean-or-null values exactly at this boundary.
7. For each `BacklinkRow`, compute `link_id = sha1(url_from + "|" + url_to + "|" + anchor)`. Prefer explicit `is_nofollow` when present; otherwise derive `rel_attributes.nofollow = !is_dofollow`. Preserve raw `is_dofollow` in `extra`.
8. Build the target `BacklinkPull`.
9. If `raw/competitors/` exists, walk each direct child folder in stable slug order. For each slug, load its `anchors.csv`, `referring-domains.csv`, and `backlinks.csv` with the same alias-resolution, required-column validation, row parsing, `extra`, and `unknown_headers` rules as the target.
10. For each competitor pull, set `manifest.competitor_slug = [slug]`, retain the shared run metadata from the target manifest, and populate competitor `target_site_tokens` using the field-by-field rule above.
11. Classify and cluster every pull's anchors (`analysis/anchor-classification`, `analysis/anchor-cluster-keywords`), compute target shares, and write the declared target outputs only after every target and competitor input validates, so a refusal never leaves partial files.
12. Print `RebuildResult = { target: <target BacklinkPull>, competitors: Record<string, BacklinkPull> }` to stdout.

## Outputs

Writes `seo/[site_slug]/backlink-pulls/[run_id]/classification.csv` (`bucket,count`; count = referring-domain count, snake_case bucket names), `seo/[site_slug]/backlink-pulls/[run_id]/cluster.csv` (`cluster_signature,normalized_label,member_anchor_set,link_count`; `link_count` = referring-domain count), `seo/[site_slug]/backlink-pulls/[run_id]/analysis/shares.json` (`{ schema_version: 1, refdomains_total, bucket_shares, cluster_shares, brand_share }`, all shares = referring-domain count / `refdomains_total`), and `seo/[site_slug]/backlink-pulls/[run_id]/analysis/clustered-anchors.json` (target clustered anchor rows consumed by `analysis/competitor-discovery`). When `--record-pulled-at` is passed, writes `manifest.pulled_at` to `[manifest_path]`. Returns `RebuildResult` on stdout; the JSON result is not persisted as a run artifact. Competitor classify and cluster run in memory only; no competitor CSV or JSON is written, and target output bytes are identical with and without competitor folders. The fixture's `expected-normalised.json` remains a target-pull oracle, not a runtime artifact.

## Verification

After completion, verify:

- [ ] Required CSV columns match `prep/csv-ingest-doctor.md`.
- [ ] Missing required canonical headers refuse `HEADER_REQUIRED_COLUMN_MISSING` after alias resolution.
- [ ] Known alias headers resolve cleanly and do not populate `manifest.unknown_headers`.
- [ ] Unknown headers are preserved in row `extra` and named in `manifest.unknown_headers`.
- [ ] `is_spam` parses to `boolean | null`; `spam_score_raw` remains optional string enrichment.
- [ ] `is_dofollow` is not exposed as a typed first-class `BacklinkRow` field.
- [ ] Target-only runs return `{ target, competitors: {} }`.
- [ ] CSV-mode competitor folders produce one `BacklinkPull` per direct child folder.
- [ ] Competitor `target_site_tokens` uses competitor-owned `domain_tokens` and `brand_tokens`, inherited comparison fields, empty `competitor_domain_tokens`, and nested `cluster_taxonomy`.
- [ ] The declared outputs are written at the run path, competitor folders leave target output bytes identical, and `--record-pulled-at` stamps `manifest.pulled_at`.

## Refusal Conditions

The entry exits non-zero with `CODE: <path>` on stderr and writes no outputs. Codes:

- `MISSING_INPUT: manifest_path` - Required input missing.
- `MISSING_ANCHORS_CSV: [raw_dir]/anchors.csv` - Anchors CSV missing.
- `MISSING_REFERRING_DOMAINS_CSV: [raw_dir]/referring-domains.csv` - Referring domains CSV missing.
- `MISSING_BACKLINKS_CSV: [raw_dir]/backlinks.csv` - Backlinks CSV missing.
- `HEADER_REQUIRED_COLUMN_MISSING: [file, columns]` - One or more required canonical columns missing.
- `MISSING_COMPETITOR_ANCHORS_CSV: [slug]` - Competitor anchors CSV missing.
- `MISSING_COMPETITOR_REFERRING_DOMAINS_CSV: [slug]` - Competitor referring domains CSV missing.
- `MISSING_COMPETITOR_BACKLINKS_CSV: [slug]` - Competitor backlinks CSV missing.
- `COMPETITOR_HEADER_REQUIRED_COLUMN_MISSING: [slug, file, columns]` - One or more required competitor columns missing.
- `MISSING_COMPETITOR_HOST: [slug]` - Competitor folder has no host in `manifest.competitors[].host` or `raw/competitors/[slug]/manifest.json.target_url`.
