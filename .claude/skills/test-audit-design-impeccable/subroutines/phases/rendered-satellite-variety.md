---
name: phases/rendered-satellite-variety
parent_skill: test-audit-design-impeccable
version: "1.0.0"
description: |
  Homepage variety judgment for one satellite network when it arrives as a
  batch unit. Views every listed site's rendered / capture and decides, for
  every unordered pair, whether the two homepages read as the same design,
  then writes variety-findings.json through the satellite-review-records
  module.
inputs:
  required:
    - key: spec_path
      type: path
      description: "The network's variety spec at <network_root>/08-review/variety-spec.json."
outputs:
  - key: variety_findings
    type: path
    description: "<network_root>/08-review/variety-findings.json written through satellite-review-records."
---

# Subroutine: phases/rendered-satellite-variety

## Purpose

Compare the rendered homepages of every site in one satellite network. The unit's `spec_path` is the variety spec the prep route wrote; the unit writes one `variety-findings.json` for the whole network. The unit only names pairs: it emits no repair requests and no per-site verdicts — verify turns same-design pairs into requests. The review never edits an assignment, a page, or a dist.

## Inputs Resolved From the Unit

| Input | Resolution |
|---|---|
| `network_root` | `spec_path` with the `08-review/variety-spec.json` tail removed. |
| `sites` | The spec's `sites` list: the compared site ids. |
| capture manifests | The spec's `capture_manifest_paths`: the absolute path to each site's `08-review/capture/manifest.json`. |

## Process

### Step 1: Load the spec plus manifests

Read the unit's `variety-spec.json`. For every site in `sites`, read the capture manifest `capture_manifest_paths` names and compute its `capture_manifest_hash` = sha256 of the manifest file bytes. Compute all hashes with one Bash call:

```bash
bun -e 'import { createHash } from "node:crypto"; import { readFileSync } from "node:fs"; import { basename, dirname } from "node:path"; const out = {}; for (const m of process.argv.slice(2)) out[basename(dirname(dirname(dirname(m))))] = createHash("sha256").update(readFileSync(m)).digest("hex"); console.log(JSON.stringify(out))' <each site's manifest path>
```

### Step 2: View the rendered homepages

Each manifest's `pages[]` entry for `/` names one `default` capture per width (`width` one of 360, 390, 1024, 1440), each naming a PNG under the manifest's directory. For every site, view the rendered `/` at every listed width: `home-1440.png` carries the desktop composition and `home-360.png` carries the phone shape. Menu-open and other state captures are not variety evidence.

### Step 3: Judge every unordered pair

For every unordered pair of `sites`, decide whether the two rendered homepages read as the same design and record `same_design` plus a non-empty reason for each aspect:

- `composition`: the section stack and layout structure of the page.
- `type`: the type pairing and text treatment.
- `colour`: the palette and how colour is distributed.
- `imagery`: the photo or graphic treatment.

A reason names what the captures show on both `same_design: true` and `same_design: false`. When `sites` holds one member, `pairs` is `[]`.

### Step 4: Write the findings

Write the findings JSON to a scratch file under the network's review directory (for example `08-review/.variety-findings.pending.json`), then:

```bash
bun -e 'import { readFileSync } from "node:fs"; import { writeVarietyFindings } from "./.claude/skills/_shared/libraries/satellite-review-records.ts"; const [root, file] = process.argv.slice(-2); await writeVarietyFindings(root, JSON.parse(readFileSync(file, "utf8")))' <network_root> <scratch-file>
```

The recorded file is written by `writeVarietyFindings` (the parser `parseVarietyFindings` in `_shared/libraries/satellite-review-records.ts` rejects anything else). A non-zero exit means the findings violated the record schema: fix the record and retry; never hand-edit `variety-findings.json` directly. Delete the scratch file afterward. The findings object is:

```json
{
  "$schema": "../_shared/libraries/variety-findings.schema.json",
  "_schema_version": "1.0.0",
  "review_session_id": "<handoff.id>/<unit_id>",
  "sites": ["<site>", "..."],
  "capture_manifest_hashes": { "<site>": "<sha256 of that site's capture manifest>" },
  "pairs": [
    {
      "sites": ["<a>", "<b>"],
      "same_design": true,
      "reasons": { "composition": "...", "type": "...", "colour": "...", "imagery": "..." }
    }
  ]
}
```

Rules the record must satisfy:

- `pairs` covers every unordered pair of `sites`.
- Every pair carries `same_design` plus a non-empty reason for each of `composition`, `type`, `colour`, `imagery`.
- `capture_manifest_hashes` values are the lowercase sha256 hex of each listed site's capture manifest, keyed only by listed sites.
- When `sites` has one member, `pairs` is `[]`.
- `review_session_id` is the running handoff `id` joined to the `unit_id`.
