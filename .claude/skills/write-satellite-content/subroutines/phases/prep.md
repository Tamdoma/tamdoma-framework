---
name: prep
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

# Prep Phase

## Purpose

Write every page brief for the network, the cumulative `_content-manifest.yaml`, the deterministic `_batch-assignments.yaml`, then emit the batch handoffs that dispatch `write-satellite-batch` workers.

## Procedure

### Editorial direction

Before running the script, write one `<site>/04-content/editorial-direction.json` per affected site: `_schema_version` `1.0.0`, the `site_id`, a `reader_purpose` line naming who the site serves in this publication's own words, never a sentence pattern shared with sibling sites; the `required_facts` the site must carry; and `section_intents` mapping every page kind the site's sitemap or pending `new_article` ideas use to an ordered list of reader-facing intents, except contact, thank_you and dilutor_choice, which take no intents. The `section_intents` entries are this site's own editorial moves chosen from its purpose and evidence, never a restatement of the page kind's duties. The `required_facts` entries are facts the site must carry, stated where relevant — never stock wording and never an instruction to repeat a disclosure on every page. Unaffected sites' existing `editorial-direction.json` files and stored briefs are read-only context — they shape how this site's direction differs and are never rewritten.

A required fact may name only proper nouns that every planned page for that site can carry, excluding pages whose briefs carry no `direction`. If a real service-area region is missing from `geography.service_area` in the network config, the operator adds it. Prep does not edit network config. Narrow or rephrase facts that fail this rule, but keep operator-required scope facts in `required_facts`.

Then run `bun .claude/skills/write-satellite-content/scripts/check-editorial-direction.ts <network_config_path> <network_root> <network_id>`, the same command the `editorial-direction-complete` gate runs. A `DIRECTION_INVALID` line with code `DIRECTION_UNLANDABLE_FACT` names the site, direction file, fact index and noun. Other `DIRECTION_MISSING` or `DIRECTION_INVALID` lines name a site, file and field. Fix that site's direction file and rerun until the command exits 0.

### Briefs

Run from the repo root:

```bash
bun .claude/skills/write-satellite-content/scripts/prepare-briefs.ts <network_id>
```

The script resolves network roots from `network_id`, runs the pool smell gate first, and resolves pending update-cycle ideas. It checks required facts with the same rule as the preflight and exits 1 with `DIRECTION_UNLANDABLE_FACT` before writing anything if a fact fails. On success it writes briefs under `<site>/04-content/briefs/` and shells to batch-lane `create`. `prepare-briefs.ts` owns batch sizing: it runs the `batch-lane.ts fit` check and regroups oversize batches before `create`. An empty pending set prints `NO_UNITS` and skips create. Any non-zero exit or `HALT` line stops the phase; report the printed code verbatim.

## Chrome copy

After the script exits clean, write one `<site>/04-content/chrome.json` per affected site. Source each file from the site's `01-persona/persona.json` `editorial_identity` and the sitemap's `display_title` values, following `subroutines/shared/chrome-copy-instruction.md`: sites rendering at >=1.12.0 carry an ordered `nav_routes` selection (pick the header menu deliberately, then label each selected route); sites pinned below 1.12.0 keep section-root `nav_labels` only. Verify halts `VERIFY_CHROME_MISSING` when a site's file is absent.

Before finishing, run `bun .claude/skills/write-satellite-content/scripts/check-chrome-set.ts <network_config_path> <network_root> <network_id>`, the same command the `chrome-copy-complete` completion gate runs. Each `CHROME_SET_INVALID` line names a site, file, field and code; a nav-contract refusal also names `renderer=` and `source=` (the resolved renderer version and whether it came from the upgrade intent, the build record, or the current default). Fix that site's chrome.json and rerun until the command exits 0.
