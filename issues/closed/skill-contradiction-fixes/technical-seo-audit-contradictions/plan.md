# Plan: technical-seo-audit-contradictions (synthesis, slot A)

Direct synthesis. `debate: no`, so no positions or rebuttals exist. Planned from brief.md, design.md, and the live checkout. No brief/design conflict found.

## Read-first

- `docs/reference-index.md` (grounding index)
- `.claude/skills/AREA.md` (skill layout)
- `brief.md`, `design.md` (this leaf)
- `issues/chart/skill-model-rewrite/CHART.md` (C1-C11 / S1-S2 row list)
- `issues/chart/skill-model-rewrite/forks/contradictions.md` (evidence-first rule, judge + second-agent protocol, tie-break)
- `issues/chart/skill-model-rewrite/forks/scope.md` (byte-stable surfaces, stale-fact rule)
- `.claude/skills/test-audit-technical-seo/SKILL.md` then every file under the skill (find list below)
- `learnings/LESSONS.md` — relevant: `2026-09-13-input-removal-stale-kit-docs` (a fact fixed in one file can stay stale in kit docs; every fix must cover all occurrences), `2026-09-13-bun-test-path-needs-dot-slash` (test command form if any test is added; none is planned)

## Decisions

- D1 Scan surface. Scan every `.md` file under `.claude/skills/test-audit-technical-seo/` (41 files: SKILL.md, kit/, docs/, libraries/, subroutines/). The two `scripts/*.ts` files and `schemas/existing-url-inventory.schema.json` are read as evidence sources only and are never edited — the leaf owns markdown and kit text. The `.gitkeep` needs no scan.
- D2 Hard exclusions. `subroutines/validation/ecommerce-seo-validation.md:190` (the S1 `rel="next"`/`rel="prev"` row) is owned by `stale-and-math-facts`: it is recorded in the report as an out-of-scope seed, never fixed here. The SKILL.md `description:` value is byte-stable (scope 4a) — a candidate touching it is recorded, not changed. No file outside the skill is edited; a row whose other side lives outside the skill changes nothing and is listed as a seed candidate (brief criterion 3).
- D3 Scan partition. Three scanning workers on disjoint file sets, each writing `.temp/technical-seo-audit-contradictions/scan-set<N>.md`: set 1 = `SKILL.md`, `kit/**`, `docs/**`; set 2 = `libraries/**`, `subroutines/validation/**`, `subroutines/finalize/**`; set 3 = `subroutines/phases/**`, `subroutines/planning/**`, `subroutines/prep/**`. Each candidate row quotes both sides verbatim with file and line, a proposed class (true / look-alike / unsure), and a row id `S<N>-NN`. A merges the three files into `.temp/technical-seo-audit-contradictions/rows.md` renumbered R01..Rn in file order. ~14 true rows is a hint, not a target (brief).
- D4 Evidence verdicts. One verifier worker (separate subagent, did not propose the rows) re-reads the live files and classes every row: true / look-alike / unsure. For each true row it names the deciding evidence in rank order: code or test > confirmed same-field consumer > dated primary source > computation. Stale-fact rows: the verdict names the dated primary source and the quote the second agent confirmed (D6). Wrong-by-math rows: the verdict records the formula source, exact inputs, and computed value. Output `.temp/technical-seo-audit-contradictions/verdicts.md`.
- D5 Blind judge. One judge worker (separate subagent) picks a side for every row before seeing verdicts.md, recording pick + reasoning per row in `.temp/technical-seo-audit-contradictions/judge.md`. Its score on evidenced rows (agreements / total) is computed by A and recorded in the report; a low score is a recorded gap, not a rerun trigger. For no-evidence true rows the judge picks the smallest change that fits the operator's goals and records the contract-over-example consideration.
- D6 Second-agent acceptance. One accepting worker (separate subagent) reviews each judge pick on no-evidence true rows and writes `.temp/technical-seo-audit-contradictions/decisions.md`. Rejection must name one typed reason: `breaks-reader` (row becomes evidenced for the other side → send back to evidence), `not-same-case` (reclass unsure, change nothing), or `real-tie` (apply count rule: side with more occurrences in the text injected for that route wins; equal counts → judge pick stands; commit prefix `k4-tie:`). For stale-fact rows this worker re-reads the dated primary source and confirms the quote; no confirmed quote → not fixed, recorded. `k4-policy:` prefix for judge-decided fixes.
- D7 Fix commits. One commit per true row naming the row id, covering every occurrence of the losing side inside the skill (the 2026-09-13 kit-docs lesson: fix in one file, grep the rest). Workers are grouped by disjoint file clusters, ≤3 per wave, clustered by the rows' owned files once decisions.md exists. A row whose losing side is already absent when its commit is staged is re-classed in the report, never force-committed. Prose-only fixes get no new test (design: no vanity tests). No test or fixture exists inside this skill, so the K4 two-direction proof is not expected to fire; if a fix must touch one, the old/new red proof and no-shrink count are recorded in the report first.
- D8 Checks. At base (before any fix commit) and at head: `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest`, plus `bun run test:redirect-continuity:tsc` (the only package script that typechecks a file inside this skill). A check red at base is recorded with the base result and not fixed; this leaf makes no check worse than base.
- D9 Report. `implementation/report.md` holds the full scan record: every row with both sides quoted at file:line, class, deciding evidence or judge decision, accepting second agent, the judge's blind score on evidenced rows, seed candidates (D2), K11 unused-looking-text list, and base-vs-head check results.

