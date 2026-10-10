# Brief 1 (U1): research skill, file format, check script, effort pin

## 1. Goal

Create the skill `write-research-voc`, define the `voc/research.md` format in voc-mining.md, add the deterministic check script with its test, and pin the skill to claude-opus-5-5/medium with an oracle row. Plan decisions D1, D2, D3, D4, D10 (pin parts). Leaf plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/client-research/voc-research-step/plan.md`.

## 2. Acceptance criteria

1. `.claude/skills/write-research-voc/SKILL.md` exists with:
   - `model: claude-opus-5-5`, `effort: medium`, `context: fork`, `argument-kind: handoff`, `argument-hint: "[handoff-json-path]"`, tools and allowed-tools `Read, Write, Bash, WebSearch, WebFetch`, `workspace` and `output-type` as the schema requires
   - the ten `inject-context` page lines (copy arch-discover-providers exactly, renamed)
   - required input `business_data_path` (path). Optional input `refresh` (boolean, default false, operator asked for a refresh).
   - `produces`: `- key: voc_research_path`, `output_path_pattern: "/.spec/shared/business/voc/research.md"`, `format: markdown`, `description: "Sourced customer quotes with scope snapshot"`
   - `routes:` with only `default:` listing its subroutines
   - `libraries` (or the method-library mechanism the skill schema uses) pointing at `_shared/libraries/r0-intel-method/voc-mining.md`
2. The skill body and subroutines name source types (client reviews, competitor reviews, forums/Reddit/communities, Q&A and People-Also-Ask, market listings). They never name a tool or vendor: no `blepsis`, `DataForSEO`, `Google Maps` selectors, `CDP`. Outside reads say "follow the orchestrator Browser Access rules (`.claude/workflow/orchestrator.md` Browser Access) and `_shared/subroutines/connectors/browser-automation.md` for pages that need a browser". Local-only sources apply only when the business is local.
3. The run steps (D4) are in the skill:
   1. Read the handoff. Read `<business_data_path>` offer, audience and market facts (info.md, audience.md, services, competitors.md, customers/testimonials.md as context only).
   2. If `<business_data_path>/voc/research.md` exists, compare its `scope` with the folder's current offer, audience and market. Decide `build` (no file), `reuse` (same scope, `refresh` not true) or `refresh` (scope changed or `refresh: true`).
   3. Reuse: write nothing under the business folder. Log the decision and stop.
   4. Build or refresh: gather quotes, write the draft to the run's log folder (next to the execution log), run the check script on the draft. Fix and recheck until it passes.
   5. Copy the checked draft to `<business_data_path>/voc/research.md` with ONE Write tool call (never Bash, never Edit). The old file stays until that Write.
   6. Log `research_decision: build|reuse|refresh` with `reason`, the sources tried, and the check result.
   - Only verbatim quotes are saved. Inferred phrasing is never an entry. When nothing usable is found, save the file with empty `entries` and every source tried with its reason, and log that writing will stop for the operator.
   - Real competitor or market quotes keep their tag and never stand for the client's own outcomes.
4. voc-mining.md gains a section "Research file format" defining the frontmatter below (this is the one place the format is defined; the skill points at it). The existing :76 Discipline sentence stays word for word.
   ```yaml
   scope:
     offer: <string>
     audience: <string>
     market: <string>            # place or "national" / "online"
     sources: [<source type>, ...]
   built: <YYYY-MM-DD>
   route: default
   sources_tried:
     - { source: <source type or site>, url: <https url>, result: found|none|blocked, reason: <string> }
   entries:
     - quote: <verbatim text>
       source_url: <https url>
       context: <who said it, where, about what>
       retrieved: <YYYY-MM-DD>
       source_tag: client|competitor|market
       bucket: pains|desired_outcomes|tried_before|triggers|objections
   ```
   A body below the frontmatter may group the entries for reading. The frontmatter is the record.
5. `.claude/skills/write-research-voc/scripts/check-voc-research.ts <path>`:
   - parses the frontmatter with js-yaml (already a dependency; check package.json) into typed records, no `any`/`unknown` left after parsing
   - stdout `usable` and exit 0 when entries has at least one valid entry
   - stdout `empty` and exit 0 when entries is empty and sources_tried is non-empty with a non-blank reason each
   - exit 1 with a named error on stderr for: missing file, no frontmatter, missing or blank scope field, entry missing any of the six fields, unknown `source_tag`, unknown `bucket`, non-https `source_url`, empty entries with empty `sources_tried`, a `sources_tried` row without reason
6. `.claude/hooks/tests/voc-research-check.test.ts` runs the real script as a CLI (spawn `bun <script> <tmpfile>`) on temp files: usable, empty-with-reasons, empty-without-sources, bad tag, bad bucket, missing field, non-https URL. Show red before the script exists (or one deliberate break) and green after.
7. `contracts-verify.ts`: `AssignmentBasis` gains `| { kind: 'operator-2026-10-07'; decision: 'voc-research' }` and `EFFORT_ORACLE` gains `'write-research-voc': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'voc-research' } }`. Any exhaustive switch over basis kinds handles the new kind.
8. `skill-effort-pins.test.ts` "live pins match the design table": delete `expect(pins.length).toBe(92)` and the `expect(counts).toEqual({ high: 21, low: 4, medium: 58 })` block (and the counts loop if unused). Keep the per-skill set assertions. Reason (cite in the Test-Change trailer): brief done-criterion 8 says adding or removing a pinned skill needs no hand-edited skill or effort count.
9. `docs/reference-index.md` line 5 drops "93 skills plus" so it reads e.g. "`.claude/skills/<prefix>-<name>/SKILL.md` plus `_shared`, `_principles`, `_template`." `.claude/skills/AREA.md` gains one Key files line for `write-research-voc` (keep AREA.md at most 40 lines, sections Commands, Key files, Non-obvious patterns, See also).
10. `bun run contracts:verify` passes, except findings caused only by the skill not yet being in a blueprint or skill-dependencies.yaml being stale: run `bun run generate:deps` and include the regenerated `.claude/workflow/skill-dependencies.yaml` in your commit only if contracts:verify demands it. `bun test --isolate .claude/hooks/tests/page-line-contract.test.ts .claude/hooks/tests/skill-effort-pins.test.ts .claude/hooks/tests/voc-research-check.test.ts` passes.

## 3. Read first

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-discover-providers/SKILL.md` and its `kit/`, `subroutines/` (pattern to copy)
- `.claude/schemas/skill.schema.yaml` (frontmatter, routes, libraries)
- `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`
- `.claude/workflow/orchestrator.md:65-73` (Browser Access), `.claude/skills/_shared/subroutines/connectors/browser-automation.md`
- `.claude/workflow/orchestrator/handoff-schema.md` (`outputs.business_paths`, around :235)
- `.claude/workflow/scripts/contracts-verify.ts:414-470`
- `.claude/hooks/tests/skill-effort-pins.test.ts`, `.claude/hooks/tests/page-line-contract.test.ts`
- `.claude/skills/AREA.md`, `docs/reference-index.md`

