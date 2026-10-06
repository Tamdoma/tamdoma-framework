# Plan: wireframe-contradictions

Debate off (`debate: "no"`); synthesized directly from brief and design. Scope: scan `.claude/skills/arch-create-wireframe/` (7 markdown files, ~1,750 doc lines, plus 2 verifier scripts and 7 fixture trees as evidence sources), classify every candidate row, and fix every true row in its own commit.

## Decisions

- D1: Three separate subagents fill the design roles: the scanner proposes rows, a judge picks sides blind on no-evidence rows (and picks blind on evidenced rows for calibration), a second agent confirms stale-fact source quotes, signs off byte-stable or test-touching fixes, and accepts or rejects judge picks with a typed reason. None of these roles is A.
- D2: The scanner emits two leaf-folder artifacts: `scan-record.md` (every candidate with both sides quoted at file:line, class, evidence or judge disposition, seed candidates, K11 candidates) and `judge-packet.md` (candidate rows with both sides quoted but no class, evidence or verdict). The judge reads only `judge-packet.md`, keeping its blind pick honest.
- D3: Every true row is one commit naming the row, covering every occurrence of the losing side inside the skill. Judge-decided rows use prefix `k4-policy:`, real ties (count rule, or judge pick on equal counts) use `k4-tie:`. Evidenced rows use a plain row-named commit. `description:` in SKILL.md frontmatter stays byte-stable per scope 4a.
- D4: A test or fixture changes only inside a fix commit and only under the K4 two-direction proof (old test on new text fails; new test on old text fails; case and assertion counts do not shrink), with both runs and commands recorded in the report. Prose-only fixes add no tests.
- D5: Rows with a side outside `.claude/skills/arch-create-wireframe/` change no file; they go in the report as seed candidates with file:line on both sides.
- D6: Known anchor candidates to seed the scan (verify, not assume): step-number ownership split between SKILL.md (`Step 0`, `0.5`, `1`, `2`, `3`, `Final Step`) and `kit/process-wireframing.md` (`Steps 2-9` including `2.5`); `unit_execution.subroutine_path: arch-template-build-batch` vs the `prep/compute-template-batches` partition and `batch` partition claim in SKILL.md; tier-marker spelling `[IA-gap]` in contracts.md vs `ia_gap` in the sidecar enum vs the verifier scripts; SERVICE-AREA expandable-stem rules in contracts.md vs compute-template-batches; `media_path` "informational only" claim vs any consumer text.

## Read-first

- `.claude/skills/arch-create-wireframe/SKILL.md` (manifest, routes, subprocess catalog, steps 0-Final)
- `.claude/skills/arch-create-wireframe/kit/contracts.md` (format, tiers, sidecar, waivers, type-to-file mapping)
- `.claude/skills/arch-create-wireframe/kit/process-wireframing.md` (steps 2-9)
- `.claude/skills/arch-create-wireframe/kit/quickref.md` and `kit/wireframe-template.md`
- `.claude/skills/arch-create-wireframe/libraries/*.md` (3 pattern files)
- `.claude/skills/arch-create-wireframe/subroutines/**` (8 subroutine files)
- `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts` and `verify-section-traceability-fixtures.ts` (behavioral evidence)
- `.claude/skills/arch-create-wireframe/test/section-traceability/` (fixture evidence)
- `docs/reference-index.md`, `learnings/LESSONS.md` (cited lessons below)

## Interfaces

- `bun run test:section-traceability` = `bun .claude/skills/arch-create-wireframe/scripts/verify-section-traceability-fixtures.ts`; a row claiming a halt name or tier enum must match the script and fixture `expected.json` files.
- Worker protocol: leaf artifacts (`scan-record.md`, `judge-packet.md`, `judge-result.md`, `second-agent-result.md`) are written in the registered checkout's `issues/open/skill-contradiction-fixes/wireframe-contradictions/` folder, never in the worktree `issues/` tree (lesson 2026-09-13).
- Worktree needs `bun install` before any check run (lesson 2026-10-05): `node_modules` is currently absent.

