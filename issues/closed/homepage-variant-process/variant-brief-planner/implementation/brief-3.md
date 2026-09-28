# Brief 3: rewrite prep/variant-planner

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-brief-planner`. Run all commands from there.

## 1. Goal

Rewrite `prep/variant-planner.md` as the brief-writing planner: 3 variants, per-job industry frame, hard requirements, asset copy, self-check (plan D7; brief C2-C8, C14, C16).

## 2. Numbered acceptance criteria

1. Frontmatter declares `client_direction` string required, `reskin` boolean optional, one_of `at_most_one` for the reference keys; any `landing` input/block byte-identical.
2. Missing `client_direction` (absent or empty) ends `HALT: MISSING_INPUT: [client_direction]`; `"explore freely"` is stated valid.
3. Conflicting hard requirements end `HALT: MISSING_INPUT: [client_direction]` with the reason naming both requirements; no plan written.
4. Step 4 always web-researches the client's industry per job into `industry_frame` (`summary`, `sources[]`); a separate optional step researches a named gap into `research[]` (`finding`, `source`); Step 4 never described as gap-only.
5. Assignments schema exact: `meta.total_variants: 3`, `meta.business_type`, `client_direction`, `hard_requirements[]` (`id`, `text`), `industry_frame`, `research[]`, `variants[]` (`id`, `slug`, `brief_path`, `path`, `section_ids[]` page order, `requirement_ids[]`).
6. 3 briefs at `.spec/workspaces/[workspace]/context/design/[project]/unit-specs/variant-NN-brief.md`, each covering structure, type, colour, imagery, motion (what moves, why, driver, distinctness), fonts, avoids, hard requirements, industry frame; no fixed headings.
7. Manifest envelope exact (`blueprint` repo-relative, `output_dir` repo-absolute leading `/`, 3 units with all 10 keys, `reference_path` null unless `reskin: true`); `_batch-assignments.yaml` has `units_per_batch: 1`, 3 one-unit batches.
8. Planner copies logo + client fonts to `[output_path]/assets/`, `asset_paths` lists copies, font paths under tokens `assets_root`; client `.otf` ends `HALT: MISSING_INPUT` naming a `.woff2`/`.ttf` build, owner client.
9. Self-check step holds the 2 mandated examples (same structure in new words must change; shared structure required by a hard requirement allowed).
10. `reskin: true` without a reference ends `HALT: MISSING_INPUT: [reference_site_path|reference_url]`; reference without `reskin` is inspiration only, `reference_path` null.
11. D1 grep over the planner returns nothing (no DNA/trio/trends/baseline terms).

## 3. Read-first list

- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (current text to rewrite)
- `.claude/skills/design-create-mockup/subroutines/prep/page-planner.md` as the shape pattern for a planner doc
- `.claude/workflow/orchestrator/halt.md:85-140` (MISSING_INPUT flow)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

- One file rewritten in place: keep Steps 1-3 skeleton (handoff validation incl. `design_system_path`, `pages`, `content_path`, `output_path` checks; token load; business type), Google Fonts token read, Token Efficiency table rewritten without DNA, Step 4 per criterion 4, DNA steps + variant-01 baseline deleted, new steps for briefs/assets/manifest/batch/self-check, validation rewritten.
- Brief path, manifest envelope, assignments schema, batch shape, asset rules, fonts rule: exactly the plan interface literals (briefs 1-2 already fixed `at_most_one` + inputs; keep literals identical).
- Brief fonts: client families from `primitive.typography.client_fonts.fonts` fixed, plus licensed local files in `asset_paths` and hosted kits with `access.status: granted`.

## 5. Do-not, reasons and exceptions

- Do not change any fixed literal (schemas, envelope, HALT strings, command): siblings consume identical copies. Exception: a revised brief from B.
- Do not invent HALT codes: `MISSING_INPUT` only. Exception: none.
- Do not touch any `landing` input/block: sibling-owned. Exception: none.
- Do not widen scope on mismatch: return a mismatch with evidence to B. Exception: a revised brief from B.
- Reasons restated: sibling parity, single guidance step, sibling scope; exceptions restated: B's revised brief, else none.

## 6. Ordered steps

1. Rewrite frontmatter + Steps 1-3 + token table. (File: planner; criteria 1-3.)
2. Rewrite Step 4 + gap step; delete DNA/baseline steps. (Criteria 4, 11.)
3. Write brief/assignments/manifest/batch/asset/reference steps + self-check + validation. (Criteria 5-10.)
4. Grep each criterion literal (HALT strings, schema keys, example phrases) + D1 grep; run section 7 command; paste all. (Criteria 1-11.)

Advisory size: about 1 large file, under 8 turns; work clearly beyond it returns a mismatch with evidence.

## 7. Commands

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-11 hold with pasted grep + section-7 evidence. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
