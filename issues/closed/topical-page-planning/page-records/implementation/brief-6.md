# Brief U6: planner exclusion plus schema-mapper fields

## 1. Goal

Enforce one-use-per-network allocation in the planner and carry metadata through the schema mapper: plan D9 (mapper side), D10 (checklist 11, 12).

## 2. Numbered acceptance criteria

1. Each affected site is planned with exclusion equal to peer frozen `record_id`s plus `record_id`s drawn by earlier affected sites in config order; the frozen record file is never written by the planner.
2. A new `network-plan.test.ts` case with two affected sites sharing one record pool proves disjoint `record_id` allocation and peer-holding exclusion; rerun of the same plan is byte-identical.
3. `schema-mapper.ts` `SitemapPage` carries optional `record_id,subject,group` with no token or purity behavior change.
4. Existing `network-plan` suite is green with setup extended for `page_records` needs (fixture `page-records.json` with matching groups, valid unique slugs).

## 3. Read-first list

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (pass 1, `peerState`, persona/sitemap loop)
- `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (`SitemapPage`)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (`writeSizedPools`, peer setup)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`GenerateInput.excluded_record_ids`, landed by U3; if absent, stop and return a mismatch)
- Copy pattern: the existing `blacklist` accumulation across the pass-1 loop
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `arch-plan-satellite-network/scripts/network-plan.ts`, `arch-plan-satellite-network/scripts/schema-mapper.ts`, `arch-plan-satellite-network/test/network-plan.test.ts`. Prerequisites: U1 (paths) and U3 (exclusion input) landed. No shared test resource.

Binding behavior:

- `peerState`: also collect `recordIds: Set<string>` from peer `03-ia/sitemap.json` pages carrying `record_id` (missing key on old entries means no exclusion, never an error).
- Pass 1: `const drawnRecordIds = new Set<string>()`; peer branch adds peer ids to a `peerRecordIds` set; affected branch passes `excluded_record_ids: [...peerRecordIds, ...drawnRecordIds]` into `generateSitemap`; after each affected sitemap, add its pages' `record_id`s to `drawnRecordIds`. Config order is the existing loop order; no sorting.
- No writes to any pool file; peers stay read-only (the existing missing-input halt stays).
- Mapper: three optional fields on the interface only.
- Test setup: add a `page_records` branch in `writeSizedPools` collecting summed needs per group layout, then write one `pools/page-records.json` with hub/topn groups plus matching children at 3:1/2:1, slugs `fixture-<kind>-<group>-<i>` lowercased with valid pattern, unique titles; keep all other setup lines.

## 5. Do-not, reasons and exceptions

- Do not touch the generator, pool build, briefs, schemas, lib, or docs: other units own them.
- Do not rewrite the frozen record file per site and do not reorder sites: config order plus read-only pools is the determinism contract.
- Do not use the new mapper fields in tokens or purity: pass-through only.
- Do not commit anything under `issues/`: the phase gate refuses it.
- On any conflict between this brief and the plan, return a mismatch with file, line, and smallest fix instead of changing scope or an interface; the exception is a revised brief from B authorizing the change.
- Restated: other units' files stay out because waves share the lane; per-site rewrites and reordering stay out because determinism depends on them; mapper behavior stays unchanged because the fields are pass-through; mismatches return to B because only B revises the contract.

## 6. Ordered steps

1. Add the failing disjoint-allocation plus rerun-identity case to `network-plan.test.ts` first (criterion 2).
2. Implement peer collection plus the exclusion loop to green it (criteria 1-2).
3. Add the mapper fields and extend `writeSizedPools` for `page_records` needs (criteria 3-4).
4. Run section 7 commands; repair only this unit's files. About 3 files, under 20 turns; beyond that return a mismatch with evidence.

## 7. Commands

From the worktree root, after `bun install`:

```sh
export AKROGON_BASE=ce0e1b6550c7b1f96a034209234c829cf349d4f5
bun test ./claude/skills/arch-plan-satellite-network/test/network-plan.test.ts
bun run hooks:parity && bun run contracts:verify
```

Run only these, never the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted results, including proof the pool file bytes are untouched by the planner run.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
