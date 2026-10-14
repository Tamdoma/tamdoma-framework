---
name: "analysis/service-page-coverage"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "analysis"
description: |
  Invoke the coverage entry to emit one CoverageFinding per cluster.csv row;
  coverage evaluation runs in scripts/service-page-coverage.ts and reports
  unavailable while no declared page_inventory exists in the shared pack.
inputs:
  required:
    - key: "manifest_path"
      type: "path"
      description: "Path to the per-run backlink audit manifest."
  optional:
    - key: "shared_pack_root"
      type: "path"
      description: "The selected technical pack from manifest.technical_pack.root, resolved against the workspace root when recorded."
outputs_written:
  - path: "seo/[site_slug]/backlink-pulls/[run_id]/analysis/coverage-findings.json"
    description: "Bare CoverageFinding[] array written by the coverage entry."
outputs:
  - key: "coverage_findings"
    type: "array"
    description: "CoverageFinding values the entry wrote to analysis/coverage-findings.json."
---

# Subroutine: analysis/service-page-coverage

## Purpose

Emit one structured `CoverageFinding` per `cluster.csv` row. The entry is deterministic and performs no network access. Every finding reports `coverage_status: "unavailable"` while no declared `page_inventory` exists in the shared technical SEO pack.

The agent does not cross-reference by hand. Coverage evaluation is code in `scripts/service-page-coverage.ts`:

```text
bun .claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts --manifest <manifest_path> [--shared-pack-root <path>]
```

The entry writes `<run_root>/analysis/coverage-findings.json` and prints the same bare array on stdout. The subroutine reads the written file and returns it. A refusal exits non-zero with `CODE: <path>` on stderr and is propagated.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `manifest_path` | path | Path to the per-run backlink audit manifest; `manifest.technical_pack` is the only technical-pack binding the entry honors. |

Optional input:

| Input | Type | Description |
|-------|------|-------------|
| `shared_pack_root` | path | The selected technical pack from `manifest.technical_pack.root`, resolved against the workspace root. The entry verifies it equals the recorded binding before reading. |

## Output Shape

```typescript
interface CoverageFinding {
  detector_id: "service-page-coverage";
  severity?: "info" | "low" | "medium" | "high";
  cluster_id: string;
  cluster_signature: string;
  cluster_anchor_count: number;
  coverage_status: "zero" | "one" | "covered" | "unavailable";
  service_page_count: number;
  service_page_urls: string[];
  source_used: "technical-seo-audit" | "unavailable";
  unavailable_reason?: string;
  recommendation_seed?: string;
}
```

`cluster_id`, `cluster_signature`, and `cluster_anchor_count` come from the `normalized_label`, `cluster_signature`, and `link_count` columns of `cluster.csv`, the canonical cluster file produced by `analysis/anchor-cluster-keywords`. `unavailable_reason` is populated only when `source_used === "unavailable"`. `recommendation_seed` is populated only for `zero` and `one` findings from the phrase set `add-service-page-small-cluster`, `add-service-page-medium-cluster`, `add-service-page-large-cluster`, `expand-thin-coverage-small-cluster`, `expand-thin-coverage-medium-cluster`, `expand-thin-coverage-large-cluster`. Both `severity` and `recommendation_seed` are omitted on `unavailable` findings.

## Severity

| `coverage_status` | `cluster_anchor_count` | Severity |
|---|---|---|
| `zero` | `> 10` | `high` |
| `zero` | `[3, 10]` | `medium` |
| `zero` | `< 3` | `low` |
| `one` | `> 10` | `medium` |
| `one` | `[3, 10]` | `low` |
| `one` | `< 3` | `info` |
| `covered` | any | `info` |

`unavailable` findings carry no `severity` value; the current entry emits only `unavailable` rows.

## Unavailable Reasons

`unavailable_reason` strings the entry emits:

