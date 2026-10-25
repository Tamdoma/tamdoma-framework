# Plan: verify-lanes-rebalance

Mode: direct synthesis (`debate: no`); no positions. Serial-solo: every wave holds one unit — A implements this plan with no workers.

## Read-first

- `package.json` — `framework:verify`, `:cheap`, `:core`, `rest-a..d`, `hooks:selftest` bodies (lines ~176-221).
- `.claude/hooks/tests/verify-aliases.test.ts` — dedup guard: `bunTestInvocations`, `expandScriptFiles`, `coreCoverage`, `findConflicts`, `findAliasConflicts`, lane pins.
- `.claude/hooks/tests/parallel-selftest-exit.test.ts` — pins `hooks:selftest` literal body: guard prefix, `bun test` tail, `--parallel=<n>`.
- `.claude/hooks/tests/run-with-checkout-guard.test.ts` — pins `hooks:selftest` guard prefix.
- `.claude/hooks/scripts/run-with-checkout-guard.ts` — wraps the selftest run; diffs the whole checkout before/after.
- `.claude/hooks/scripts/run-verify-stages.ts` — prints `verify-stage <name> wall_time=N exit_code=N` per stage.
- `.claude/hooks/selftest-timings.json` — committed timings file; 41 of 301 hooks test files absent, 2 stale entries (verified this pass).
- Kept green merge verify logs (per-script `Done in` rows and `verify-stage` walls):
  - `issues/open/verify-revisit/lighthouse-proof-shrink/implementation/check-verify-1792873639959-4038716.log` (leaf merge head `d4ed84c1c4`, core 383.2 s)
  - `issues/open/verify-revisit/spaced-checkout-shrink/implementation/check-verify-1792872688848-2139553.log` (`9095fdc441`, 358.5 s)
  - `issues/open/verify-revisit/fixture-flakes/implementation/check-verify-1792872280883-1069918.log` (`b2d1699d46`, 445.9 s)
  - `issues/open/verify-revisit/variant-parity-fold/implementation/check-verify-1792874036753-664692.log` (`d6368bf3bf`, 319.8 s)
  - `issues/open/verify-revisit/verify-dedup-guard/implementation/check-verify-1792883478994-636211.log` (`a0d51d5ccb`, 316.1 s)
  - `issues/open/verify-revisit/factory-update-one-process/implementation/check-verify-1792874430837-1215981.log` (`a12f5014fb`, 330.4 s)
- `learnings/LESSONS.md` — no lesson applies; closest is the `bun test` `./`-prefix lesson (all test commands below use `./`).

## Decisions

- **D1 — median source.** Parse `Done in Ns|Nms` rows from the six kept green merge logs above. Row attribution: first column is the lane or stage member for top-level scripts (1-col rows, cheap members, direct core members); for rest lanes the member is the second column and nested sub-member rows (3+ columns, e.g. `test:cf-domain-purchase:fixtures` under `test:cf-domain-purchase`) are ignored — the parent member's own `Done in` row is the unit. Lane sums use member medians; the lane's own `Done in` is not used. Median over the 6 samples per member.

- **D2 — re-deal.** Current median walls: rest-a 209.1, rest-b 207.1, rest-c 221.8, rest-d 308.4 s; fair share 236.6 s. Re-deal the 125 members across the same four lists by largest-processing-time-first assignment to the currently lightest lane, with `test:emdash-kit` + `test:e2e:emdash-kit` locked as one 177 s item in one lane (emdash order preserved inside its lane). Verified feasible partition: four lanes at ~236.6 s each; no member exceeds fair share, so no script becomes a direct core member (design: promotion only when the measured layout needs it).

- **D3 — keep-rule per move.** Two moves, each judged by a full clean `framework:verify` on this host: (a) lane re-deal — kept if the post-redeal full run is green and its core wall is shorter than the pre-change clean run's; (b) selftest shard split — stacked on the re-deal — kept if its full run is green and shorter than the re-deal run's. If the split fails the rule, `git revert` its commit wholesale (scripts + the structural test edits named in D6) and record the outcome; the re-deal result stands on its own run.

- **D4 — before run.** A clean `framework:verify` at the worktree base (`a0d51d5cc` = last merged leaf head) before any lane change; record revision, date and `/proc/loadavg` in the report. Total three full runs (before / after re-deal / after split); the leaf is a slow run — each `akrogon run-check` verify invocation is one restart boundary: timing tables, lane lists and the timings-file regen land as commits between runs, so a restart resumes at the next uncommitted step.

