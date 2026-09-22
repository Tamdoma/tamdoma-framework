# Brief-2: inventory, baseline, timing loop

## 1. Goal

Extend `.claude/skills/admin-factory-update/test/replay-consumer.ts` with the inventory assertions, single-skill baseline, and candidate timing loop (plan D8-D12, I3, I4). Outcome: the script runs setup (brief-1) then baseline, cold/warm/no-op samples with scenario JSON, and prints per-scenario median/min/max. Do not build refusal replays, adoption, or the report writer.

Binding facts: worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/update-replay-harness`; plan at `/home/ivan/Work/infra/tamdoma/framework/issues/open/framework-update-snapshot/update-replay-harness/plan.md`; old base `5234db4668636cd438d31e14199d17a2cd65e601`; new runner `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` in the worktree; acceptance consumer `/home/ivan/Work/personal/Net Reach Consulting/All American Carpet Cleaning`, pre-commit `22c894bc9`; observed agent interval `19 minutes of reflog between fetch and commit (operator-observed, not measured)` (brief-3 records it; just return baseline numbers from here).

## 2. Numbered acceptance criteria

1. Protected inventory reuses `snapshotInventory`/`diffInventory` from `./fixture-harness.ts`; protected set is everything outside the owned set plus `.claude/settings.local.json` and `.env*`; owned set computed as the updater computes it (union of installed and incoming tops present in HEAD or incoming, marker excluded). After a candidate run, protected diffs are empty.
2. Candidate per-run assertions: owned tree equals release (marker excluded, via `git diff --quiet <release> HEAD -- <owned> :(exclude).claude/installed-release`), protected inventory unchanged, commit delta exactly 1. A violation fails the run naming the assertion.
3. Baseline runs the single-skill runner file from framework commit `5234db466` (materialized from `git show <base>:<runner-path>` plus its sibling imports, or a temp checkout of that commit) in a copy of scratch, with confirm flags, timed once; spec writes counted as new or changed paths under `.spec/` after the run. REVISED per I7: the old runner halts on this history (modify/delete conflicts it cannot resolve), so the baseline records time-to-halt, exit code, and spec writes at halt, labeled `single-skill runner (halted, exit N)`. The harness `RUNNER_PATH` constant is never used for the old runner. The report records exactly which old-runner files were overlaid or committed into the baseline copy.
4. Timing uses `performance.now()` around `Bun.spawnSync` (or the node `spawnSync` from brief-1; keep one spawn helper) of the updater with stdin closed and no TTY. 5 samples cold, 5 warm, 10 no-op; scratch restored from the setup tar outside the timed span between samples. Cold is fresh scratch without fetched refs and without `node_modules`; warm is refs fetched with `node_modules` present and lockfile unchanged; no-op is marker already equal to release.
5. Samples written to `<report dir>/<scenario>.json` (`cold.json`, `warm.json`, `noop.json`) with per-sample seconds; stdout prints median, min, max, sample count per scenario. Report dir is `<os.tmpdir()>/replay-factory-update/<timestamp>/`, created once per run.
6. Prompt count 0 and model-call count 0 are evidenced by construction (stdin `ignore`, no TTY, only the local `tamdomasource` fetch with `origin` dummy/absent); the timing output states the method in one line.

## 3. Read-first list

- Plan D8-D12, I3, I4 (path above).
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` inventory and owned-set helpers: import, do not reimplement.
- `.claude/skills/admin-factory-update/test/transition-single.fixtures.ts` old-runner spawn: the baseline pattern to copy (old checkout content, exit-2 halt shape).
- `git show 5234db466:.claude/skills/admin-factory-update/scripts/run-factory-update.ts` arg parsing for confirm flags.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Extend `.claude/skills/admin-factory-update/test/replay-consumer.ts`: `protectedInventory(scratch, owned)`, `assertCandidateRun(scratch, releaseSha, owned, beforeHead)`, `runBaseline(scratchCopy, releaseRepo)` returning `{ wallSeconds, exitCode, specWrites, flags, haltNote }`, `sampleScenario(...)` loop, `writeScenarioJson`, median/min/max. Reuse brief-1's `setupScratch`, `restoreScratch`, `buildRelease`, `serveRelease`, spawn helper. Report dir created in `main`; scenario JSON paths returned for brief-3's report writer.
- REVISED per I7: minimal fix in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` for the measured E2BIG failure only: pass the overwrite commit body via `git commit -F <tempfile>` (temp under `os.tmpdir()`, removed after) instead of `-m` when the body is large (or always for the body case). No other runner behavior changes. Verify with `bun run test:factory-update` green plus the previously failing candidate run completing.

## 5. Do-not, reasons and exceptions

- Do not reimplement inventory hashing; reason: fixture-harness owns the proven form and drift breaks the proof; exception: none (import it).
- Do not run the old baseline via the harness `RUNNER_PATH`; reason: snapshot-updater precedent forbids reuse and it would time the wrong runner; exception: none.
- Do not time scratch restore inside the sample span; reason: medians must measure the updater only; exception: none.
- Do not edit `scripts/run-factory-update.ts` beyond the I7 commit-transport fix; reason: plan D1 allows updater edits only for a measured failure, and this is that one; exception: a revised brief from B.
- Do not build refusal replays, adoption, or the report writer; reason: brief-3 owns them; exception: none.
- Do not change plan scope or an interface; return a mismatch with evidence instead; exception: a revised brief from B authorizing that change.
- Restated: import inventory, old runner from old content, restore outside timing, own scope only, mismatch over scope change unless B revises the brief.

## 6. Ordered steps

1. Read the section-3 files and brief-1's landed code (all criteria).
2. Add inventory plus candidate assertions (criteria 1, 2); prove on one candidate run in scratch: green output, then break one assertion deliberately (e.g. point release SHA at the wrong commit) for red, then restore green.
2b. Apply the I7 runner transport fix (revised change list); cite the E2BIG red from the earlier run as fail-first evidence, then the completing run plus `bun run test:factory-update` green.
3. Add the baseline runner (criterion 3); prove one timed baseline run with flags used, exit code, halt note, and spec-write count printed. Record exactly which old-runner files were overlaid or committed into the baseline copy.
4. Add the timing loop plus scenario JSON (criteria 4-6); prove a full run prints median/min/max per scenario and writes the three JSON files.
5. Run the section-7 command.

Advisory size: 1 file, under 10 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run in the worktree. Changed-test command only:

```bash
export AKROGON_BASE=205484726769ddfaa2b5fe2aff711e9ec52e502b
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun run test:factory-update` for the I7 runner fix and real harness invocations for evidence.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results. Report the baseline wall time, flags used, spec-write count, one full timing output, and the changed-test result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