- `shared-pack-refused:<CODE>: <detail>` - the bound pack failed verification before read; the suffix carries the emitted HALT code (`PACK_MISSING`, `PACK_UNPARSEABLE`, `LEGACY_PACK`, `PACK_WRONG_SITE`, `PACK_CHANGED`) from `select-technical-pack.ts verify`.
- `shared-pack-none: no technical_pack recorded; no pack consulted` - the manifest records no technical pack and no bound override was passed; no pack is consulted.
- `shared-pack-missing-findings: no findings.json at <shared_pack_root>` - the verified shared pack has no readable `findings.json`.
- `shared-pack-no-page-inventory: no declared page_inventory in <shared_pack_root>/findings.json` - the pack's `findings.json` parsed and declared no `page_inventory`.
- `page-inventory-not-implemented: page_inventory declared in <shared_pack_root>/findings.json` - a declared `page_inventory` exists; evaluating it is the page-inventory leaf's scope, and this entry still reports `unavailable`.

## Procedure

1. Validate `manifest_path`; otherwise HALT `MISSING_INPUT: manifest_path`.
2. Invoke `bun .claude/skills/test-audit-backlink-portfolio/scripts/service-page-coverage.ts --manifest <manifest_path>`; pass `--shared-pack-root <shared_pack_root>` only when `manifest.technical_pack` is recorded — the override must resolve to the recorded root, and a mismatching path is refused `PACK_MISMATCH`. When no pack is recorded, omit the flag and no pack is consulted.
3. The entry reads `<run_root>/cluster.csv` (the manifest's directory; owned and written by `analysis/anchor-cluster-keywords`), probes the shared pack, writes `<run_root>/analysis/coverage-findings.json` with one `CoverageFinding` per cluster row sorted by `cluster_signature`, and prints the same array on stdout.
4. Read `<run_root>/analysis/coverage-findings.json` and return it as `coverage_findings`.
5. Propagate any refusal (`CODE: <path>` on stderr, non-zero exit) unchanged.

## Outputs

Writes `seo/[site_slug]/backlink-pulls/[run_id]/analysis/coverage-findings.json` (bare `CoverageFinding[]`). Returns `coverage_findings`, the same array the entry wrote.

## Verification

After completion, verify:

- [ ] The entry was invoked with `--manifest`; `--shared-pack-root` was passed only when `manifest.technical_pack` is recorded.
- [ ] A supplied or recorded pack was verified before `findings.json` was read; a `PACK_*`/`LEGACY_PACK` refusal produces `unavailable` findings with `unavailable_reason` `shared-pack-refused:<CODE>`.
- [ ] One `CoverageFinding` exists per `cluster.csv` row, sorted by `cluster_signature`.
- [ ] Every emitted finding reports `coverage_status: "unavailable"`, `source_used: "unavailable"`, a populated `unavailable_reason`, and empty `service_page_urls`.
- [ ] `severity` and `recommendation_seed` are omitted on `unavailable` findings.
- [ ] No network fetch was performed.
- [ ] `analysis/coverage-findings.json` exists at the run root after a successful invocation.

## Refusal Conditions

The entry exits non-zero with `CODE: <path>` on stderr and writes no outputs. Codes:

- `MISSING_INPUT: manifest_path` - Required input missing.
- `USAGE` - Missing flag value, duplicate flag, unexpected argument, or missing required `--manifest`.
- `MISSING_MANIFEST` - The manifest path does not exist or does not parse.
- `PACK_MISMATCH` - `--shared-pack-root` was supplied but does not resolve to the recorded `technical_pack.root`.
- `MANIFEST_MISSING_TARGET` - `--shared-pack-root` was supplied on a manifest with no `technical_pack` and no `target_url`.
- `MANIFEST_PACK_MALFORMED` - `manifest.technical_pack` is not an object or lacks `root`, `findings_sha256`, `target_host` strings.
- `MISSING_CLUSTER_CSV` - `<run_root>/cluster.csv` does not exist.
- `CLUSTER_CSV_HEADER_MISSING` - `cluster.csv` lacks one or more of `cluster_signature`, `normalized_label`, `link_count`.
- `MALFORMED_CSV` - `cluster.csv` contains an unterminated quoted field.