- **D5 — shard form.** `hooks:selftest` becomes a pure composition alias `bun run --parallel --no-exit-on-error hooks:selftest:1 hooks:selftest:2`; each shard is `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=4 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts --shard=<n>/2 ./.claude/hooks/tests`. 4+4 workers = today's 8 cap. Chosen over a single outer guard: shard bodies stay `bun test`-readable so `verify-aliases` file expansion, once-ness and spine-ignore checks keep covering them; a wrapper hides them from `directTokens`/`bunTestInvocations`. Per-shard guard race is the known failure mode (one shard's after-snapshot can see the other's in-flight residue): if a red shard run shows a `[checkout-guard]` violation, the split is dropped per design, the repair reported to the door — never a single outer guard, never re-serialized shards.

- **D6 — shard regen ordering.** Regenerate `.claude/hooks/selftest-timings.json` once by running the *unsharded* `hooks:selftest` body with `--update-timings` appended (`bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --update-timings --path-ignore-patterns=... ./.claude/hooks/tests`), before the shard commit and before the re-deal run. Verified on this host (probe, shard <n>/2 over a fixture dir): bun packs shards by listed time descending and every file absent from the timings file lands in the LAST shard — so splitting on the stale file (41 missing entries) would concentrate the new files in shard 2. Shards read timings only; `--update-timings` is never passed to the concurrent shards. Stale entries for deleted files are dropped by the regen.

- **D7 — verify-aliases shard semantics.** `bunTestInvocations` parses `--shard=n/m` (both `=` and space forms). `coreCoverage`/`findConflicts` get a coverage variant where each covering script's key includes its shard, e.g. `hooks:selftest:1#1/2`; complementary indices of the same denominator in one family do not conflict. Completeness is proven by a new assertion: group every `bun test` script carrying `--shard` by (normalized paths, ignore patterns, denominator) and require indices 1..m all present — this is the static half of "together discover every file once"; the live half is criterion 2's per-shard `Ran N tests across N files` count comparison. Untagged `expandScriptFiles` behavior is unchanged (non-shard invocations expand as today), keeping every existing fixture test valid.

- **D8 — structural test moves.** `parallel-selftest-exit.test.ts` iterates `hooks:selftest`'s direct members (the two shard scripts), asserts each is guard-wrapped `bun test` over `./.claude/hooks/tests` with `--isolate` and `--shard=<i>/2`, and that the sum of `--parallel=` values ≤ 8; the fail-beside-pass case runs both shard flag sets on the scratch dir and expects exactly one non-zero exit with the passing marker written. `run-with-checkout-guard.test.ts`'s prefix pin becomes a per-shard-member prefix check. `verify-aliases.test.ts`'s selftest-membership test gains shard-structure assertions (direct core membership of `hooks:selftest` as composition alias, shard pair reachable, once each). The spine-ignore test expands each shard and asserts the spine file absent from both.

- **D9 — docs.** Affected docs: `.claude/hooks/AREA.md` (its `hooks:selftest` line gains two-shard wording, only when the split lands). Not affected: `.claude/guides/testing.md`, `docs/validation.md`, `docs/framework-overview.md`, `docs/architecture.md`, `playback-lane`/`media-intake-spine`/`unit-outcome-spine`/`hooks-verify-chain`/`scratch-root-inventory` test comments — they name `hooks:selftest` behavior, which the alias keeps (whole tests dir via shard members). No agent docs affected.

- **D10 — criterion 1.** Report evidence is the criterion's own words: median table (member → 6 sample values → median → target lane), each kept/dropped move with the run result, per the brief. Static backing is the existing verify-aliases suite (disjoint lanes, once-across-closure, cheap→core order) plus new shard-aware cases; no new machinery.

## Interfaces needed

None new. Existing only: `bun test --shard=<n>/m`, `--timings`, `--update-timings`, `--path-ignore-patterns`, `run-with-checkout-guard`, `run-verify-stages`, `reachableScriptNames`/`collectFrameworkVerifyEvidence` (already exported from `contracts-verify.ts`).

## Checklist (serial-solo)

| Wave | Unit | Owns | Shared resource | Lands after |
|---|---|---|---|---|
| 1 | U1 lane re-deal + timings regen | `package.json` rest-a..d; `.claude/hooks/selftest-timings.json` | full verify run 1 (before, on base) and run 2 (after) on this host | plan tests commit |
| 2 | U2 shard split | `package.json` `hooks:selftest`, `hooks:selftest:1/2`; `verify-aliases.test.ts`, `parallel-selftest-exit.test.ts`, `run-with-checkout-guard.test.ts` structural assertions; `.claude/hooks/AREA.md` | full verify run 3 | U1 green-and-shorter |

