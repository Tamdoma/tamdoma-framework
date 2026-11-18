---
completed: 2026-11-17
mode: delegated
---

# Report — wireframe-punished-evidence

## Units and commits

| Unit | Worker | Commit | Files |
|---|---|---|---|
| U1 reader shape + shared helper | sa-1 | `f3987b3a48` | `wireframe.ts` (`punished_bans` on `Sidecar`/`SIDECAR`), `wireframe-scripts.ts` (`unresolvedPunishedPicks`) |
| U4 docs | sa-2 | `e970fa4bbf` | contracts.md, pool-stems.md, section-traceability.md, wireframe-merge.md, quickref.md, SKILL.md |
| U2 assembly | sa-3 | `26cac91246` | `assemble-wireframes.ts` (share deleted; waiver-drop + punishedBans emission + preflight) |
| U3 gate | sa-4 | `0cabb176b4` | `verify-section-traceability.ts` (waiver backing, prohibited_topics + punished_bans checks), `wireframe.ts` (`rationale`/`reason` → `str`) |

Plus the committed tests `f2e917ee9e` (`[wf-p1]`–`[wf-p3]`, Test-Change trailer).

## Decisions kept, changed, added

- Kept: D1 waiver-as-drop-record, D2 `punished_bans` pick list + `PUNISHED_BAN` print + `rationale`-carrying ProhibitedTopic, D3 shared pick helper, D4 gate checks (pick loop + `prohibited_topics` entry check), D6 doc set, D7 waves, D9 replay proof, D10 test-file reuse.
- Changed: **D5 lock order** — the waiver check precedes the host keep (planned: host first). `[wf-p2]` locks waiver-beats-host: it waives an offered lock that `writeSidecars` still hosts and asserts the drop; the old punished branch also sat before the host check. U2 finding F1; plan.md updated.
- Added: `prohibited_topics[].rationale`, `omission_waivers[].reason`, `punished_bans[].rationale` relaxed `text` → `str` so a blank reason parses and the gate names it `SOURCE_UNRESOLVED`/`UNADDRESSED_LOCK` instead of dying `WIREFRAME_INVALID` at the reader. `borrowed_bans[].rationale` keeps `text`.

## Worker returns (fidelity and mismatches)

- U1: clean. Verified all six invalidity conditions behaviorally (index mapping `[1,2,3,4,5]`), not just by typecheck.
- U2: clean. Assembly half of `[wf-p2]` green; `gateRun` lines red until U3 — U2 correctly reported it as a dependency, not a repair.
- U3: clean. `[wf-p3]` green in isolation; `[wf-c5]`/`[wf-c11]` red against pre-U2 assembly — correctly returned as a U2 dependency. The `str` relaxation was its own judgment call; I judged it correct and noted it in the plan.
- U4: clean, 6/6 fixture suite still matching.

## Test-commit check

One test change, on `f2e917ee9e`, carrying `Test-Change: punished sidecar records replace the share` — required because `[wf-p3]` rewrote the recorded Buffalo sidecars' waivers (`read`, `counts`, real reasons). Product commits touch no test file.

## Limitations

- D9 stands but is thin: no recorded stem uses `punished: true`, so `[wf-c8]`-style recordings replay byte-identical and prove only that the share path is removable, not that a model's actual punished choices pass assembly or the gate end to end. The `str` relaxation means a blank `reason`/`rationale` now parses and relies on the gate to refuse it; the reader no longer catches it.

## Proof results

- `check-plan-red-wf-p-1794954827650-1094018.log` — intended red, before product commits.
- `check-wf-p-all-1794955603962-1433876.log` — `[wf-p1]`, `[wf-p2]`, `[wf-p3]` all pass on the lane.
- `check-ia-spine-replay-1794955627556-1436135.log` — 130/130 pass including every recording replay (`[wf-c8]` ×3, `[seo-c*]`, `[wcp-c*]`, `[e2e-c*]`): byte-identical outputs under the new code.
- `akrogon verify` — leaf `0cabb176b4` green (all skill suites + typechecks).

## Refresh and criteria

Refresh: implement pass needed none — `main` unchanged since planning; lane rebased and verified.

check.fix 2026-11-18 (red-merge handoff): the merge seat's rebase applied the lane onto `f6d78babaa` (`9c2722257d` → `ecebee3d87`, range-diff equivalent); `origin/main` moved no further, so this pass refreshed nothing. Prior reviewed base/head: `84fd038548`/`0cabb176b4`. Handed-off base/head: `f6d78babaa`/`ecebee3d87`. The merge turn's `framework:verify` failed twice on tests outside the leaf's diff — `check-site-design render coverage > the committed packages pass the save check silently` (5s timeout, exit 1, run `ccc74838`) then `verify-form-delivery` `c2: a submit still working after the deadline` (`no_post` vs `submit_timeout`, retry run `dde7df52`); base receipt `b3321bfe` was green so known-red coverage was refused (`verify known-red ecebee3d87: fail`). This pass reran only the recorded reproducers on `ecebee3d87`, never the whole merge suite:

- `check merge-red-form-delivery: 0 implementation/check-merge-red-form-delivery-1794958501666-1741490.log` — `c2` passes in 16.9s (was `no_post` after ~7.6s of polling under suite load).
- `check merge-red-homepage: 0 implementation/check-merge-red-homepage-1794958505196-1766976.log` — the save-check test passes in 1.5s (was a 5s timeout under suite load).

Both reds are timing-sensitive flakes under full-suite load, green in isolation on the unchanged head; no product repair, no base-red filing (no completed base run of the narrow command exists or is needed — the reproducer is green on head). `akrogon verify` on `ecebee3d87`: green (fresh cheap receipt for the rebased head). No code changed in this pass; the F1 repair commits (`9ff19d4aa7`, `ecebee3d87`) are B's and verified by `check repair-B-wf-p` and `check repair-B-ia-spine-replay` (131 tests).

| # | Criterion | Result |
|---|---|---|
| 1 | No auto-drop/ban from `punished`; records carry rationale + counts | `[wf-p1]`/`[wf-p2]` green; `row.punished`/`counted.punished` deleted from assembly; gate backs via waiver only |
| 2 | Gate accepts real read/topic/reason regardless of share; refuses missing | `[wf-p3]` green — accept with non-punish-shaped counts; all six refuse cases named |
| 3 | No paid calls | New logic reads only `counts.yaml`, sidecars, briefs — local files |
