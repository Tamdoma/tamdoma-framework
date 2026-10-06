# Brief 12 — fix unit F5: R1 + R24 completion

Read this whole brief before editing. Follow sections 5 and 6. Reread section 8 and fill its report before returning.

## 1. Goal

Finish the two incomplete true rows (plan D6; leaf `write-content-contradictions`). R1 was dropped from every prior unit's assignment; R24's accepted side (`business.*` wins) was applied to the producer but its consumer occurrences were missed. One commit per row.

## 2. Numbered acceptance criteria

1. **R1 — `units_per_agent_per_round` is 8 everywhere.** Chosen side B per decisions.md (evidence: `_shared/scripts/repairs-envelope.ts:42-50` defaults 8). Current losing occurrences in `subroutines/prep/extract-unit-specs.md`: `:723` `units_per_agent_per_round: 5`, `:731` `units_per_agent_per_round = config.units_per_agent_per_round  # 5`, and the Step 8.1 example block around :727-734 (`parallel_max: 5` is a different key — `parallel_max: 5` stays; only the `units_per_agent_per_round` value and its comment change to 8). Re-grep the file for `5` in batching context to catch any other occurrence. Commit: `R1: units_per_agent_per_round is 8`.
2. **R24 completion — consumers require `inputs.business.*`.** Producer (`extract-unit-specs.md`) now emits `inputs.business.name`/`usps` in all scopes. Rename every `inputs.brand.*` consumer occurrence to `inputs.business.*` in `subroutines/units/**` (at minimum: buying-guide, case-study-page, category-page, commerce-functional, comparison-page, core-pricing, industry-page, product-page, resource-page, service-page, solution-page — grep `inputs\.brand\.` under `subroutines/` for the full set). Do NOT rename: `brand_voice` (different field — the voice object), and prose uses of the word "brand" that are not input paths (e.g. "Brand re-anchored", "brand name" in prose). Commit: `k4-policy: R24: unit consumers require inputs.business.*`.
3. After both commits: `grep -rn "units_per_agent_per_round.*5\|inputs\.brand\." .claude/skills/write-content/` returns nothing (or sanctioned leftovers noted).
4. Append both rows to `<LEAF>/implementation/row-lines.md`.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `<LEAF>/implementation/decisions.md` (R1, R24 blocks), `scan.md` (R1, R24 rows), `pins.md`
- `<LEAF>/design.md`, `<LEAF>/plan.md`
- Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/write-content-contradictions-u5` (fresh at current leaf HEAD) — `bun install` first.

## 4. Change list and needed interfaces

Edits: `subroutines/prep/extract-unit-specs.md` (R1), `subroutines/units/**` (R24). Report appends: `<LEAF>/implementation/row-lines.md`. `<LEAF>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/write-content-contradictions`.

## 5. Do-not, reasons and exceptions

- Do not touch files outside the skill, `description:` frontmatter, the IA Page Type mapping table (`extract-unit-specs.md:602-620`), or the local-business trigger (`:198`). Exception: none.
- Do not change `parallel_max: 5` — that is a different key with its own evidence (slot-pool capacity). Exception: none.
- Do not rename `brand_voice` input keys or prose "brand" mentions. Exception: none.
- Restated: only the losing value/path names, one commit per row, mismatches come back to A.

## 6. Ordered steps

1. `bun install`. Read decisions R1/R24 and scan R1/R24; grep current losing occurrences.
2. Fix R1, verify grep, commit.
3. Fix R24 consumer renames, verify grep, commit.
4. Append row-lines.md. `git log --oneline` shows 2 commits; `git status` clean.

## 7. Commands

`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`; changed-tests command: `bun run hooks:parity && bun run contracts:verify` after your last commit.

## 8. Done-when, evidence and report

2 commits, greps clean, row-lines appended, checks green. Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