## 4. Change list and interfaces

Owned paths (only these):
- `.claude/skills/write-research-voc/**`
- `.claude/skills/_shared/libraries/r0-intel-method/voc-mining.md`
- `.claude/hooks/tests/voc-research-check.test.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/skill-effort-pins.test.ts`
- `docs/reference-index.md`, `.claude/skills/AREA.md`
- `.claude/workflow/skill-dependencies.yaml` only if contracts:verify needs regeneration

Interfaces later units use:
- CLI `bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <path>` → stdout `usable` | `empty`, exit 0; else stderr named error, exit 1.
- Dispatch handoff: `inputs.business_data_path`, optional `inputs.refresh`, `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`, `outputs.log_path`.
- Log field `research_decision: build|reuse|refresh` plus `reason`.
- Prereqs: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit blueprints, the landing writer, write-content, or other tests. Other units own them; parallel workers edit them. Exception: none.
- Do not add a `local` route, `facts/local.md` or area facts. They belong to the leaf local-area-facts. Exception: none.
- Do not name any tool or vendor in the skill body or its subroutines. Brief criterion 7 lets a later DataForSEO integration plug in unchanged. Exception: the path `_shared/subroutines/connectors/browser-automation.md` and the orchestrator Browser Access reference may be named.
- Do not add fallbacks, inferred entries, or caps on retrieval count/time. Design forecloses them. Exception: none.
- Do not run live model or browser runs. A runs them later. Exception: none.
- Mismatch: if the schema or a contract check forces a different interface, return a mismatch with evidence instead of changing the interface. Exception: a revised brief from A.

Reasons restated: other units own those paths, the local route belongs to another leaf, tool names would block the DataForSEO plug-in, inference is foreclosed, live runs are A's.

## 6. Steps

1. Write `voc-research-check.test.ts` (criterion 6). Run it, see red.
2. Write the check script (criterion 5). Green.
3. voc-mining.md format section (criterion 4).
4. Skill folder: SKILL.md, kit/quickref.md, default-route subroutine(s) (criteria 1-3). Keep it small: one or two subroutines are enough.
5. contracts-verify basis and oracle row, effort-pins test edit (criteria 7, 8).
6. reference-index and AREA line (criterion 9).
7. Run the commands in section 7 and the tests in criterion 10.

Advisory size: about 9 files, under 40 turns.

## 7. Commands

Install first in your worktree: `bun install --frozen-lockfile`.

Changed-test command:
`AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c 'bun install --frozen-lockfile && bun run hooks:parity && bun run contracts:verify'`

Plus the targeted tests in criterion 10.

## 8. Done-when, evidence, report

All criteria met, commands green, one commit on your worktree HEAD with a message in the repo's style (e.g. `feat(research): ...`). No co-author line. The commit changes the existing test `skill-effort-pins.test.ts`, so its message ends with a final trailer block line:
`Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts brief done-criterion 8: adding or removing a pinned skill needs no hand-edited skill or effort count`

Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
Commit: <sha>
