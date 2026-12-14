---
name: finalize
parent_skill: write-satellite-content
inputs:
  required:
  - key: mode
    type: enum
    values:
    - prep
    - finalize
    - verify
    description: Route selector carried by every handoff.
  - key: network_config_path
    type: path
    description: Path to satellite-network-config.json.
  - key: providers_path
    type: path
    description: Path to `00-network/providers.json`.
  - key: network_id
    type: string
    description: Satellite network id, for example net-2026-09.
  - key: network_root
    type: path
    path_class: workspace-artifact-root
    description: Network artifact root seo/satellite-network/<network_id>.
---

# Finalize Phase

## Purpose

Sync the prep manifest against written pages, then write each affected site's `weave-manifest.json`, `refusals.json` and `refusals-explained.md` from page evidence, apply valid dilutor choices to `dilutors.json` (`link-plan.json` is never rewritten), and record idea outcomes. An existing evidence file for a keep-set page triggers `EVIDENCE_UNSTAMPED` before any write if it fails validation. The evidence must match the schema and page slug, and both its `generation` stamp's body hash and its anchor-judgment body hash must match the readable page body. Finalize never assembles a page itself, since those bytes would land outside the unit's completion record.

## Procedure

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/finalize-network.ts <network_id>
```

The script is the single sequential writer of the shared plan files during an update cycle and writes nothing for sites with no page evidence. Any non-zero exit or `HALT` line stops the phase; report the printed code verbatim.

## EVIDENCE_UNSTAMPED recovery

The halt groups the affected `site/slug` names by their recovery route. Nothing was written; act on each group, then rerun this script.

- **Content-manifest units** need a rewrite re-dispatch: enter the blueprint at the writing phase — `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at content-writing` — draft the content-writing blueprint handoff at the printed `round-<n>-parent.json` path beside the round directory, create the printed round's handoff directory and write `objective.md` there carrying the prep objective line (`Write each unit body and evidence draft per its spec_path brief, then run assemble-page.ts for page units.`), run the printed `batch-lane.ts rewrite` command verbatim, and dispatch each emitted handoff to `write-satellite-batch` workers. The workers' bodies and drafts are already on disk, so each worker runs `assemble-page.ts` and logs the unit.
- **Retained keep-set pages with both drafts** take the printed `assemble-page.ts <spec> <body>` command, one run per slug. Finalize looks for `bodies/<slug>.body.md` and the brief recorded in `generation.brief`. If the field is absent, finalize looks for `briefs/<slug>.json`.
- **Retained keep-set pages missing a draft** need the exact paths listed in the halt restored. You can also select the page in a new cycle and run content-prep and content-writing before finalizing.
