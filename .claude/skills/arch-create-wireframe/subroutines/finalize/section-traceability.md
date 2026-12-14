---
name: finalize/section-traceability
parent_skill: arch-create-wireframe
version: "2.0.0"
description: |
  Traceability gate over the assembled stem lists, briefs and sidecars. HALTs on any failing code.
inputs:
  required:
    - key: output_path
      type: path
      description: "Wireframes dir <deliverables>/architecture/wireframes/<project>/"
    - key: evidence_path
      type: path
      description: "Evidence dir <deliverables>/architecture/evidence/<project>/"
    - key: business_data_path
      type: path
      description: "Client business folder"
outputs:
  - key: traceability_status
    type: string
    description: "PASS when every check holds"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Section Traceability (Finalize)

## Purpose

Checks every stem list, brief and sidecar against the cards, counts, route facts and business records. This subroutine is a leaf: it runs the script, records the verdict and dispatches nothing.

## Process

### Step 1: Run The Gate

```bash
bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts --wireframes <output_path> --evidence <evidence_path> --business <business_data_path> --json
```

Exit 0 is PASS, 1 is FAIL, 2 is a usage error. The JSON is `{verdict, codes, details, reports}`. Each detail reads `<CODE>: <route or stem> <field>: <detail>`.

Failing codes:

| Code | Fails when |
|---|---|
| `UNADDRESSED_LOCK` | A page lock is neither hosted nor dropped with backing: a `lock` waiver naming the key, the page's read, the four counts and a reason for a dropped punished lock (never the share), a `client_fact` waiver for a not-offered lock, or an operator `prohibited_sections` entry for its section. |
| `SOURCE_UNRESOLVED` | A section or `required_topics` source does not resolve (`kit/contracts.md` §Source Tiers), or a sidecar `borrowed_bans[i]` pick is not a borrow candidate or a `punished_bans[i]` pick or `prohibited_topics` punished entry names no counts row or a blank rationale (`kit/contracts.md` §Facts-Only Briefs). |
| `ROUTE_STEM_MISSING` | A route-facts route is in no stem. |
| `ROUTE_STEM_AMBIGUOUS` | A route is in two or more stems. |
| `CARD_TOPIC_UNMAPPED` | A card topic of a read used by a stem's pages is in no section's `topics` and has no `consensus` or `rare` waiver. Lock keys are outside this rule. |
| `AREA_SECTION_MISSING` | A stem holding a `city_service` page or a page with an area has no `local-area` section. |
| `SERVICES_SECTION_MISSING` | A local-route stem holding a `gbp_landing_page` or `home` page has no `services-grid` section. |
| `BRIEF_MISSING` | A page with a read or route facts has no page brief. |
| `TRUST_FACT_GAP` | A `client_fact` source cites a missing `facts/trust.yaml` key. |
| `SOURCE_MAP_MISSING` | A stem list has no sidecar. |
| `UNBACKED_SECTION` | A section has no source record. |
| `INVALID_SOURCE_TIER` | A `source_tier` is outside `consensus`, `rare`, `lock`, `client_fact`, `default`, `operator`. |
| `OVERRIDE_STALE` | An `overrides.yaml` stem or section id no longer exists. |

`reports` holds `TRUST_FACT_GAP <key>` lines for missing `licences`, `insurance`, `guarantees` or `pricing_stance` that no section cites. They are reported, never failing.

### Step 2: Handle The Verdict

- PASS: record `traceability_status: PASS` and the `reports` lines in the log, then continue.
- FAIL or exit 2: `HALT` with every printed detail line, recorded in the log. Fix the sidecar named by the detail and rerun `finalize/pool-stems` Step 3, or halt for the operator on `OVERRIDE_STALE` and `TRUST_FACT_GAP`.

## Validation Checklist

- [ ] Gate run with `--wireframes`, `--evidence`, `--business` and `--json`
- [ ] PASS recorded with its reports, or HALT with every detail line
- [ ] No sibling subroutine dispatched
