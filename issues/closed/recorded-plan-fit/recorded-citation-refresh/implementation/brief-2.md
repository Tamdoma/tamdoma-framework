# Sub-brief U2: build-pools.ts recorded check and citation-only build

Worktree: /home/ivan/.akrogon/worktrees/framework/recorded-citation-refresh-u2 (detached at the leaf head; run `bun install --frozen-lockfile --backend=copyfile` there before tests).

## 1. Goal

Implement plan decisions D1–D6 of `recorded-citation-refresh`: on a network whose ledger `phase_log` holds a completed `network-plan` entry, `build-pools.ts --check` validates only `citations.json` plus the evidence/facts verdicts and `shortageLines`, and build mode appends accepted new citations to `citations.json` and writes nothing else. Unplanned-network behavior is byte-for-byte today's.

## 2. Numbered acceptance criteria

1. `isPlanRecorded` (from `_shared/scripts/site-draws.ts`, already imported in part) is evaluated once in `main` after `preLedger` is read; `planSites`/`expectedFiles` never run on the recorded path.
2. Recorded `--check` (`runRecordedCheck`): `readPoolFile` + `checkPoolFile(code 'FROZEN_POOLS_INVALID')` + `assertPoolsSmellClean` on `citations.json` only, then the existing `parityGate` mode `check`; success prints `OK 1 files pass\n`. No `EMPTY` branch, no `pools/` reads.
3. `parityGate`: the `const cycles = ...; if (cycles.length > 0) return 0;` early return is deleted; everything else unchanged (draws check, verdicts, exit-4 stdout lines, `shortageLines`).
4. Recorded build (`runRecordedBuild`): `readJsonFile` + `validateObservations` + `network_id` match + `checkObservationsNonEmpty` (unchanged order, same `schemaInvalid` errors); read the frozen `citations.json` body via `readPoolFile` (def `citations`, need 0); `fresh` = `observations.citations` filtered to URLs absent **case-insensitively** from frozen `citations`; `assertCitationsAccepted({...observations, citations: fresh})`; build the new entries' file through the extracted `citationsPoolFile`; merged body `{...frozen.body, citations: [...frozen, ...new], sources: [...new Set([...frozen.sources, ...new.sources])], item_sources: {...frozen.item_sources, ...new.item_sources}}`; `checkPoolFile(merged, 'POOLS_SCHEMA_INVALID')` + `assertPoolsSmellClean([merged], outputDir)`; atomic write of `citations.json` only via tmp+rename of `stableJsonForHash`, print `wrote <path>\n`. When `fresh` is empty print `citations.json unchanged: no new citations\n` and write nothing. No `expectedFiles`, no `buildFiles`, no parity scratch copy, no `providers.json`/persona/sitemap reads; non-citation observation arrays are unused.
5. `citationsPoolFile(outputDir, citations)` extracted from `buildFiles`' citations block (the `files.set(join(outputDir, 'citations.json'), {...})` literal); `buildFiles` calls it, so fresh and full builds share one body builder.
6. `main`'s catch adds, after the existing `HaltError` clause, `error instanceof Error && error.message.startsWith('HALT: ')` → `stderr(error.message + '\n')`, return 1 — identical to `dilutor-fit.ts`'s catch. `recordedFitSites` throws plain `HALT:` Errors on missing/unloadable sitemaps.

## 3. Read-first

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — `main`, `runCheck`, `parityGate`, `buildFiles` (citations block ~line 620), `readPoolFile`, `checkPoolFile`, `assertCitationsAccepted`, `assertPoolsSmellClean`, `itemSourcesOf`, `sourcesOf`
- `.claude/skills/_shared/scripts/site-draws.ts` — `isPlanRecorded`, `recordedFitSites`, `fitPageSelection`, `readPlanCitations`
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts` — the `HALT:`-string catch convention to copy
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Only file owned: `.claude/skills/arch-discover-providers/scripts/build-pools.ts`.

- `isPlanRecorded(ledger: NetworkLedger | null): boolean` — import added to the existing site-draws import.
- `readPoolFile(path: string, expected: ExpectedFile): PoolFile` — throws `FROZEN_POOLS_INVALID` on unparseable; for citations use `{path: citationsPath, need: 0, kind: 'citations', label: 'citations.json'}`.
- `citationsPoolFile(outputDir: string, citations: CitationEntry[]): PoolFile` — new module-level function containing the extracted body; `buildFiles` calls it.
- `assertCitationsAccepted(observations: ObservationsFile)` — call with a spread `{...observations, citations: fresh}`.
- Atomic write pattern already in `main` (tmp `${path}.tmp-${process.pid}` + `renameSync`, `stableJsonForHash`).
- `parityGate` signature untouched; recorded check reuses it with `mode: 'check'`.

Planned tests already committed on the lane (do not touch them): `pool-parity.test.ts` four recorded cases + `fit-helpers.ts` `writeEligibilityOnly`.

## 5. Do-not, reasons and exceptions

- Do not add pool-kind handling to the recorded build — design names citations only; other arrays are ignored, not built and not merged. Exception: none; a different contract is a mismatch back to A.
- Do not probe or re-check frozen citation entries — liveness is another leaf's audit; filtering happens before `assertCitationsAccepted` so duplicates never reach the probe gate (criterion 3 test asserts exactly this ordering).
- Do not touch `runCheck`, `buildFiles` semantics, `expectedFiles`, `planSites`, or `dilutor-fit.ts`/`topic-facts.ts` — criterion 6 keeps unplanned behavior byte-identical; a change there without a recorded-branch reason is a mismatch.
- Do not write or edit tests — planned tests are locked; a red planned test with correct product code is a mismatch returned to A, never fixed in the worker worktree.
- Do not rewrite `citations.json` when `fresh` is empty — a byte-rewrite would stale the bound artifacts for nothing.
- Restated: citations-only, filter-before-gate, no unplanned-path drift, no test edits, no pointless rewrites. Anything conflicting returns as a mismatch with evidence, not a scope change.

## 6. Ordered steps

1. Read `build-pools.ts` fully; note the `buildFiles` citations block and `main` flow.
2. Extract `citationsPoolFile`; `buildFiles` calls it (criteria 5).
3. Add the `isPlanRecorded` import and the `recorded` branch in `main` (criterion 1); factor `plans`/`expected` so unplanned paths compute them exactly as today.
4. Add `runRecordedCheck` (criterion 2) and delete the `cycles` early return in `parityGate` (criterion 3).
5. Add `runRecordedBuild` (criterion 4) and the `HALT:`-string catch clause (criterion 6).
6. Run the commands in section 7; every new recorded test must pass and every existing test must stay green.

Advisory size: 1 file, ~10 turns.

## 7. Commands

- `bun test --isolate ./.claude/skills/arch-discover-providers/test/` — the full targeted suite for this file; must be green end to end.
- Keep output through `akrogon run-check --name build-pools-recorded -- <cmd>` and cite the printed `check build-pools-recorded: <exit> <path>` line.

## 8. Done-when, evidence and report

All acceptance criteria implemented; `bun test --isolate` on the whole arch-discover-providers test dir green; one commit on the detached worktree containing only `build-pools.ts` changes; report the commit ID and pasted test summary.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
