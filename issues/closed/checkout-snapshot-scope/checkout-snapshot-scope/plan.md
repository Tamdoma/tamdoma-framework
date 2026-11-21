# Plan: checkout-snapshot-scope

Remove the per-case whole-checkout `git status --porcelain --ignored` snapshot and assertion from the three hook test files. Leak refusal stays with the suite guard `run-with-checkout-guard.ts`, which is not touched (design contract, locked).

## Decisions

- **D1** `driver-failure-mode.test.ts`: delete `gitStatus`, `expectNoNewEntries`, all five `statusBefore`/`expectNoNewEntries` call sites (two recorder cases, `run-batch-lane-trace`, two `run-effort-guard-live` cases), the two helper comments, and the header bullet `Every case asserts git status --porcelain --ignored is unchanged`. `execFileSync` and `repoRoot` stay: `execFileSync` still serves `prepareRecorder`'s git add/commit/restore inside the private linked repo, and `repoRoot` is still the `cwd` of the two `run-effort-guard-live` spawns.
- **D2** `recorder-proof-isolation.test.ts`: delete `gitStatus`, `expectNoNewEntries`, its comment, `statusBefore` and the trailing call. `execFileSync`, `repoRoot` stay (linked-repo commits; `repoRoot` feeds `DRIVER_REL` scripts' `cwd` — verify `repoRoot` usage at edit; delete it too if nothing else reads it).
- **D3** `capture-failure-mode.test.ts`: delete `gitWatch` and `gitStatus` (`worktreeDirty` runs `git status --porcelain` inline and is the driver's product read — locked residual, stays). In `runCapturePair`, `watch` becomes optional: `expectNoNew` runs only when `options.watch` (a caller-passed `dirWatch`) exists; `drainPending` stays unconditional in the nested finally. Keep `EntryWatch`, `expectNoNew`, `dirWatch`, `PairOptions.statusBefore` (the `dirWatch` witnesses use them). Update the `PairOptions.watch` comment (no default any more), the `EntryWatch` shared-check comment (witness-private dirs only), and the header lines claiming the checkout must not gain an entry. The `runCapturePair` finally comment changes to describe conditional check + unconditional drain.
- **D4** Proof writer harness (evidence, not committed): a throwaway `sh -c` loop beside the run creates root-level paths and holds them all to the run's end. Determinism: untracked `zz-foreign-write-css-<n>.probe` every 0.25 s (each its own `??` line) plus ignored namespaces `.temp/probe-css/`, `.spec/probe-css/`, `__pycache__/probe-css/` (each root dir its own `!!` line). `.env.*.local` is refused to seats by the env-file rule — ignored coverage uses the ignored directories instead; `.spec/` was verified to list as `!! .spec/` (design note about collapse applies only to nested paths inside an already-listed dir). For criterion 2 the writer creates only ignored paths (`.temp/`, `.spec/`) so `worktreeDirty`/`createReplayConsumer` (`git status --porcelain` without `--ignored`) stay clean and the asserted branch does not flip. Writers are killed and all planted paths removed after each run (`rm` only the planted names; `.temp`, `.spec`, `__pycache__` did not exist in this worktree before planting).
- **D5** (answers the design's `Open for the plan:`) `gitStatus` has no other caller in any of the three files, so it is deleted in all three. Verified by grep: `gitStatus`/`expectNoNewEntries`/`gitWatch` appear nowhere outside these files; after the edits, a grep over `.claude/` for the three identifiers must return nothing (verification V6).
- **D6** No new tests: the leaf removes assertions; the files run under the writer are themselves the negative control, matching the standing-design reading. The single commit is a test-file change and carries `Test-Change:` trailers citing each touched file on its own line (lesson 2026-10-24).

## Read-first paths

- `.claude/hooks/tests/driver-failure-mode.test.ts` — owned; removal sites listed in D1.
- `.claude/hooks/tests/recorder-proof-isolation.test.ts` — owned; D2.
- `.claude/hooks/tests/capture-failure-mode.test.ts` — owned; D3.
- `.claude/hooks/scripts/run-with-checkout-guard.ts` — the suite guard that keeps the leak property; read-only reference.
- `.claude/hooks/tests/run-with-checkout-guard.test.ts` — criterion-4 proof target; not edited.
- `.claude/hooks/AREA.md`, `docs/reference-index.md` — grounding.
- `learnings/LESSONS.md` — applied: `bun test` paths need `./` (2026-09-13); multi-file `bun test` shares one process (2026-09-26, 2026-10-17) → criterion-3 quiet-tree proof reuses the two writer-run commands rather than a new three-file invocation; `Test-Change` trailers one per line (2026-10-24); leaf artifacts live in the checkout's `issues/` tree (2026-09-13).

## Needed interfaces

None new or changed. `EntryWatch`/`expectNoNew`/`dirWatch` stay exported-to-file for the two witness tests; `PairOptions.watch` becomes the only watch source.

## Waves

Every unit owns disjoint paths but shares one test resource — the worktree checkout itself (proof writers write into it). Waves order by that resource.

### Wave 1 — U1 edits + U2 base-writer proofs

- **U1** removes the assertions in all three files (D1, D2, D3), answers `repoRoot` usage in recorder file, updates stale comments. Owns: the three `.test.ts` files.
- **U2** runs the criterion-1 and criterion-2 base proofs on the pre-edit tree (writer beside `bun test`) and records outputs. Owns: nothing; evidence only.

Ordering: U2's base proofs run before or during U1's edits (they must observe the unmodified files — the base HEAD tree). A serial-solo A already captured U2's evidence during planning (below), so wave 1 is effectively U1 alone.

### Wave 2 — U3 head proofs + commit + report

- **U3** runs all head proofs (c1, c2 under the writer; c3 quiet tree; c4 guard test), commits the three files with `Test-Change:` trailers, writes `implementation/report.md`. Depends on U1.

Run is serial-solo in substance: U2's writer and U1's edits cannot overlap safely at head, so do not parallelize.

## Checklist

| # | Action | File | Criterion |
|---|--------|------|-----------|
| C1 | Delete snapshot machinery + call sites + header bullet | `driver-failure-mode.test.ts` | 1,3 |
| C2 | Delete snapshot machinery + call site | `recorder-proof-isolation.test.ts` | 1,3 |
| C3 | Remove `gitWatch`/`gitStatus`, make `watch` optional, fix comments | `capture-failure-mode.test.ts` | 2,3 |
| C4 | Head-run proofs under writer (V1, V2) and quiet-tree (V3, V4) | the three files | 1,2,3 |
| C5 | Guard test unchanged-green (V5) | `run-with-checkout-guard.test.ts` | 4 |
| C6 | Commit with `Test-Change:` trailers; report lists removed vs kept checks | leaf branch | 3 |

Docs: no agent or human doc is affected — the snapshot helpers are test-internal; `git status --porcelain --ignored` and `expectNoNewEntries`/`gitWatch` have no outside references (grep-verified).

## Verification

Writer commands (quote verbatim in the report):

```sh
# W1 (criterion 1): untracked + ignored, every 0.25 s, held to end of run
sh -c 'sleep 1; n=0; while :; do n=$((n+1)); touch "zz-foreign-write-css-$n.probe"; mkdir -p .temp/probe-css .spec/probe-css __pycache__/probe-css; touch .temp/probe-css/held .spec/probe-css/held __pycache__/probe-css/held; sleep 0.25; done'

# W2 (criterion 2): ignored only, held to end of run
sh -c 'sleep 1; mkdir -p .temp/probe-css .spec/probe-css; touch .temp/probe-css/held .spec/probe-css/held; sleep 600'
```

Kill the writer after each run, then `rm -f zz-foreign-write-css-*.probe; rm -rf .temp .spec __pycache__` (only planted names; all absent pre-plant — confirmed `git status` clean at 2026-11-20).

| V | Proves | Command | Expected |
|---|--------|---------|----------|
| V1 | Criterion 1 | `akrogon run-check --name c1-driver-recorder-head -- bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts` beside W1 | All 6 pass at head |
| V1b | Criterion 1 (base) | same beside W1 at base | DONE at planning: `check c1-base-v2: 1` — all 6 failed, messages named planted `??`/`!!` paths (log `check-c1-base-v2-1795200914745-2311008.log`) |
| V2 | Criterion 2 | `akrogon run-check --name c2-capture-head -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` beside W2 | All 3 pass at head |
| V2b | Criterion 2 (base) | same beside W2 at base | DONE at planning: `check c2-capture-base: 1` — main case failed `gained entries: !! .spec/ !! .temp/` (log `check-c2-capture-base-1795200928353-2476282.log`) |
| V3 | Criterion 3 (driver+recorder quiet) | `akrogon run-check --name c3-driver-recorder-head-quiet -- bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts` | All pass, quiet tree |
| V4 | Criterion 3 (capture quiet) + no leaked `cfm-*`/`cfmw-*` roots under TMPDIR | `akrogon run-check --name c3-capture-head-quiet -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` | All pass; `ls /tmp/cfm* 2>/dev/null` empty |
| V5 | Criterion 4 | `akrogon run-check --name c4-guard -- bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` | Pass (14 cases; guard plants tracked/untracked/.spec/ignored writes and asserts refusal) |
| V6 | D5 trace | `grep -rn "expectNoNewEntries\|gitWatch\|gitStatus" .claude/` at head | No matches |

Sizes: driver+recorder ~25 s, capture ~9 s, guard ~1 s — all seconds. Rerun triggers: any edit to the three files (V1–V4), any edit to `run-with-checkout-guard.ts`/`checkout-guard-shared.ts` (V5). No model or outside stage; nothing to record-and-replay.

## Criterion-condition trace

| Decision | Reachable condition | Case / traced reason |
|----------|--------------------|----------------------|
| D3 `watch` optional | `drainPending` must still run unconditionally | Kept: drain stays in nested `finally`, V4's leaked-`cfm-*` check + the two witness tests prove it |
| D3 | `expectNoNew` must not run when `watch` absent | V2 head pass under W2 is the green; V2b base failure under identical writer is the before/after pair |
| D1/D2 | removals must not break other assertions | V3/V4 quiet-tree runs keep every other property green; V1/V2 head under writer proves foreign writes no longer fail |
| D4 writer timing | planted paths must post-date run start and survive to end | `sleep 1` before first write; all paths held until after `bun test` exits (verified at planning runs) |
| D4 ignored form | ignored probes must each be a root-level `!!` line | `.temp/`, `.spec/`, `__pycache__/` are distinct root ignored dirs; verified `!!` lines appear (V1b, V2b) |
| D4 capture branch | writer must not flip `worktreeDirty`/consumer refusal | W2 creates ignored-only; base run asserted the non-dirty branch and failed only on the snapshot (V2b) |
| Residual (locked) | `runCapturePair` `worktreeDirty`/`createReplayConsumer` keep reading without `--ignored` | Product reads stay untouched; W2 is ignored-only by construction |

## Environment / grants / blockers

No env vars required (`env: []`, `env_names: []`; `akrogon status` lists no `Missing:` lines). No grants: local `bun test` + `git` only. No paid or live launches. No blockers.

Setup needed before runs: `bun install --frozen-lockfile --backend=copyfile` (done at planning). Environment note: `akrogon run-check` once failed `ENOENT` on its capture parent `/var/tmp/akr-1000/6855/18240081`; recreating the dir fixed it. If it recurs, `mkdir -p` that parent — it is akrogon-local, not a leaf defect.

## Notes for review

- The `run-batch-lane-trace` and recorder drivers' own dirty-worktree refusals read `git status` inside the private linked repos, so foreign checkout writes never tripped them — the false failure was always the per-case snapshot (confirmed: all 6 base cases failed only on the snapshot line).
- Design/brief agree; nothing to flag.