## Waves

### Wave 1 — Scan and classify (1 unit)

- U1 scan: read every markdown file under `.claude/skills/arch-create-wireframe/`; collect candidate rows (contradiction, stale fact, wrong fact); for each, quote both sides with file:line; classify true / look-alike / unsure; attach deciding evidence for evidenced rows (repo code or test, confirmed same-field consumer, dated source, computation); mark rows with an out-of-skill side as seed candidates; mark unused-looking text for K11. Owns: `.claude/skills/arch-create-wireframe/**` (read-only), leaf artifacts `scan-record.md` + `judge-packet.md`. No prerequisites.

### Wave 2 — Adjudication (sequential, 2 units)

- U2 judge: reads only `judge-packet.md`; returns a pick per row plus a blind pick on each evidenced row (for scoring). Output `judge-result.md`. Needs U1.
- U3 second agent: reads `scan-record.md` + `judge-result.md`; confirms each stale-fact fix by re-reading its dated primary source and quoting it; accepts or rejects each judge pick with a typed reason (breaks a named reader / not the same case / real tie); on real ties applies the count rule (`k4-tie:`). Output `second-agent-result.md`. Needs U2.

### Wave 3 — Fix commits (dynamic, up to 3 units per wave)

- U4.x fix groups: partition true rows by file overlap; rows sharing any file go in the same unit. Each unit makes one commit per row in listed order, covering every occurrence of the losing side inside the skill, with the D3 prefix. No shared test resource. A unit may not span files owned by another unit; up to 3 disjoint units run per wave, additional groups go in a following wave. Needs U3.

### Wave 4 — Report and verification (A)

- A runs the full verification block, folds the three artifacts into `implementation/report.md` as the scan record, names each fix commit per row, lists seed candidates and K11 rows, and records base vs head check results.

## File checklist

- `.claude/skills/arch-create-wireframe/**/*.md` — edit only lines a true row names; every occurrence of the losing side updated.
- `scripts/` and `test/` — read-only unless a row's deciding evidence is a script or fixture, in which case changes follow D4.
- Everything outside the skill — untouched.
- Doc impact: no `AREA.md`, `docs/` or other agent or human doc outside the skill states these facts; if a fixed row contradicts a line in such a doc, update that line in the same commit and list it in the report.

## Done-criterion proofs

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Scan record in report | `grep -c '^### Row' issues/.../wireframe-contradictions/implementation/report.md` > 0 and spot-check each row holds both quotes, file:line, class, and evidence or judge record | Missing or empty scan record | seconds | Any report edit |
| 2. True rows fixed, one commit each | `git --no-pager log --oneline "$AKROGON_BASE"..HEAD` names every true row; `grep -rn "<losing-side text>" .claude/skills/arch-create-wireframe/` returns nothing per fixed row | Split or unnamed commits, surviving losing side | minutes | Any new fix commit |
| 3. No out-of-scope edits; look-alike/unsure untouched | `git --no-pager diff --name-only "$AKROGON_BASE"..HEAD \| grep -v '^\.claude/skills/arch-create-wireframe/'` prints nothing; seed candidates listed in report | Stray edit outside skill | seconds | Any new commit |
| Checks parity | `bun run hooks:parity` at base and head | Manifest or contract drift | minutes | Any commit touching skill files |
| Contracts verify | `bun run contracts:verify` at base and head | Broken contract references | minutes | Same |
| Hooks selftest | `bun run hooks:selftest` at base and head | Broken hook behavior pinning skill text | minutes | Same |
| Section traceability | `bun run test:section-traceability` at base and head | Verifier or fixture text drift | seconds | Same |

A check already red at the base commit is recorded in the report with the base result; this leaf must not make it worse.

## Open limitation

The ~8-true-row estimate in the brief is a hint; the real count comes from U1. Unused-looking text stays and is recorded for K11 (round 5, 2a). Rows the second agent rejects as "not the same case" are reclassed unsure and change nothing.
