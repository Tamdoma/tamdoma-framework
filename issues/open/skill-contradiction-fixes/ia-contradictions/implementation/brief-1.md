# Sub-brief 1: scan arch-create-ia for contradictions, stale facts, wrong facts

## 1. Goal

Produce the complete scan record of candidate rows inside `.claude/skills/arch-create-ia/` (plan U1, decisions D2, D3, D6, D7, D11). You are the proposer role: find candidates, quote both sides verbatim, propose a class and side with evidence. You fix nothing.

## 2. Acceptance criteria

1. `implementation/scan-record.md` (path below) holds every candidate row: for each, both sides quoted verbatim with file:line for every occurrence, a class (`true`, `look-alike`, `unsure`), and a proposed side with evidence or a note that the row is a no-evidence row for the judge.
2. Known rows C1-C8 and S-rows are all present and individually classified. C3, C4, C6, C7 are re-classed against live files (not the chart notes). Each row whose side lives outside `.claude/skills/arch-create-ia/` is flagged `seed`.
3. `implementation/candidates-blind.md` lists every candidate with both sides quoted verbatim and file:line, in neutral order, with no class, no recommendation, no evidence verdict — this file goes to a blind judge.
4. The scan covers all 35 markdown/kit files in the skill (list them in the record header). No file outside `.claude/skills/arch-create-ia/` is modified; no file is modified at all.
5. A miss-rate line at the top states which known rows the sweep re-found independently of the list.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/brief.md` and `design.md` — done-criteria and exclusions.
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/skill-model-rewrite/CHART.md` sections "Contradictions found (fix all)" and "Stale facts found (fix per forks/scope.md 5a)" — the C1-C8, S1, S2 row definitions.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/plan.md` — decisions D1-D12.
- `ponytail.md` in this skill folder.

Known rows (from CHART.md; verify live):

- C1: policy pages FUNCTIONAL in one file, SECONDARY in others.
- C2: pillar length 2,000-5,000 (`subroutines/mapping/content-hub.md:26`) vs 2,000-4,000 (`libraries/content-hub-guide.md:36`).
- C3: About page CUSTOM vs SECONDARY. Chart note claims templates use SECONDARY — but `architecture-template-physical-location-business.md:41`, `architecture-template-service-area-business.md:43`, `site-tree-diagram.md:64` show `CUSTOM`. Re-class against live files.
- C4: Home CUSTOM in PLB-4 vs HOME in checklist (`process-local.md`). TYPE and pageType may be separate columns — re-class.
- C5: `subroutines/detection/business-type.md:9` "Invoke during Step 1" vs SKILL.md flow where detection is Step 2.
- C6: e-commerce depth tables differ (`ecommerce-ia-guide.md:28-32` vs `kit/process-ecommerce.md:16` vs `contracts.md:74` vs `product-catalog.md`). Taxonomy vs URL depth may be two concepts — re-class.
- C7: e-commerce max depth "3, exception 4-5" vs "3, max 5" vs `max_depth: 5`. Standard vs maximum may be two concepts — re-class.
- C8: B2C nav last item differs between two files (find them).
- S1 (in-scope lines only): `libraries/ecommerce-ia-guide.md:227,237-238` `rel="next"`/`rel="prev"` claimed a Google signal. Sides outside this skill are seed.
- S2: `libraries/product-page-guide.md:21` "duplicate content penalty".

## 4. Change list and interfaces

Owns: two new files written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/implementation/` — `scan-record.md` and `candidates-blind.md`. No worktree commits. No preceding worker output.

## 5. Do-not

- Do not edit any file under `.claude/` — you are the scanner; a scanner edit contaminates the blind record.
- Do not touch `kit/contracts.md` "pageType Values" or the pageType column of the five templates (owned by another leaf); flag rows needing them as blocked.
- Do not classify rows by "newer wording wins" — that rule is off (D4).
- Do not fetch anything external — stale-quote confirmation is another worker's job.
- Return a mismatch instead of expanding scope; the exception is a revised brief from A.

Reasons restated: edits contaminate the record; exclusions are other leaves' scope; the newer-wins tiebreak was switched off by the operator; evidence fetching belongs to the second agent.

## 6. Ordered steps

1. Read the five chart rows sections and plan.md.
2. Read all 35 files in `.claude/skills/arch-create-ia/` (SKILL.md, kit/, libraries/, subroutines/).
3. Re-class C3, C4, C6, C7 with verbatim quotes from live files (AC 2).
4. Classify C1, C2, C5, C8, S1-lines, S2 (AC 2).
5. Sweep for candidates not in the known list — any two statements of the same rule with different values anywhere in the skill (AC 1, 5).
6. Write `scan-record.md` then derive `candidates-blind.md` from it (AC 3).
7. Run `bun run skills:scan` in the worktree to confirm the skill still parses (read-only command; it must pass unchanged).

Advisory size: ~35 files to read, 2 files to write; under 60 turns.

## 7. Commands

`cd <worktree> && AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify` — must pass at base; if a failure names your files, report it.

## 8. Done-when, evidence, report

Done when both files exist with the content above, both-sides quotes verified verbatim against the files, and the parity/contracts check output is pasted. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
