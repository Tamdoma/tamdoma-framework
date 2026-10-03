# Brief U9: spine stage runner (emdash-conversion)

## 1. Goal

Implement `scripts/spine.ts` behind `bun run spine:emdash` with stage 1 (real conversion) and stage 2 (real local import) per the CHART.md stage table, proving brief C10. Plan decisions: D6.

## 2. Numbered acceptance criteria

1. `spine.ts` defines stages as an ordered list of `{name, owner, run}` where each `run` takes the previous stage output and returns its own. Stage 1 `conversion` (owner L7) runs the six convert scripts (`write-profile`, `build-seed`, `fill-local`, `crawl-compare`, `run-gates`, `export`) on a scratch fixture copy, all real. Stage 2 `local-import` (owner L7) runs the real local-to-local import of C9 (new local ID, `content=0` fill, `runSiteImport`).
2. `bun run spine:emdash` exits 0 on success and writes `spine-report.json` naming each stage as real with its source (script argv + fixture path). It exits non-zero on any failed stage, naming the failed stage.
3. A test proves the non-zero path by running the spine against a broken scratch copy (e.g. seed collection removed so fill-local fails `MANIFEST_COLLECTION_MISSING`) and asserting exit code plus failed-stage naming.
4. The spine run leaves the committed fixture byte-identical (scratch copy only) and writes no evidence files into the repo (report path is printed; tests use scratch).
5. `spine-report.json` shape keeps `{stages: [{name, owner, mode: "real", source}]}` so L8 can swap stage 2 and L9 can add stage 3 without a format break.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Landed U4/U5/U6/U7 scripts + reports (exact CLIs, evidence paths, local-ID conventions)
- `issues/chart/emdash-cms/CHART.md` spine table (stage names, owners, outputs to next stage)
- U3 fixture + helpers (scratch-copy helper)

## 4. Change list and needed interfaces

Owned paths: `scripts/spine.ts`, `test/spine.test.ts` (plus scratch fixtures under `test/spine-fixtures/` if needed).
Landed prerequisites: U1 (package script), U3, U4, U5, U6, U7. Consumed output: all stage-script CLIs; U6/U7 local-ID and evidence conventions.
Binding facts: stage 1 output to next stage is the site package, `entry-ids.json`, `page-entry-map.json`, conversion receipt with `written_paths`; L8 replaces stage 2 with the gated launch and adds stage 4; L9 adds stage 3.

## 5. Do-not, reasons and exceptions

- Do not record stages or add stand-ins; both stages run real (no recording exists before this leaf). Exception: none.
- Do not run against the committed fixture or the e2e spec; the spine uses a scratch copy and script CLIs only. Exception: none.
- Do not add stage 3 or 4; L9 and L8 own them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: real stages only, scratch only, no future stages; mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; read the stage-script reports and CHART spine table (all criteria).
2. Failure-path test first (broken scratch copy, non-zero + stage named); implement stage list, chaining, report writing (C1-C3, C5).
3. Full real run test via `bun run spine:emdash` against scratch; assert report contents and fixture intact (C2, C4).
4. Run `bun test` on owned paths plus the section 7 command.
Advisory size: about 3 files, under 20 turns. Full run takes minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted `bun test` results, a full `bun run spine:emdash` result with wall time, and the section 7 command. Commit only owned paths; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
