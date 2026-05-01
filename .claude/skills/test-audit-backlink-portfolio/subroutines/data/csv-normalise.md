---
name: "data/csv-normalise"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "data"
description: |
  Normalise raw Ahrefs CSVs from API mode or user CSV mode into the canonical in-memory BacklinkPull contract.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
outputs_written: []
outputs:
  - key: "backlink_pull"
    type: "object"
    description: "Canonical in-memory BacklinkPull value."
---

# Subroutine: data/csv-normalise

## Purpose

Read `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`, resolve known Ahrefs export aliases to canonical Ahrefs v3 field names, and return one canonical in-memory `BacklinkPull` value.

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

## BacklinkPull Contract

```typescript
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

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT`.
2. Read the manifest and resolve `raw_dir` as `seo/<site_slug>/backlink-pulls/<run_id>/raw/` from manifest fields.
3. Load `raw/anchors.csv`, `raw/referring-domains.csv`, and `raw/backlinks.csv`; HALT with the matching per-file missing condition when absent.
4. Read each header row and resolve aliases to canonical names using the closed alias map above. Preserve unknown headers under each row's `extra` and record them under `manifest.unknown_headers.<source-file>`.
5. HALT `HEADER_REQUIRED_COLUMN_MISSING` when any required canonical column is still absent after alias resolution. The HALT must include the filename and the missing canonical column names.
6. Parse `AnchorSummaryRow[]`, `ReferringDomainRow[]`, and `BacklinkRow[]`, coercing numbers and boolean-or-null values exactly at this boundary.
7. For each `BacklinkRow`, compute `link_id = sha1(url_from + "|" + url_to + "|" + anchor)`. Prefer explicit `is_nofollow` when present; otherwise derive `rel_attributes.nofollow = !is_dofollow`. Preserve raw `is_dofollow` in `extra`.
8. Return the `BacklinkPull` value to the caller.

## Outputs

Returns `BacklinkPull` to the caller; does not write the value to disk. The fixture's `expected-normalised.json` is a test oracle, not a runtime artifact.

## Verification

After completion, verify:

- [ ] Required CSV columns match `prep/csv-ingest-doctor.md`.
- [ ] Missing required canonical headers HALT `HEADER_REQUIRED_COLUMN_MISSING` after alias resolution.
- [ ] Known alias headers resolve cleanly and do not populate `manifest.unknown_headers`.
- [ ] Unknown headers are preserved in row `extra` and named in `manifest.unknown_headers`.
- [ ] `is_spam` parses to `boolean | null`; `spam_score_raw` remains optional string enrichment.
- [ ] `is_dofollow` is not exposed as a typed first-class `BacklinkRow` field.

## HALT Conditions

- `HALT: MISSING_INPUT: manifest_path` - Required input missing.
- `HALT: MISSING_ANCHORS_CSV: [raw_dir]/anchors.csv` - Anchors CSV missing.
- `HALT: MISSING_REFERRING_DOMAINS_CSV: [raw_dir]/referring-domains.csv` - Referring domains CSV missing.
- `HALT: MISSING_BACKLINKS_CSV: [raw_dir]/backlinks.csv` - Backlinks CSV missing.
- `HALT: HEADER_REQUIRED_COLUMN_MISSING: [file, columns]` - One or more required canonical columns missing.
