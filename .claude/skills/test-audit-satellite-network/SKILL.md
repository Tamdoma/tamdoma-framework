---
name: test-audit-satellite-network
aliases:
  - test-audit-pbn-network
description: |
  Audits satellite-network sites before deployment with strict per-site gates, direct HTTP dilutor liveness checks, deterministic artifact validation, and network-wide similarity comparisons. It emits deploy-readiness JSON, audit reports, comparison payloads, and halt evidence for satellite networks without bypass flags or soft-failure modes.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: testing
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/per-site
  network-comparison:
    - phases/network-comparison
  rendered-review-prep:
    - phases/rendered-review-prep
  rendered-review-verify:
    - phases/rendered-review-verify
inputs:
  variants:
    - when:
        route: rendered-review-verify
      required:
        - key: network_id
          type: string
          description: "Satellite network id; the rendered-review-verify gate reads it from the gate handoff it is handed, and blueprint handoffs carry it as a propagated binding."
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-satellite-network "$ARGUMENTS" --page 10`


# satellite network Network Quality Audit

## Subroutines

| id | purpose | use when | multi-fit |
|----|---------|----------|-----------|
| `phases/network-comparison` | Run network-level comparison after per-site payloads exist. | The handoff mode is network-comparison. | ordered-only |
| `phases/per-site` | Run the per-site Quality Gate batch. | The handoff mode is per-site. | ordered-only |
| `phases/rendered-review-prep` | Capture affected sites' dists and open rendered-review batches. | The handoff mode is rendered-review-prep. | ordered-only |
| `phases/rendered-review-verify` | Rendered-review gate: comparison rerun, review freshness, variety coverage, envelope merge, pre-gate STATUS. | The handoff mode is rendered-review-verify. | ordered-only |
| `validation/check-cross-site-content-overlap-deferred` | Emit per-site content shingles for later pairwise comparison. | Per-site mode reaches the content payload step. | yes |
| `validation/check-dilutor-liveness` | Validate dilutor URLs are live. | Per-site mode checks authority dilutors. | yes |
| `validation/check-dom-uniqueness-deferred` | Emit structural digests for later network comparison. | Per-site mode reaches the DOM payload step. | yes |
| `validation/check-generator-metadata` | Confirm generator metadata is absent. | Per-site mode checks built HTML. | yes |
| `validation/check-image-slots-and-exif` | Verify image slots and EXIF/XMP/IPTC stripping. | Per-site mode checks image outputs. | yes |
| `validation/check-lighthouse` | Verify page-kind Lighthouse sample against floors. | Per-site mode checks performance floors. | yes |
| `validation/check-link-payload` | Compare planned client links against rendered per-route counts and the planned URL; an excluding rank route keeps the client out of its list and the anchor in a body paragraph outside the list, header, navigation and footer. | Per-site mode checks link payload. | yes |
| `validation/check-reachability` | Verify every indexable sitemap route is reachable by same-origin rendered anchors from the homepage. | Per-site mode walks rendered links. | yes |
| `validation/check-rendered-contrast` | Verify semantic carriers on every page and sampled rendered text against WCAG AA in every declared scheme. | Per-site mode checks generated visual contrast. | yes |
| `validation/check-schema-validity` | Verify JSON-LD parse and persona/site-type consistency. | Per-site mode checks structured data. | yes |
| `validation/check-sitemap-and-robots` | Verify sitemap and robots outputs. | Per-site mode checks SEO publication files. | yes |
| `validation/network-design-system-uniqueness` | Verify every site uses a distinct design system slug. | Network-comparison mode checks design uniqueness. | yes |
| `validation/network-dom-structural-pairwise` | Compare DOM structural digest similarity. | Network-comparison mode checks DOM uniqueness. | yes |
| `validation/network-content-overlap-pairwise` | Compare page-content shingle overlap. | Network-comparison mode checks content uniqueness. | yes |
| `validation/network-url-slug-jaccard` | Compare URL slug set overlap. | Network-comparison mode checks slug overlap. | yes |

When the resolved route carries no entries, use `handoff.objective`, `handoff.inputs.mode`, and resolved input paths to choose `phases/per-site`, `phases/network-comparison`, or the ordered set needed for that mode. Halt with `NEEDS_CLARIFICATION` when the request cannot be mapped safely. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run startup before dispatch. A resolved route with entries executes exact targets in order; never reorder, skip, substitute, or use a singular target field. A resolved route with no entries delegates local planning to this skill body.

## Purpose

This skill is the strict deploy-readiness gate for the satellite-network blueprint. It reads already-produced site deliverables, writes audit artifacts, and never mutates production deliverables such as `07-build/dist/`, `01-persona/`, or `06-images/`.

## Input

The skill receives a `handoff-v1` JSON path as `$ARGUMENTS`.

Required inputs:
- `mode`: `per-site` or `network-comparison`
- `network_config_path`: Path to `satellite-network-config.json`
- `ledger_path`: Path to the network ledger
- `site_root`: Required for per-site mode
- `payload_paths`: Required for network-comparison mode
- `network_root`: Required for network-comparison mode

Required outputs:
- `log_path`
- `site_audit_dir` for per-site mode
- `network_dir` for network-comparison mode

## Process

### Step 0: Load Handoff

1. Read the handoff JSON from `$ARGUMENTS`.
2. Validate `$schema` is `handoff-v1`.
3. Extract `handoff.inputs.*` and `handoff.outputs.*`.
4. Halt with `INVALID_HANDOFF` if required fields are missing.

### Step 1: Dispatch Mode

Run only the phase subroutine the resolved route names: `phases/per-site` for `mode: per-site`, `phases/network-comparison` for `mode: network-comparison`, and the review-prep or review-verify phase for its route. Each runner script executes preflight before checks and post-audit validation after them inside its own process; there is no separate preflight or post-audit step.

### Final Step: Return

Return exactly:

```text
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Handoff JSON was read before any audit work.
- [ ] The audit halts on uncalibrated thresholds, missing inputs, and unsupported tool versions.
- [ ] Per-site mode writes `08-audit/audit-report.md`, `08-audit/deploy-readiness.json`, and `08-audit/per-site-comparison-payload.json`.
- [ ] Network-comparison mode writes `09-network/network-comparison.json` and `09-network/network-deploy-readiness.json`.
- [ ] Runtime artifacts that the orchestrator polls contain no wall-clock timestamps.
- [ ] Strict halt behavior has no bypass flags or soft modes.
