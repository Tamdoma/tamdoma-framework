# Plan: press-release-library

## Decisions

- **D1 — Library is a single INDEX.md.** Create `.claude/skills/write-content/libraries/press-release/INDEX.md` holding the whole playbook. Matches the single-file library-directory convention (`_shared/libraries/formspark/INDEX.md`) and satisfies the done-criterion's `libraries/press-release/` directory.
- **D2 — Source of truth is the intake playbook.** Port the "Press Release Playbook — Local Business" document verbatim from `issues/chart/website-run-defects/INTAKE.md` (the `## Source: issues/open/press-release-playbook.md` block, ~lines 602–755), minus the sections delegated in D3.
- **D3 — Reference, don't duplicate, the two shared libraries.** In the ported playbook: (a) Step 5's AI-tell pattern lists (content/language/style/communication patterns) are replaced by a reference to `../../_shared/libraries/humanizer-contract/INDEX.md` rule IDs, keeping only the press-release-specific material: the rewrite loop, the don't-over-edit guidance, the wire-format exceptions (AP dateline dashes, `———` divider, `###` close, title-case headline, placeholders/boilerplate/media-contact), and the final dash scan. (b) Step 2's angle methodology references `../../_shared/libraries/digital-pr-angles/` (angle scoring matrix, kill rules, JT triggers, proof-ledger source hierarchy), keeping the seven newsworthiness factors and the tension requirement as press-release-specific framing. Steps 1, 3, 4, 6, 7 and Rule Zero stay intact — they are press-release-specific.
- **D4 — Declare via `libraries.optional`, not `required` or `context_loading`.** Add `optional: [libraries/press-release/INDEX.md]` under `libraries:` in `write-content/SKILL.md` frontmatter. Rationale: `scan-context-loading.ts` fails a `required` entry not referenced by any `context_loading` target (`library-inventory-orphan`), and no `units/press-release` subroutine exists to target — creating one is foreclosed scope. `targets.full` is unreachable for this skill (the `default` route always resolves to its 8 subroutines, so `selected` is never empty in both `library-injection.ts` and `inject-context.ts`), making `full` dead config. `optional` is the schema-declared key for "libraries loaded when specific units invoke them" and is ignored by every check.
- **D5 — Name it in the body for press-release units.** In `SKILL.md` Step 2's required-libraries bullet list, add one line: press-release units also load `libraries/press-release/INDEX.md`. This is the only runtime wiring available; the library is read on demand when a press-release unit arrives (local-planning or targeted route), consistent with the chart finding that it is raw writing material, not a dispatchable unit.
- **D6 — No other surface changes.** No subroutine, no route, no unit_type, no manifest/output-structure changes, no edits to the two shared libraries or to INTAKE.md.

## Read-first paths

- `issues/chart/website-run-defects/INTAKE.md` lines ~602–755 — the playbook source to port.
- `.claude/skills/write-content/SKILL.md` — frontmatter `libraries:`/`context_loading:` blocks (lines ~130–160) and Step 2 (line ~"Load Kit Context").
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — rule IDs to cite.
- `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md` + `INDEX.md` — what the angle library covers; cite, don't copy.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — single-file library-directory convention.
- `.claude/hooks/tests/scan-context-loading.ts` — the contract that constrains D4.
- `.claude/schemas/skill.schema.yaml` `libraries:` block — `optional` key shape.

## Interfaces

- `libraries.optional`: array of path strings relative to the skill folder (schema `skill.schema.yaml` libraries block).
- `scan-context-loading.ts` (`bun run hooks:verify-libraries`): validates `libraries.required` paths exist and every required entry is referenced by a `context_loading` target; does not read `optional`.
- `contracts-verify.ts` (`bun run contracts:verify`): requires `context_loading.mode: conditional` when `libraries.required` is non-empty — already satisfied, unchanged.

## Ordered checklist

| # | File | Change | Criterion |
|---|---|---|---|
| 1 | `.claude/skills/write-content/libraries/press-release/INDEX.md` (new) | Port the playbook per D2/D3: title, failure modes, Rule Zero, Steps 1–7 with Step 2 → digital-pr-angles reference and Step 5 → humanizer-contract reference, keeping press-release-only material | Directory `libraries/press-release/` exists; playbook references `humanizer-contract` and `digital-pr-angles` by path and does not restate their rule lists |
| 2 | `.claude/skills/write-content/SKILL.md` | Add `optional: [libraries/press-release/INDEX.md]` under `libraries:`; add the press-release bullet under Step 2's library list per D5 | SKILL.md names `libraries/press-release/INDEX.md` for press-release units in both frontmatter and body |

## Verification

1. `bun run hooks:verify-libraries` — context-loading scan passes (no orphan/phantom/missing-path failures for write-content).
2. `bun run contracts:verify` — skill contract checks pass (done-criterion 3).
3. `bun run hooks:parity` — configured check stays green.
4. `test -f .claude/skills/write-content/libraries/press-release/INDEX.md` and `grep -n "press-release" .claude/skills/write-content/SKILL.md` — done-criteria 1–2 evidence.
5. `grep -n "humanizer-contract\|digital-pr-angles" .claude/skills/write-content/libraries/press-release/INDEX.md` — reference-not-duplicate evidence.

## Acceptance criteria

1. `write-content/libraries/press-release/` holds the playbook, referencing humanizer-contract and digital-pr-angles rather than duplicating them.
2. `write-content/SKILL.md` names the library for press-release units.
3. Skill contract checks pass (`hooks:verify-libraries`, `contracts:verify`).

## Open limitation

The library is on-demand only: no `context_loading` target can reach it (no press-release subroutine exists and `targets.full` never fires for this skill), so nothing auto-injects it. A press-release unit relies on the SKILL.md Step 2 instruction to read it. This is inherent to the foreclosed scope (no new skill, no new subroutine) and is recorded for review rather than worked around.
