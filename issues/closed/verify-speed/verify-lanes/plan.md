# Plan: verify-lanes

Direct synthesis (`debate: no`). Brief/design agree; no conflicts. Live core has 131 members (brief's ~130 is historical per the brief itself); membership is derived from the implementation base, never from brief counts.

## Read first

- `package.json` (`framework:verify*` scripts; core is one `--sequential` list today)
- `.claude/hooks/tests/verify-aliases.test.ts` (base-closure test, sequential reporting fixture, traversal test, guard-wrapper test)
- `.claude/workflow/scripts/contracts-verify.ts` (`reachableScriptNames`, `collectFrameworkVerifyEvidence`)
- `.claude/workflow/scripts/run-test-changed.ts` (`isCompositionAlias`, `leafScriptNames`)
- `.claude/hooks/AREA.md`, `docs/reference-index.md`
- Lessons: `--isolate` selftest is authoritative (2026-09-26); `bun test` paths need `./` (2026-09-13); surgical checksum update on drifted base (2026-09-26); rerun quoted greps verbatim (2026-09-28); zombie-stall `ps` check before blaming the leaf (2026-10-08).

## Needed interfaces (must keep working, unchanged)

- `reachableScriptNames` follows `bun run` tokens and skips flags: reaches all core scripts through the new parallel-over-sequential shape.
- `isCompositionAlias` (test-local copy and `run-test-changed.ts` copy): `framework:verify:rest` must satisfy it (pure `bun run` segments) so `effectiveSteps` and test-changed selection treat it as composition.
- `leafScriptNames`: rest is filtered as a composition alias, so no `test-changed-ownership.json` entry is needed.
- `collectFrameworkVerifyEvidence`: evidence closure unchanged.
- `framework:verify` guard-wrapper text: unchanged (existing test pins it).

## Decisions

- D1: `framework:verify:rest` = implementation-base core member list minus the four heavies, same order, derived at implement time.
- D2: Literal shapes from the design: core is `bun run --parallel --no-exit-on-error test:render-satellite test:variant-review test:cf-workers-deploy test:audit-satellite-network framework:verify:rest`; rest is `bun run --sequential --no-exit-on-error` plus the D1 list. `framework:verify` and `framework:verify:fast` untouched.
- D3: Criteria 1-3 are proven in `verify-aliases.test.ts` under `hooks:selftest`. Criterion 2 uses a fixture parallel-over-sequential run (mirroring the existing sequential fixture), not the live suite.
- D4: The each-once assertion counts within the current core closure (future additions allowed); drop-protection stays with the existing base-closure test.
- D5: A lane is the `reachableScriptNames` closure of each of the five lane roots. Each script name appears in exactly one lane closure; the four heavies are asserted as direct tokens of the core body.
- D6: Emdash is two scripts: `test:emdash-kit` (install `&&` unit compound, body unchanged) plus `test:e2e:emdash-kit`, both in rest in today's relative order. Adjacency is not pinned.
- D7: The overlap list is a static report artifact, not a gate. Fixed paths only (exclude `mkdtemp`/`os.tmpdir`/pid-suffixed scratch). Method: per lane, expand reachable leaf scripts, sweep each script body and its directly-invoked files for write indicators (`--output`, `outDir`, `.temp/`, `.e2e-evidence`, `writeFile`/`mkdir` targets, `>` redirects), list per lane, show disjoint.
- D8: `checksums.json` is updated surgically (`tests/verify-aliases.test.ts` entry only, via the exported `generateChecksum`) after the final test edit.
- D9: Criterion 4 is one continuous `bun run framework:verify` on the final leaf head, recorded beside the ~31-minute baseline with no pass/fail ceiling. Near-baseline is reported as speed not met. Never retried for a better number.
- D10: Red-run rule: a failure with cause in the leaf diff is fixed in that suite, never by re-sequencing lanes; a red with no cause in the diff gets a base reproduction per the implement protocol; a beside-only failure is fixed in that suite per criterion 5.
- D11: Pile-rules rebase: if `verify-pile-rules` landed first, its four removed names stay out of rest and the lane assertions sit beside its coverage assertion; otherwise membership comes from the unlanded base.
- D12: Report artifacts live under `<leaf>/implementation/` in the registered checkout (raw log, ranking, overlap list; run record folded into `report.md`), never in the worktree `issues/` tree.

## Checklist by wave

### Wave 1 (tests first for red, then lanes for green)

- U1 alias tests. Owns: `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/hooks/checksums.json` (one entry, D8). Shared test resource: none (mkdtemp fixtures). Lands first: none. Covers the test side of C1, C2, C3: lane-union-equals-core plus each-once assertion (D4, D5), heavy-suites-direct assertion, parallel failure-reporting fixture (two lanes, failing middle script each; both names shown, post-failure scripts ran, exit non-zero), emdash same-lane order assertion (D6). Fail-first evidence: tests red on the unlaned core, then the concrete break (add a `test:render-satellite` token into rest so it sits in two lanes, see red, restore).
- U2 lane split. Owns: `package.json` (`framework:verify:core` rewrite, new `framework:verify:rest`). Shared test resource: none. Lands first: none (sequenced after U1's red inside the wave). Covers the code side of C1, C3 per D1/D2.

### Wave 2

- U3 overlap list. Owns: `<leaf>/implementation/overlap.md`. Shared test resource: none (static inspection). Lands first: U2 (needs final lane membership). Covers C5 list half per D7; starts from the design's known hazards (audit fixed `.temp` root, variant-review unique `outDir`, mojibake read-only).

### Wave 3 (alone; the machine is the shared resource)

- U4 live whole run. Owns: `<leaf>/implementation/full-verify.log`, `<leaf>/implementation/per-script-times.md`, draft run record returned to A for `report.md`. Shared test resource: machine load (runs alone; no other unit runs during it). Lands first: U1, U2. Covers C4 per D9 plus the C5 beside-only half per D10.

No agent or human doc changes: the two `.claude/skills/AREA.md` lines naming `framework:verify:core` as the wiring point stay true transitively through `framework:verify:rest`.

## Verification (criterion to proof)

- C1 lane union, each-once, heavies direct. Proof: `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`. Catches: dropped/duplicated/misplaced script. Size: minutes. Rerun when `package.json` scripts or the test change.
- C2 parallel failure reporting. Proof: same file (parallel fixture test). Catches: swallowed failure name, skipped post-failure script, zero exit. Size: seconds. Rerun on the same trigger.
- C3 emdash one lane, order. Proof: same file (emdash assertion). Catches: split or reordered emdash scripts. Size: seconds. Rerun on the same trigger.
- C4 recorded full run. Proof: one `bun run framework:verify` on the leaf head; report holds wall time, each lane's time, per-script `Done in` times sorted slowest first, host load (`uptime` load average plus `pgrep -c -f` harness count with the pattern recorded, at start and end), `git rev-parse HEAD`, `bun --version`, exit status kept before any pipeline, beside the ~31-minute baseline; raw log and ranking stored per D12. Catches: speed not met, lane-interaction failure. Size: minutes (~10-31). Rerun trigger: any lane-membership or suite-behavior change after the recorded run; the record is evidence on the final head, not a gate.
- C5 overlap plus fix-in-suite. Proof: `overlap.md` disjointness plus a green C4 run. Catches: shared-write collision. Analysis size: minutes. Rerun when lane membership changes or a beside-only failure appears.

Final sweep: every `checks` command from `akrogon config` (`parity`, `contracts`, `test`, `test_changed`, `selftest`). No `merge_checks` added; the C4 whole run is the brief-named whole run.

Restart boundaries: the C4 run is atomic with no resume. An interrupted run is discarded and restarted from the front; the recorded run is one continuous invocation. On a stall, check `ps` for a Z-state `bun` child (zombie-stall lesson) before blaming the leaf, SIGTERM the test pid, restart whole.

## Credentials and limits

Design names no credential variables and `akrogon status verify-lanes` shows no `Missing:` lines: no human-only blockers.

Open limitation: the overlap list is a point-in-time static enumeration, not an enforced gate, so a later suite adding a shared write is not caught automatically; the timing evidence is a single sample under uncontrolled load.

## Implementation notes (2026-10-08, check.fix F1/F2)

- F1 replacement run: the first live run's terminal exit status was never captured (backgrounded without a status sidecar), so C4 evidence was incomplete. The replacement run keeps `$?` in a sidecar file immediately after a foreground whole invocation, with wrapper-recorded start/end epoch timestamps, launcher plus nested runtime versions, and load/agent counts; the first sample is retained separately as incomplete evidence. This completes evidence, it does not retry for a better number (D9).
- F2 full inventory: the overlap list now derives from all 139 core leaf scripts via `leafScriptNames`, resolving every invoked ref (0 missing) and sweeping each for write indicators plus a repo-wide `.temp` safety net; per-root precise writer greps decide the comparison. Grouping descendants under a fixed root is sufficient; unique scratch, unreached code, and non-writes are excluded with reasons.
