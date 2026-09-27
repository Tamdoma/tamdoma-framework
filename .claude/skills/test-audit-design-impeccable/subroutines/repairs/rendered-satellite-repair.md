---
name: repairs/rendered-satellite-repair
parent_skill: test-audit-design-impeccable
version: "1.0.0"
description: |
  Repair unit for the rendered review. Runs apply-review-repair.ts to merge the
  unit's assignment findings into one variant slot map, re-render and
  re-capture the site, then re-judges it exactly as phases/rendered-satellite-review.
  The unit's completion is the re-reviewed outcome.
inputs:
  required:
    - key: spec_path
      type: path
      description: "The site's capture manifest at <site_root>/08-review/capture/manifest.json."
    - key: path
      type: path
      description: "The existing site-review.json; read for the failed verdict, then overwritten by the re-review."
outputs:
  - key: site_review
    type: path
    description: "<site_root>/08-review/site-review.json rewritten after repair."
---

# Subroutine: repairs/rendered-satellite-repair

## Purpose

A `kind: assignment` repair unit carries the gate's merged slot proposal for one site. This subroutine applies it, rebuilds and recaptures the site, and re-judges it against the peers' current captures. The repair is complete only when the re-written review reflects the new build.

## Process

### Step 1: Apply the repair

`site_root` is `spec_path` with the `08-review/capture/manifest.json` tail removed; `network_id` is the directory two levels above it. Run:

```bash
bun .claude/skills/dev-render-satellite/scripts/apply-review-repair.ts <network_id> <unit_id>
```

The script merges every `repair.items` assignment finding into one slot map, writes the assignment with `source: 'review'`, re-renders and audits the site through `renderSites`, and recaptures it. A non-zero exit fails this unit: log the stderr code and reason, skip the re-review, and continue with the next unit.

### Step 2: Re-judge

Run the same judgment as `phases/rendered-satellite-review` against the site's new capture manifest (Step 1 rewrote it): P1 per captured page, P2 per shared kind per region against the peers' current capture manifests, findings per the same map. Peers are read-only; their existing reviews and captures are never rewritten.

### Step 3: Write

Overwrite the unit's `output_path` (the same `site-review.json`) through the records module with the same invocation the phase subroutine documents. A repair unit's completion is this re-reviewed outcome, pass or fail.