## Criterion → proof map

1. **Rest lists re-dealt from medians; report records table, moves, keep/drop results.**
   - Test/command: `akrogon run-check --name verify-aliases -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` — green run proves disjoint sequential lanes, once-across-cheap+core, no orphans (every base file still covered by some lane), no `framework:verify:fast`. Proves structure, not the numbers; the table itself is the report artifact.
   - Observation: green suite on the re-dealt package.json; before, the suite already passes (re-deal preserves all its semantic pins — no expected red).
   - Catches: a move that drops or double-runs a member.
   - Size: minutes. Rerun: any package.json lane edit.
2. **Two-shard split tried, ≤8 workers, full discovery once, non-empty shards, same verdicts, kept/dropped by keep-rule; count comparison recorded (B F12).**
   - Test/commands: `akrogon run-check --name shard-structure -- bun test ./.claude/hooks/tests/verify-aliases.test.ts` (new shard completeness + membership assertions — red at plan, scripts absent), `akrogon run-check --name selftest-parallel -- bun test ./.claude/hooks/tests/parallel-selftest-exit.test.ts` (worker-sum ≤8, per-shard guard+isolate+shard flags — red at plan), and the live split trial inside the run-3 verify: `Ran N tests across N files` per shard grepped from the run log; sum of file counts = 301−spine = 300, each shard > 0, pass/fail totals equal the unsharded run-2 selftest block.
   - Observation: run log lines per shard (`hooks:selftest:1 | Ran … across N files`) + exit codes.
   - Catches: unbalanced/empty shard, lost files, worker oversubscription, shard-only flakes.
   - Size: hours (inside full run). Rerun: shard body or timings-file change.
3. **Cheap before core, isolation flags unchanged, emdash-kit unit→e2e in one lane.**
   - Test/command: same `verify-aliases` run — `emdash-kit unit and e2e stay in one lane in order`, `a red cheap stage stops the staged verify run`, lane pins; plus `selftest-parallel` asserting `--isolate` on each shard.
   - Size: minutes. Rerun: same.
4. **Clean `framework:verify` before and after on this host, revision+load recorded, slowest member after.**
   - Command: three runs of `akrogon run-check --name verify-<before|redeal|split> -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core'` (the `cheap` check's verify invocation, without `akrogon guard own-modules` — those are merge-check concerns, not this leaf's).
   - Observation: `verify-stage framework:verify:core wall_time=N exit_code=0` lines + `Done in` rows; slowest member = max `Done in` among core members in the final log.
   - Size: hours each (≈5-8 min by median walls; slower under load). Rerun: any lane/shard change — this is the keep-rule instrument.

## Plan-time red evidence (recorded at `e0d8195ca`, test-first commit)

- `verify-aliases` — `check verify-aliases: 1` `implementation/check-verify-aliases-1792883946310-899538.log`: 25 pass / 2 intended fail — `hooks:selftest … direct framework:verify:core member` (shard members absent) and `every shard family in the verify closure is complete` (indices null vs `{1/2, 2/2}`). All pre-existing tests stay green on the current lists, proving the re-deal is layout-only for them.
- `parallel-selftest-exit` — `check selftest-parallel: 1` `implementation/check-selftest-parallel-1792883947522-899704.log`: 0 pass / 3 intended fail — `hooks:selftest does not compose shard scripts` on the unsharded body.
- `run-with-checkout-guard` — `check checkout-guard-pin: 1` `implementation/check-checkout-guard-pin-1792883949053-899801.log`: 13 pass / 1 intended fail — per-shard guard assertion receives undefined members.

Open for the plan — answered: bun places timings-absent files in the last shard (probe above), so the regen in D6 precedes the split.

## Implementation notes

- 2026-10-25 (check.fix, B F1): the shard split's own keep-run measured 295.0 s core vs the 284.3 s unsharded baseline — green but slower — so the keep-rule drops it (D3 applied). Reverted in `5d87f94ec`: scripts, AREA.md and the shard-asserting test expectations; the regenerated timings file is retained. The retained re-deal is re-proven by a dedicated unsharded full run (`verify-redeal-solo`) since the earlier `verify-redeal` run included the split.

## Risks

- R1: per-shard checkout guards cross-fail on sibling residue → split dropped per D5, reported to door.
- R2: ambient host load inflates runs → keep-rule compares same-host same-run walls; load recorded per run.
- R3: medians mix load regimes (logs ran at loadavg ~3-60) → stated as the dealing basis per brief; the keep-rule, not the medians, decides.
