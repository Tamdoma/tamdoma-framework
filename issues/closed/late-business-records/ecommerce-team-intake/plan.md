# Plan: ecommerce-team-intake

Debate off (`debate: no`); synthesized directly from brief.md and design.md. Verified live surface: `ecommerce-website.md` Phase 0 tree has no `team/` subtree and Phase 1 required information omits `team/overview.md`; `local-business-website.md` and `national-brand-website.md` already carry `team/overview.md` in their Phase 0 trees and neither asks in Phase 1 nor requires it at exit (so ecommerce exit validation stays unchanged). Requirement source: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` line ~189 pins `team/overview.md` next to `HALT with MISSING_BUSINESS_DATA: team` — the narrowest writer-side instruction naming the path (SKILL.md Step 0.5 names only the `team` category). `business-data-discovery.md` table row confirms the same path. No parser, schema, fixture or snapshot test reads the Phase 0 business tree (`blueprint.schema.yaml` validates frontmatter only; `contracts-verify.ts` and coverage scripts do not touch it), so no expected-output update is needed — design's open question answered: nothing reads the tree.

## Decisions

- **D1**: In `.claude/workspaces/website/blueprints/ecommerce-website.md` Phase 0 business tree, insert a `team/` subtree containing only `overview.md` (mirror national-brand comment style, ecommerce context), placed between `voc/` and `brand/` — the national-brand ordering. No `[member-slug].md` line: the check and `write-content` read only `overview.md`. Exit validation criteria unchanged (design correction).
- **D2**: In the same file's Phase 1 "Required information" list, add one line naming `/.spec/shared/business/team/overview.md`. Text-only edits; no other sections touched.
- **D3**: One new test file `.claude/hooks/tests/blueprint-team-record.test.ts` is the agreement check. It (a) reads the required path out of `extract-unit-specs.md` text (the `team/overview.md` literal beside `MISSING_BUSINESS_DATA: team`), never a hand-copied list; (b) scans `.claude/workspaces/*/blueprints/*.md` frontmatter for `skill: write-content` to find the blueprints that run it (ecommerce, local-business, national-brand today); (c) extracts each blueprint's `/.spec/shared/business/` fenced tree and requires `overview.md` as a `team/` subtree child; (d) asserts the ecommerce blueprint's Phase 1 required-information block names the path; (e) planted-break case: scratch blueprint copy missing the `team` tree line is reported.
- **D4**: Run is serial-solo: one unit, A implements directly (implement-issue rule).

## Read-first paths

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (team read + halt, ~line 189)
- `.claude/skills/write-content/SKILL.md` Step 0.5 (mandatory `team` category, ~line 315)
- `.claude/skills/_shared/business-data-discovery.md` (Team category → `team/overview.md`, line ~34)
- `.claude/workspaces/website/blueprints/ecommerce-website.md` (Phase 0 tree ~line 555, Phase 1 required information ~line 587)
- `.claude/workspaces/website/blueprints/local-business-website.md` + `national-brand-website.md` (reference `team/` tree blocks)
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` (scan pattern: `blueprintSources` recursion, planted-break scratch test)
- `.claude/hooks/infrastructure/phase-actor.ts` (`ParsedPhase.skill`)

## Interfaces needed

None. Existing `bun:test`, `fs`, `path`; helper pattern from `blueprint-checkpoint-cadence.test.ts`.

## Checklist

### Wave 1 (single unit, serial-solo)

1. `.claude/hooks/tests/blueprint-team-record.test.ts` — new test: production violation scan + planted-break case + ecommerce Phase 1 required-information assertion. (Committed red first at plan.synthesis.)
2. `.claude/workspaces/website/blueprints/ecommerce-website.md` — Phase 0 tree `team/` subtree + Phase 1 required-information line (D1, D2).

Owned paths: both files above; no shared test resource; no other unit — serial-solo.

Docs: no agent or human doc affected (the blueprint file itself is the deliverable; the test file is self-describing).

## Acceptance criteria → tests

| Criterion (brief) | Proof command | Observation | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Ecommerce Phase 0 tree + Phase 1 required info name `team/overview.md` at the path write-content reads | `bun test ./.claude/hooks/tests/blueprint-team-record.test.ts` | The path is extracted from `extract-unit-specs.md`; the test fails while the ecommerce tree lacks `team/overview.md` or the Phase 1 list lacks the path, passes after the edit. Catches: blueprint text drift or a future `team/` subtree that omits `overview.md`. | seconds | Any edit to a website blueprint or the write-content team read |
| 2. Check reads the path from write-content's instructions, fails when a write-content blueprint's Phase 0 tree lacks it; green on all three; red when the ecommerce tree line is removed | `bun test ./.claude/hooks/tests/blueprint-team-record.test.ts` (planted-break case + production case) | Planted-break case reports a violation on a scratch blueprint missing the team tree line; production case goes red on the live ecommerce file until the edit lands. Product failure caught: a website blueprint that runs `write-content` but never asks for the team record → every run hits `MISSING_BUSINESS_DATA: team` at prep. | seconds | Same as above; deliberate break = removing the `overview.md` line under `team/` in the scratch copy |

Red evidence at synthesis: `check team-record-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/late-business-records/ecommerce-team-intake/implementation/check-team-record-red-1792576065389-3981581.log` — `bun test` exit 1. The production scan reports exactly `[{file: '.claude/workspaces/website/blueprints/ecommerce-website.md', reason: 'team/overview.md not listed in the Phase 0 business tree'}]` (local-business and national-brand pass); the ecommerce Phase 1 required-information assertion fails (block printed, no `team/overview.md`); the planted-break case passes (3 tests: 1 pass, 2 fail).

## Verification

- `bun test ./.claude/hooks/tests/blueprint-team-record.test.ts` — all cases green after the blueprint edit.
- `bun run framework:verify:cheap` — includes `hooks:selftest`, which runs the new file; guards against suite-level breakage.

## Risks

- **R1**: The tree fence is markdown inside a markdown file; a second fenced block starting `/.spec/shared/business/` could shadow the tree. Mitigation: extract the first fenced block whose first line is `/.spec/shared/business/` — it is the Phase 0 tree in all three blueprints.
- **R2**: Path extraction from `extract-unit-specs.md` is regex text-matching; if the file renames its literal, the test's source read fails loudly rather than silently passing (fail closed).
- **R3**: Adding `team/` to the Phase 0 tree could shift the tree's `└──` ordering. Mitigation: insert `team/` as a mid-tree `├──` block like in the other two blueprints; no tree-restructure.

## Notes for review

- Brief vs design note: the brief says local/national ask for team in Phase 1; the design correction (R5/D4) and live files show they do not. Design wins: ecommerce adds tree + Phase 1 line, exit criteria unchanged.
- `business-record-lane` (collection skill, korvat, lane-shape) is out of scope per design exclusions.