## Interfaces

- Row record (scan, verdicts, judge, decisions, report): `R<NN> | class | side-A: <file>:<line> "<quote>" | side-B: <file>:<line> "<quote>" | evidence | decider | commit`.
- Shared artifacts in every worker worktree: `.temp/technical-seo-audit-contradictions/{scan-set1..3,rows,verdicts,judge,decisions}.md`. Workers return their file paths; A merges scan files into `rows.md`.
- Commit subjects: `fix(test-audit-technical-seo): R<NN> <one-line fact>`; `k4-policy:` / `k4-tie:` prefixes replace `fix` when the decider is the judge path (D6).
- The judge and second agent are spawned as subagents by their unit workers; neither proposed the row set.

## Acceptance criteria (from brief, grouped)

- AC1 Report holds the scan record per D9: every candidate has both sides at file:line, a class, and per true row the deciding evidence, or the judge decision with the accepting second agent and the judge's blind score on evidenced rows.
- AC2 Every true row is fixed in its own commit naming the row, and afterwards the skill states only the chosen side at every occurrence — verified by a losing-side grep returning zero hits inside the skill.
- AC3 Look-alike and unsure rows change no file; rows with a side outside the skill change no file and appear in the report as seed candidates; `ecommerce-seo-validation.md:190` untouched; `description:` byte-untouched.

## Checklist (ordered waves; each unit lists owned paths, shared resources, prerequisites)

Wave 1 — scan (3 workers, disjoint owned paths, no shared resource, no prerequisites):
1. Scan set 1 → owns `.temp/.../scan-set1.md`; reads `SKILL.md`, `kit/**`, `docs/**`.
2. Scan set 2 → owns `.temp/.../scan-set2.md`; reads `libraries/**`, `subroutines/validation/**`, `subroutines/finalize/**`.
3. Scan set 3 → owns `.temp/.../scan-set3.md`; reads `subroutines/phases/**`, `subroutines/planning/**`, `subroutines/prep/**`.
4. A merges → `rows.md` (no worker).

Wave 2 — decide (2 workers; both read `rows.md` + live files; disjoint owned outputs; require wave 1):
5. Verifier → owns `verdicts.md` (D4).
6. Blind judge → owns `judge.md` (D5). Must run without seeing verdicts.md.

Wave 3 — accept (1 worker; requires wave 2):
7. Second agent → owns `decisions.md` (D6). Typed rejections may reclass rows; `breaks-reader` rejections get evidence attached directly.

Wave 4+ — fix commits (up to 3 workers per wave, partitioned by the disjoint file clusters decisions.md produces; require wave 3):
8. Fix units, one commit per true row per D7. Empty-diff rows re-classed, not committed.

Final — seat (A), no worker:
9. Losing-side greps per row (AC2), out-of-scope file diff check (AC3).
10. Run D8 checks at head; compare with recorded base results.
11. Write `implementation/report.md` per D9.

## Docs affected

- Agent docs: every `.md` file a true row lands in, one line each — pre-scan candidates include `libraries/on-page-elements-guide.md` and `subroutines/planning/national-meta-tag-generation.md` (brief example); final list is named in `implementation/report.md` after the scan.
- Human docs: none affected (the report is an issue artifact, not documentation).

## Verification

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| AC1 | Read `rows.md` count vs `find .claude/skills/test-audit-technical-seo -name '*.md' \| wc -l` file coverage in report | un-scanned file, un-classed row | seconds | scan output changes |
| AC2 | Per-row `grep -rn <losing-side literal> .claude/skills/test-audit-technical-seo/` → zero hits; `git log --oneline $AKROGON_BASE..HEAD` shows one commit per true row | residual contradiction, batched commits | seconds | any md edit |
| AC3 | `git diff $AKROGON_BASE..HEAD --stat` shows only true-row files inside the skill; `git diff` on `ecommerce-seo-validation.md` and SKILL.md `description:` empty | accidental edit, scope leak | seconds | new commit |
| Checks | `bun run hooks:parity && bun run contracts:verify && bun run hooks:selftest && bun run test:redirect-continuity:tsc` at base and head | regression vs base | minutes | any commit before head run |

`merge_checks` (`bun run framework:verify`) runs at merge only; the brief names no whole-suite run.

## Open limitation

- L1 No-evidence rows are decided by the judge + second-agent + count-rule protocol, not by external truth. They land as revertable `k4-policy:`/`k4-tie:` commits and are named in the acceptance record per design. The judge's blind score on evidenced rows is recorded; a low score is a noted gap, not a block.
- L2 Stale-fact sources may be unreachable from this seat (no guaranteed network). A stale-fact row whose dated primary source cannot be fetched is recorded unfixed with the attempted fetch, not decided from model memory (scope 5a: model memory is not a source).

## Dependencies and credentials

- Dependencies: none on other leaves (no `blocked-by`); intra-leaf ordering is the wave list above.
- Credentials: none. `readiness.yaml` produces/grants/inputs are empty; `akrogon status` shows no `Missing:` lines; design confirms no secrets are read.
