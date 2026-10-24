# Brief 1: legacy `drip_cadence` schema keys

## 1. Goal

Make the shared satellite-network config schema accept pre-dda95eaaa `drip_cadence` shapes, per plan decisions D1, D2 and D9: the four retired keys return as optional deprecated properties, exactly one ban source is required, and the README Schema Version section records the compatibility.

## 2. Numbered acceptance criteria

1. A `drip_cadence` with `banned_outbound_domains_path`, `site_domain_list_path`, `page_inventory_path_pattern` and `page_inventory_freshness_threshold_days` — and no `banned_outbound_domains` — validates.
2. A `drip_cadence` with both `banned_outbound_domains` and `banned_outbound_domains_path` fails validation naming `/drip_cadence`; a `drip_cadence` with neither also fails naming `/drip_cadence`.
3. `drip_cadence.additionalProperties` stays `false`; no other schema property changes.
4. The Schema Version section of the satellite-network README documents the 0.6.0 deprecated-key compatibility in one sentence.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — the `drip_cadence` block around line 330.
- `git show dda95eaaa~1:.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — historical key shapes (run in the worktree; the parent commit exists there).
- `.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts` — the planned tests (read-only for you; never edit).
- `.claude/workspaces/seo/satellite-network/README.md` — the `## Schema Version` section around line 41.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly two paths:

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`
  - In `drip_cadence`: remove `"banned_outbound_domains"` from `required`.
  - Add these optional properties to `drip_cadence.properties`, with the historical constraints from dda95eaaa~1:
    - `banned_outbound_domains_path`: `{ "type": "string", "minLength": 1, "deprecated": true, "description": "Pre-dda95eaaa ban-list path; still read by the drip cadence ban resolver." }`
    - `site_domain_list_path`: `{ "type": "string", "minLength": 1, "deprecated": true, "description": "Retired; ignored." }`
    - `page_inventory_path_pattern`: `{ "type": "string", "minLength": 1, "deprecated": true, "description": "Retired; ignored." }`
    - `page_inventory_freshness_threshold_days`: `{ "type": "integer", "minimum": 1, "deprecated": true, "description": "Retired; ignored." }` (historical default 30 may be kept)
  - Add to the `drip_cadence` object, at the same level as `required`/`properties`, the exactly-one-source guard:
    ```json
    "allOf": [
      { "anyOf": [ { "required": ["banned_outbound_domains"] }, { "required": ["banned_outbound_domains_path"] } ] },
      { "not": { "required": ["banned_outbound_domains", "banned_outbound_domains_path"] } }
    ]
    ```
  - Update the `drip_cadence` description so it states the ban policy may come from the inline list or the legacy path.
- `.claude/workspaces/seo/satellite-network/README.md` — inside `## Schema Version`, one sentence stating that `_schema_version` 0.6.0 accepts the four deprecated `drip_cadence` keys and that only `banned_outbound_domains_path` is still read.

No dependencies on the other unit (disjoint files). No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit the planned test file `legacy-config-compat.test.ts` or `run-fixture.ts` — tests are locked; a red or wrong planned test returns a mismatch to A, not a fix.
- Do not use a bare `oneOf` — its failure message cannot distinguish neither-present from both-present.
- Do not touch `approved_authority_pool_path` / `approved_dilutor_pool_path` — they already exist as deprecated optionals.
- Do not edit any other file, including `proposal-inputs.ts`, `proposal-context.ts`, `run-drip-cadence.ts` — those belong to the sibling unit; the exception is a revised brief from A authorizing it.

Reasons restated: the schema change is permissive-only and must never rewrite a config; widening scope beyond the two owned paths collides with the sibling unit. Return a mismatch instead of changing scope.

## 6. Ordered steps

1. In the worktree, run `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once (the worktree has no node_modules).
2. Edit the schema per section 4; verify the file parses (`python3 -c 'import json; json.load(open(<path>))'` or `bun -e` equivalent).
3. Run `akrogon run-check --name u1-legacy-readers -- bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`. Expected after your change: the four reader/schema tests pass (frozen pre-dda95eaaa readers, frozen inline readers, hash/seed/binding preservation, network-plan CONFIG_HASH_MISMATCH). The ban-resolver tests stay red until the sibling unit lands — that is expected, not your defect.
4. Edit the README sentence per section 4.
5. Commit your changes on the detached HEAD with a scoped message naming the leaf slug, e.g. `feat(legacy-config-compat): accept legacy drip_cadence keys with one ban source`.

Advisory size: 2 files, under ~12 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (once, first)
- `akrogon run-check --name u1-legacy-readers -- bun test ./.claude/workspaces/seo/satellite-network/test/legacy-config-compat.test.ts`

Run no other suite; A owns the rest.

## 8. Done-when, evidence and report

Done when criteria 1–4 hold, the schema parses, and your four reader/schema tests are green with resolver tests' red explained above. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
