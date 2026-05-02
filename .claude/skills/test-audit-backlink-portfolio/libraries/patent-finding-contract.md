# PatentFinding Contract

## Purpose

Define the shared `PatentFinding` shape emitted by the four patent-bound backlink audit detectors:

- `analysis/patent-branded-share`
- `analysis/patent-context-fingerprint`
- `analysis/patent-source-topicality`
- `analysis/patent-surge-detection`

Detectors return `PatentFinding[]` in memory. They do not write this value to disk.

## Shape

```typescript
interface PatentFinding {
  finding_id: string;
  detector_id:
    | "patent-surge-detection"
    | "patent-context-fingerprint"
    | "patent-source-topicality"
    | "patent-branded-share";
  citation_keys: Array<
    | "us-6285999"
    | "us-7603345"
    | "us-8407231"
    | "us-8577893"
    | "us-10235423"
  >;
  caveats: string[];
  severity: "info" | "low" | "medium" | "high" | "critical";
  scope: "target" | "competitor";
  competitor_slug?: string;
  pattern_name: string;
  evidence: {
    anchor_rows: ClusteredAnchorSummaryRow[];
    referring_domain_rows: ReferringDomainRow[];
    backlink_rows: BacklinkRow[];
    metrics: Record<string, number | string | number[]>;
  };
}
```

`competitor_slug` is present only when `scope === "competitor"`.

The `number[]` value variant is used by `analysis/patent-surge-detection` to carry `daily_counts`. Other detectors continue to use `number | string` values only.

## Finding ID

Compute `finding_id` as:

```text
sha1(detector_id + "|" + scope + "|" + (competitor_slug ?? "") + "|" + pattern_name + "|" + evidence_fingerprint)
```

Trace finding exception: when `detector_id === "patent-surge-detection"` and `pattern_name === "no surge detected"`, compute `finding_id` as:

```text
sha1("patent-surge-detection|trace|" + window_start + "|" + window_end)
```

This exception keeps clean-baseline trace findings stable for identical windows while allowing separate windows to retain distinct identities.

Compute `evidence_fingerprint` as:

```text
sha1(sorted_link_ids ++ "\n" ++ sorted_anchor_texts ++ "\n" ++ sorted_domain_names)
```

Each component is an empty string when its evidence row array is empty:

- `sorted_link_ids`: `BacklinkRow.link_id`, byte-wise lexicographic order.
- `sorted_anchor_texts`: anchor text from `ClusteredAnchorSummaryRow`, byte-wise lexicographic order.
- `sorted_domain_names`: `ReferringDomainRow.domain`, byte-wise lexicographic order.

## Emit Order

Each detector sorts emitted findings by this tuple before returning:

```text
(scope, competitor_slug || "", pattern_name, finding_id)
```

## Caveats

Each detector populates `caveats` from the bound patent kit entries' `## Caveats` sections at emission time. Detectors do not hardcode caveat text.

Populate `caveats` when either condition is true:

- the bound hook is `[interpretive]`
- the bound kit entry's caveat materially applies to the emitted finding's pattern

## Context Fingerprint Corpus

`analysis/patent-context-fingerprint` computes rare-token frequency over one `BacklinkPull` at a time.

The corpus is the set of snippet tokens drawn from `BacklinkPull.links` rows where both `snippet_left` and `snippet_right` are populated. Token frequency is computed over this retained-row corpus only. Rows without both snippets contribute no corpus evidence.

The calibrated rare-token cutoff is:

```text
min(0.12, 30 / count(retained_rows))
```

On the canonical fixture, `count(retained_rows) = 270`, so the cutoff is `0.111111111111111`. This admits the seeded context-fingerprint shared tokens and leaves the branded baseline without a shared rare-token cluster.

## Verification Rule

Every detector subroutine must reference this library by path in its `## PatentFinding Contract` section and must not redefine `interface PatentFinding`.
