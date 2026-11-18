# Worker brief 3 — satellite-research-counts U3: build-pools evidence prints, group minimums, citation tokens, choices schema + research doc

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-research-counts-u3` (detached HEAD, created after U1 lands — the `isBlockingSmell` export must exist). Commit your chunk there.

## 1. Goal

Per plan D5, D6, D8, D9 (brief criteria 1, 3, 4; design V7 P14 + V10 P17 corrections): build-pools stops halting on sourceless numbers/patterns — group minimums and error-page title tokens become printed evidence for the pool research session; `pool-observations.json` gains a `choices` record the schema accepts; the research subroutine doc teaches the new contract.

## 2. Acceptance criteria

- `assertPoolsSmellClean(files, outputDir, evidence?)`: still throws `POOL_SMELL_FAILED` on the first blocking finding (`isBlockingSmell`); non-blocking findings emit `POOL_SMELL_EVIDENCE <relpath>: <field>: <reason>` via `evidence` (default `console.log` or a stdout callback). All five call sites pass a `stdout` writer where one is in scope (:959 runRecordedCheck, :986 citations-only check, :1039 mergedCitations — thread it a param, :1240 runProspectiveBuild, :1350 build branch in main).
- `citationRejection` unchanged; `assertCitationsAccepted(observations, evidence?)` partitions: `http-status-*`, `bot-check:*`, `empty-title` still throw `POOLS_SOURCE_REJECTED` with `url -> reason` lines; `error-page:*` entries emit `POOLS_EVIDENCE citation <url> -> error-page:<token>` (test asserts `codes.example.com/plumbing-code -> error-page:not found` substring).
- `checkedPageRecords(existing, additions, evidence?)`: the `have < min` branch emits `POOLS_EVIDENCE page-records group <group>: <have> <childKind> records below minimum <min>` instead of `entryError` (test regex `/1 article records? below minimum 3/` — keep wording `has`/`below minimum`); dangling-group check unchanged. Both call sites (:600 via buildFiles, :1225 in runProspectiveBuild) thread the evidence writer; `buildFiles` gains the param.
- `pool-observations.schema.json`: optional top-level `choices: array of { choice: enum ['keep','rewrite'], reason: string minLength 1, evidence: string minLength 1 }`, `additionalProperties: false` on the item; `ObservationsFile.choices?: ChoiceRecord[]` interface added; after `validateObservations` succeeds the build prints `POOLS_EVIDENCE decisions recorded: <n>` when `choices` is present (test regex `/decisions recorded: 1/`).
- `search-pools-citations.md` rewritten per plan D9: step 3 group minimums become guidance; step 7 names surviving reject classes (non-2xx, bot-check, empty-title) and sends error-page findings to `choices`; step 8 + "Ban obedience" — duplicates still drop-or-replace (halts), pattern/repetition print and may be answered with a `choices` record; step 9 output shape gains optional `choices`; Output section mentions `POOL_SMELL_EVIDENCE`/`POOLS_EVIDENCE`.
- `build-pools.ts` header/GROUP_MINIMUMS comments updated (evidence, not halt).

## 3. Read-first list

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `GROUP_MINIMUMS` :162, `citationRejection`/`assertCitationsAccepted` :168-194, `checkedPageRecords` :417-477 (min branch :462-475), `assertPoolsSmellClean` :702-711, `buildFiles` :478+ (:600 records call), `main` :1280+ (:1333-1350 build path), `runRecordedCheck` :971, `runRecordedBuild` :997, `mergedCitations` :1017, `runProspectiveBuild` :1195 (:1225, :1240).
- `.claude/skills/_shared/scripts/pool-smell.ts` — `isBlockingSmell`, `formatFailure` (prints `POOL_SMELL_EVIDENCE`/`POOL_SMELL_FAILED`).
- `.claude/skills/arch-discover-providers/test/build-pools.test.ts` — committed contract; read the smell-gate, page-records, probe-gated, --check and `research session choice records` describes for exact assertion text.
- `schemas/pool-observations.schema.json` — `additionalProperties: false` root; `$defs` pattern to copy for `choiceRecord`.
- `subroutines/discovery/search-pools-citations.md` — steps 3, 7, 8, 9, Ban obedience, Output.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- `assertPoolsSmellClean(files: PoolFile[], outputDir: string, evidence?: (line: string) => void): void` — collect all reasons per group; partition with `isBlockingSmell`; blocking → throw `HaltError('POOL_SMELL_FAILED', relpath + ': ' + field + ': ' + reason)` (first, as today); non-blocking → `evidence?.('POOL_SMELL_EVIDENCE ' + relpath + ': ' + field + ': ' + reason)` for each.
- `assertCitationsAccepted(observations: ObservationsFile, evidence?: (line: string) => void): void` — keep `rejected` for blocking reasons (`!reason.startsWith('error-page:')`); emit `POOLS_EVIDENCE citation <url> -> <reason>` for error-page entries before the throw check.
- `checkedPageRecords(existing, additions, evidence?)` — replace `entryError` in the `have < min` branch with `evidence?.('POOLS_EVIDENCE page-records ' + group + ' has ' + have + ' ' + childKind + ' records below minimum ' + min)` (must match `/1 article records? below minimum 3/` and `/Sewer Lines/`).
- Thread `stdout` into `assertPoolsSmellClean` at its five call sites (pass `stdout` where the enclosing function has it; `mergedCitations` gets a third param `evidence` fed by callers — `runRecordedBuild` :1003 and `runProspectiveBuild` :1247 both have `stdout`).
- Schema + `ChoiceRecord` interface; print `POOLS_EVIDENCE decisions recorded: ${observations.choices.length}` once after schema validation in the build path(s) where `observations` is validated (find the `validateObservations` call sites in `main`/`runProspectiveBuild`; emit through `stdout`).
- `search-pools-citations.md` rewrite per D9 (keep structure/heading; update rules).
- Owned paths: `scripts/build-pools.ts`, `schemas/pool-observations.schema.json`, `subroutines/discovery/search-pools-citations.md`. Shared test resource: none. Prerequisite: U1's `isBlockingSmell` export (already landed when this brief runs — verify with grep first).

## 5. Do-not, reasons and exceptions

- Do not edit `*.test.ts` — locked; red/wrong planned test → mismatch. Exception: revised brief from A.
- Do not remove blocking behavior for exact duplicates, non-2xx, bot-check, empty-title, missing probe, dangling group — all kept checks.
- Do not touch `build-providers.ts`, `pool-smell.ts`, `prepare-briefs.ts`, `site-draws.ts`, `page-records.ts`, `SKILL.md`, `quickref.md` — U1/U2 own them.
- Do not weaken the `choices` schema (enum choice, non-blank reason/evidence, additionalProperties false) — function checks are locked.
- `empty-title` stays blocking (blank-value protection) even though it is not in the audit list.
- Return a mismatch with evidence instead of changing scope; exception: revised brief from A.

## 6. Ordered steps

1. Verify `isBlockingSmell` exists in `pool-smell.ts`; mismatch if absent.
2. Schema + `ObservationsFile.choices` + `decisions recorded` print.
3. `assertPoolsSmellClean` partition + thread evidence through all five call sites.
4. `assertCitationsAccepted` partition; `checkedPageRecords` min branch → evidence; thread through `buildFiles`/callers.
5. `search-pools-citations.md` rewrite; comment updates.
6. Run the targeted command; all green.
7. Commit on detached HEAD: `feat: pool research counts and patterns print as evidence`. Advisory: ~3 files, under 24 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, first).
- `bun test ./.claude/skills/arch-discover-providers/test/build-pools.test.ts` — all green including evidence prints and `decisions recorded: 1`.
- Keep output via `akrogon run-check --name u3-<x> -- <cmd>` and cite `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Suite green; evidence lines and schema behavior match the committed tests. Commit ID returned with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
