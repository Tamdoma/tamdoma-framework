# Brief 1 (unit U1): scan arch-create-wireframe for contradiction rows

## 1. Goal

Scan every markdown and kit file under `.claude/skills/arch-create-wireframe/` for contradictions, stale facts and wrong facts. Produce two artifacts in the leaf folder: a full scan record and a blind judge packet. Plan decisions D1, D2, D5, D6. You are the proposing agent; you do not fix anything.

## 2. Numbered acceptance criteria

1. `scan-record.md` exists at `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/scan-record.md`. Every candidate row is an entry holding: a row id, kind (contradiction / stale-fact / wrong-fact), both sides quoted verbatim with `file:line`, class (true / look-alike / unsure), and for true rows the deciding evidence (repo code or test cite, confirmed same-field consumer, dated source, or computation with inputs), or "no evidence — judge".
2. Rows with a side outside `.claude/skills/arch-create-wireframe/` are listed as seed candidates and marked "changes no file".
3. Unused-looking text found is listed under a `K11 candidates` heading.
4. `judge-packet.md` exists at the same folder. It lists every candidate row with id and both quoted sides only — no class, no evidence, no verdict, nothing that reveals your classification.
5. No file under the worktree is created, edited or deleted. `git status --short` in the worktree stays clean.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-create-wireframe/SKILL.md` (manifest, routes, subroutine table, steps 0–Final)
- `.claude/skills/arch-create-wireframe/kit/{contracts,process-wireframing,quickref,wireframe-template}.md`
- `.claude/skills/arch-create-wireframe/libraries/{section-patterns,national-section-patterns,ecommerce-section-patterns}.md`
- `.claude/skills/arch-create-wireframe/subroutines/**/*.md` (8 files)
- Behavioral evidence only: `.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts`, `verify-section-traceability-fixtures.ts`, `test/section-traceability/` fixtures.

Copy the existing pattern: a scan record is a plain markdown list, `### Row <id>` per candidate.

## 4. Change list and needed interfaces

- Owns: nothing in the repo. Outputs go to the two leaf artifacts above (the leaf folder lives in the registered checkout, not the worktree).
- Seeds to check (verify, do not assume):
  - Step numbering: SKILL.md `Step 0/0.5/1/2/3/Final Step` vs `kit/process-wireframing.md` "Steps 2–9" (incl. 2.5) and its own checklist at lines ~311-321.
  - `unit_execution.subroutine_path: arch-template-build-batch` in SKILL.md vs the actual subroutine id `prep/compute-template-batches` and the `batch` partition claim.
  - Tier marker spelling: contracts.md `[IA-gap]`/`[domain]`/`[avoid]` vs sidecar enum `consensus | ia_gap | opportunity | ia_extraction` vs what `verify-section-traceability.ts` actually validates.
  - `produces[0].output_path_pattern` and routes vs `prep`/`targeted` route entries.
  - `media_path` marked "informational only" vs any text consuming it.
  - Contracts.md template-to-wireframe mapping tables vs `compute-template-batches` and fixture stems.
  - `parallel_notes` (research sequential, definition batched) vs route order and subroutine `use when` text.
- Every row you write must quote both sides verbatim with file:line — do not paraphrase one side.

## 5. Do-not, reasons and exceptions

- Do not edit, create or delete any file in the worktree. This is a scan; fixes are a later wave. Exception: none.
- Do not fix a class by guessing: a row with no repo/test/consumer/dated-source/computation evidence is "no evidence — judge", not a pick. Exception: none.
- Do not read `.env` or `.env.*`. Reason: forbidden. Exception: none.
- Do not include your classification or evidence hints inside `judge-packet.md`. Reason: the judge must stay blind. Exception: row order and the quote text itself.
- If the scope or artifact contract conflicts with reality, return a mismatch with evidence instead of adapting silently. Exception: a revised brief authorizing the change.

## 6. Ordered steps

1. Read SKILL.md fully; record manifest facts (inputs, produces, routes, unit_execution, parallel flags) as candidate check points.
2. Read each kit and subroutine file; cross-check every claim in one file against the others (step numbers, file names, halt names, enum values, field names, thresholds).
3. For each stale-fact or wrong-fact candidate, look for deciding evidence: grep the repo for consumers (`grep -rn` the claimed name), read the verifier script for what it actually validates, compute wrong-by-math rows from their exact inputs. A stale fact needs a dated primary source — if you cannot obtain one, mark it "no evidence — judge" and note what source would decide it.
4. Classify each row: true (one side provably wrong), look-alike (both sides coexist correctly), unsure (insufficient evidence to classify either way). Rows with a side outside the skill folder are seeds regardless of class.
5. Write `scan-record.md` and `judge-packet.md` in the leaf folder.
6. Confirm `git status --short` is clean. Run the section-7 command once.

Advisory size: ~17 files read, under 60 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Run once at the end; you changed no files, so it should exit 0.

## 8. Done-when, evidence and report

Both artifacts written, worktree clean, command result pasted. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
