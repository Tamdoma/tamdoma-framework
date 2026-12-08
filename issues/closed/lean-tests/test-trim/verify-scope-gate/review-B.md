# Review B — 2026-12-07

Verdict: **fix**. Five B-owned Fixes. No operator actions or handoff to A.

Base: `f0e4ef934eaa5d09425ffe565c98285b8d25973a`.
Reviewed head: `e66aa4522f66a8172a75dec925006768ed5f16d8`.
Worktree: `/home/ivan/.akrogon/worktrees/framework/verify-scope-gate`.

Read the installed check-issue skill and its ponytail, lifecycle and lesson references, the leaf brief, design, readiness and implementation report. There is no `plan.md` in this leaf. The report identifies the authorized c-framework route that implemented directly from brief/design. Reviewed its implementation notes against those contracts. `akrogon config` says `implement: inline`, so B is the sole reviewer. No peer review was read. No code was changed or committed.

## Verification

- The committed-head leaf receipt `22eb098f-d02b-4e5f-aafb-9f27fbb8697a` in the registered checkout's `issues/verify-runs.jsonl` has setup 0 and cheap exit 0 on the reviewed head. Read its kept cheap log. No required check is known-red, blocked or missing. No full merge suite was run.
- Ran the current staged-runner test file after the configured locked setup. `check review-scope-cases: 0 implementation/check-review-scope-cases-1796657154169-3586541.log`: **26 pass, 0 fail**, 3.48 s, slowest case 599 ms. This supplies a kept current green run where the report's green-test claim had no dedicated green log citation.
- `check review-scope-probes: 0 implementation/check-review-scope-probes-1796657239692-3597991.log`: focused scratch decisions for F2/F3 and a real staged scratch execution for F4. Exit 0 means the diagnostic completed, not that those behaviors were correct.
- `check review-scope-edges: 0 implementation/check-review-scope-edges-1796657271391-3599243.log`: live-source closure trace for F1 and a temporary deliberate break of literal-path scanning for F5. The spawn case incorrectly stays green under that break.
- `check review-live-emdash-closure: 0 implementation/check-review-live-emdash-closure-1796657285990-3599824.log`: all 34 current EmDash test seeds still omit both external gate scripts from their closure. Two separate dynamic-import notes currently retain this whole lane. This review does not claim that the current real-tree EmDash lane would actually skip.
- Read these logs back with `akrogon log`. Scratch trees and the temporary mutated copy were created under the run's `os.tmpdir()` and removed in `finally`. No paid session, live service, build, boot or browser operation ran.
- The first `LIVE_LITERAL_EDGE` row in the probes log incorrectly says `targetExists:false` because that diagnostic used Node's default subprocess output buffer for the repository-wide listing. Discard that row. The subsequent edges log explicitly raises the buffer and establishes `targetExists:true`, `reached:false`, `notes:[]` on the same live source.

## Fixes

### F1 — Literal parent-relative spawn/read paths disappear without an unresolved result

Location: `.claude/hooks/scripts/verify-scope-gate.ts:242-244` and its string-literal traversal.

Actual source: the current core lane `test:lane-emdash` runs `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`. Its line 8 derives `../../../dev-build-astro/scripts/verify-sitemap.js` with `new URL(..., import.meta.url)` and `runGate` passes that resolved path to `spawnSync`. `conversion-dist-root.test.ts:10` does the same for `verify-404.js`. These are real cross-skill spawned-script edges, not hypothetical inputs.

Trace: `addLiteralTail` returns whenever a literal contains a `..` segment. The corrected live-source probe starts the actual `scanClosures` at the sitemap test and reports the tracked target exists, is absent from the returned set, and produces no unresolved note. The full EmDash seed scan confirms both targets remain absent. The same issue affects parent-relative file reads.

Consequence today: the dependency record omits the very cross-skill command edges this leaf is meant to measure, without recording that the scan is incomplete. Brief criteria 1 and 3 require those edges to be followed or unresolved to produce run-all. Incidental unrelated dynamic-import notes on the current EmDash lane do not supply the missing closure or unresolved diagnosis for these literal edges.

Repair ownership: **B**, product behavior. Resolve literal paths according to their actual relative-path form, or report an unresolved edge rather than silently dropping it. Prove with the existing runner on a small cross-area literal spawn/read case and a deliberate break.

### F2 — Area files are added after scanning, so their outgoing closure is never followed

Location: `.claude/hooks/scripts/verify-scope-gate.ts:507-539`.

Criterion source: brief criterion 1 requires the lane set to include test files, every tracked file under its area folders, **their TS import closure**, and the literal spawn/read edges followed the same way. The implementation seeds only test files and runner entries. It unions other area files into the set after `scanClosures` has finished. The comment at lines 507-512 explicitly omits this part of the required scan.

Reproduction: the kept `AREA_CLOSURE` scratch run has a trivial alpha test, an alpha area script importing `../../external/helper`, and a separate beta test. The diff changes only the tracked external helper. The gate returns `wouldSkip:[test:lane-alpha,test:lane-beta]` and lists the helper as unplaced. Alpha's area script and its outgoing import are a criterion-1 input, but only the script itself is included.

Consequence today: area dependency changes produce a clean would-skip record where criterion 1 requires the reaching area to be retained. This blocks by the named criterion, independently of whether that particular area script is exercised by its test fixture.

Repair ownership: **B**, product behavior. Include the required area files in the closure inputs and record the resulting real-tree cost under criterion 8. No locked contract change is needed.

### F3 — An unresolved scan still emits clean would-skip lanes

Location: `.claude/hooks/scripts/verify-scope-gate.ts:542-568`.

Criterion source: brief criterion 3 says anything the gate cannot resolve prints `run all` with reason `unresolved`, never a clean skip. The design repeats “anything unresolved is run-all.” The report's per-lane interpretation changes this required observable behavior by requiring a changed path already in an unresolved lane's known set.

Reproduction: the kept `UNRESOLVED_OTHER_CHANGE` scratch run has a nonliteral dynamic import in beta and a diff to an external data file. It records that unresolved import but returns `runAllReason:null` and `wouldSkip:[test:lane-alpha]`. Its own unresolved note therefore coexists with a clean skip instead of the required run-all result.

Consequence today: these lands produce measurement records contrary to the required conservative fallback. This is a concrete criterion-3 outcome, not disagreement about how useful the log is. The current test covers only a change inside the already-known unresolved lane, so it does not catch this outcome.

Repair ownership: **B**, product behavior conforming to the existing brief/design. Apply the required unresolved fallback without changing the locked contract, then prove this scenario with the existing machinery.

### F4 — A killed would-skip lane is recorded as passing when another lane has a normal failure

Locations: `.claude/hooks/scripts/run-verify-stages.ts:132,343-346` and `.claude/hooks/scripts/verify-scope-gate.ts:710`.

Actual source: jobs mode runs each lane through `spawnLane`; Bun reports a test process killed by SIGKILL as `error: script "<lane>" was terminated by signal SIGKILL (Forced quit)`, and the staged runner emits `verify-lane <lane> signal=SIGKILL`. Both lines are outside `GATE_TAP`. This is the runtime path for a killed lane, including an OS kill. Criterion 5 also explicitly requires unattributable lands to be excluded.

Reproduction: the kept staged scratch run uses `TAMDOMA_VERIFY_JOBS=2`, changes alpha, makes alpha fail an ordinary assertion, and has beta signal its own process. It produces these contradictory facts:

```text
verify-lane test:lane-beta signal=SIGKILL
verify-scope: record ... would_skip=[test:lane-beta] lane_exits=[test:lane-beta:0] ... attributable=true wrong_skip=false ...
```

Trace: alpha populates `failedLanes`, which alone makes the whole run attributable. Beta's missing attribution defaults to exit 0 in the record. The real beta outcome is already available in the staged runner but is not used.

Consequence today: a failed would-skip lane is recorded as a clean attributable measurement, contaminating the 50-land evidence. This directly violates brief criterion 5. The current tests cover ordinary failures and a wholly unattributed run, but not a partially attributed run.

Repair ownership: **B**, product behavior. Account for all lane failures/signals before treating missing exit evidence as success, using the existing execution outcomes where available. Keep verify's exit and scanner output unchanged. Prove this mixed-failure case with the existing runner.

### F5 — The required spawned-script proof never exercises a spawned-script edge

Location: `.claude/hooks/tests/verify-aliases.test.ts:208-220,359-368` and the report's criterion-3/7 proof claims.

Criterion source: brief criterion 3 requires a change reached **only** by a spawned-script path to retain its lane, and criterion 7 requires that case to turn red under a plant. The canonical alpha test never invokes `run-fixtures.ts`. The supposed spawned target sits under alpha's own area folder, so ordinary folder membership retains alpha even with all literal-edge scanning removed.

Evidence: in a temporary copy, replaced the body of `addLiteralTail` with an immediate return, leaving folder membership and import scanning intact. Ran the existing spawn case unchanged. The kept edges log reports `SPAWN_EDGE_DISABLED_STATUS 0`, **1 pass, 0 fail**. This deliberate break removes spawned-script path discovery while the claimed proof remains green. The earlier red-before log fails this case on the absent beta would-skip print, not on discovery of alpha's spawned dependency.

Consequence today: no accepted test or recorded run proves the criterion-3 spawn-only outcome. The implementation report's explanation that gate absence and each named wrong behavior coincide is contradicted by this green result on the broken scanner.

Repair ownership: **B**, proof correction. Source is the brief's explicit spawn-only outcome. Correct the existing scratch fixture so alpha really spawns a literal target outside its area and imports, change only that target, and show that the corrected case fails with literal spawn-edge discovery disabled and passes without the break. Preserve the existing cases. Cite this criterion and the old-green-on-broken evidence in the required `Test-Change:` trailer.

## Documentation and trailer audit

Opened the changed behavior's documentation at `.claude/hooks/AREA.md`, its reference-index entry, the current package scripts, `verify-lanes.ts`, and `rerun-named-failures.ts`'s title ownership and #1015 handling. The added documentation accurately describes a log-only gate that skips nothing. It does not excuse F1-F5.

One repository-root Python command listed the AREA's literal path references and existence. The newly named runner and gate exist. All static existing pointers resolve, including the initially abbreviated `typed-entry.ts` under `userprompt/`, `validate-orchestrator-work.ts` under `validation/`, and `harness/run-hook.ts` under `tests/`. `.spec/...`, `<module>.test.ts`, and a site's `src/data/` are runtime locations or patterns, not missing repository files. No dead-pointer Fix.

`Test-Change:` trailers in base..HEAD:

- Commit `49df1082c7` carries the one trailer below. Product commit `e66aa4522f` carries none.

```text
Test-Change: .claude/hooks/tests/verify-aliases.test.ts adds the scope-gate cases; no existing expectation changed
```

The trailer covers the sole modified test path under the installed `src/test-files.ts` rules. The diff adds cases without changing earlier assertions or fixtures, so no old-expectation source is needed. No new named test file and no test deletion exists. The new-file justification rule does not apply. F5 concerns what the added proof establishes, not trailer syntax.

No lesson line was removed. No Nits remain. All five Fixes use existing local proof machinery and are B-owned. Request `check.repair` with verdict `fix`.

## check.repair — 2026-12-07

Outcome: **ready**. F1-F5 repaired. Initial reviewed head remains `e66aa4522f66a8172a75dec925006768ed5f16d8`; repaired head is `2da8bf46b1573b3a8d3dca7b0e70625f382db257`. No rebase or merge exit occurred. No operator actions, handoff to A, or remaining Nits.

| Finding | Commit | Repair |
| --- | --- | --- |
| F1 | `561bf3d605` | Resolve literal parent segments relative to the source file. Missing parent-relative targets produce an unresolved note. Both real EmDash spawn targets now appear in their closure. |
| F2 | `5ec862d308` | Seed the closure with every tracked area file before traversal. Remove the separate post-scan folder union. An external import reached only from an area script now retains alpha. |
| F3 | `a6a03a7bc1` | Any unresolved scan produces run-all with no would-skip lanes. Remove the per-lane exception. |
| F4 | `2da8bf46b1` | Feed actual failed/signaled jobs-mode outcomes into the existing attribution scanner without printing synthetic lines. Require that recorded exit failures have no unplaced attribution. A killed would-skip lane now records a nonzero exit and `wrong_skip=true` in both modes. |
| F5 | `c52a8bf6d6` | Correct the existing canonical fixture to actually spawn `.claude/skills/shared-lib/run-fixtures.ts`, outside alpha's area and import closure. Keep all 26 tests and all existing assertions. |

Each behavior Fix has its own commit. F1-F4 each pair a product repair with my own recorded reproduction, so this visit's `--pairs` count is **4**. F5 changes only proof and adds no pair. No new test file was added, and no existing case was removed, skipped, filtered or weakened.

### Red/green records

These commands ran from the leaf worktree. `repair-setup` first ran the configured `flock ... bun install --frozen-lockfile --backend=copyfile`, exit 0. For F1-F4 the product was still the original reviewed head when each reproduction went red. Only the unrelated F5 fixture correction was pending then. Each command is `akrogon run-check --name <label> -- bun <leaf>/implementation/prove-fN.ts`, with the exact source preserved beside the logs.

| Finding | Red record, exit 1 | Green record, exit 0 |
| --- | --- | --- |
| F1 | `implementation/check-f1-red-1796657628268-3622164.log` | `implementation/check-f1-green-1796657660434-3624938.log` |
| F2 | `implementation/check-f2-red-1796657628244-3622165.log` | `implementation/check-f2-green-1796657676810-3625693.log` |
| F3 | `implementation/check-f3-red-1796657628251-3622168.log` | `implementation/check-f3-green-1796657697295-3626526.log` |
| F4 | `implementation/check-f4-red-1796657628357-3622167.log` | `implementation/check-f4-green-1796657730780-3628112.log` |

F1's source is the actual EmDash sitemap/404 tests, scanned against the complete tracked-file listing. F2/F3 prove the exact brief outcomes named in their findings using the existing gate on small Git fixtures. F4 uses the existing staged runner on the mixed normal-failure/SIGKILL scenario. The shared `scope-proof-fixture.ts` creates and removes each scratch tree in `finally`. These are kept recorded reproductions, not additions to the recurring suite.

F5 correction source: brief criteria 3 and 7. Old value: an unspawned target under alpha's own area. New value: a real literal spawn to a different area, with the spawn status asserted. `prove-spawn-plant.ts` copies the runner/test into a temporary tree and deliberately disables `addLiteralTail`. It runs the whole test file, with no filter, and removes the copy in `finally`:

- `check f5-old-plant: 1 implementation/check-f5-old-plant-1796657543829-3616266.log`: 25 pass, 1 fail. The old spawn case passes on the broken scanner. The independent file-read case correctly fails.
- `check f5-corrected-plant: 1 implementation/check-f5-corrected-plant-1796657561813-3618593.log`: 24 pass, 2 fail. The corrected spawn case and file-read case both fail on that same break, with all 26 cases still running.
- `check f5-green: 0 implementation/check-f5-green-1796657631482-3622166.log`: the corrected test file without the break has 26 pass, 0 fail.
- `check repair-spawn-plant-final: 1 implementation/check-repair-spawn-plant-final-1796657896327-3638689.log`: repeated the same deliberate break on the final product inputs. The same two cases fail, all other cases pass, and all 26 run. The temporary mutation never changed a branch file.

The F5 commit's final trailer cites the exact modified path, brief criteria 3/7, the old-green-on-broken evidence and the reason for correcting the fixture. The four product commits modify no test path and require no trailer. No other test or fixture expectation changed.

### Final current-head verification

- `check repair-cases-final: 0 implementation/check-repair-cases-final-1796657764485-3629312.log`: `bun test --timeout=10000 ./.claude/hooks/tests/verify-aliases.test.ts`, **26 pass, 0 fail**, 3.55 seconds total, slowest case 606 ms. This reruns the criterion-2 through criterion-7 suite after the latest product and fixture edits.
- `check repair-proofs-final: 0 implementation/check-repair-proofs-final-1796657865651-3634651.log`: replayed all four `prove-fN.ts` programs on the final head. Both actual spawn dependencies are reached, the area-script dependency retains alpha, an unrelated change with an unresolved import produces run-all, and SIGKILL records a failed would-skip lane in jobs and plain modes. The printed scratch decision/record lines are kept in that log.
- `check repair-tree-cost: 0 implementation/check-repair-tree-cost-1796657824811-3632469.log`: `measure-tree-cost.ts` uses a private shared Git clone/index and read-only links to the current tracked content. A scratch-only unplaced JSON change bypasses covered-root/empty-diff shortcuts. The full gate scans the **54,413-file** tree in **4.441869597 seconds**, with 107 unresolved notes, `reason=unresolved`, and no would-skip lanes. No core lane is run for this measurement. Criterion 8 has no threshold. The required global fallback means the current real-tree scans report run-all until those notes are resolved by later authorized work.
- `akrogon verify` on committed head `2da8bf46b1573b3a8d3dca7b0e70625f382db257`: **green**, run `00886302-f72e-4a24-a005-1872099d422d`. Setup exit 0: `implementation/check-setup-1796657838303-3633056.log`. Cheap exit 0: `implementation/check-cheap-1796657847409-3633056.log`. Types, lint, wiring, census and the configured protection checks pass. No known-red judgment or full merge suite was needed.

Read all cited logs back with `akrogon log`. All scratch directories and mutated copies were cleaned on success and expected failure. Proof sources remain in the leaf as replayable evidence. No paid session, live service, build, boot or browser operation ran. The gate remains log-only, documentation's no-skip behavior is unchanged, and no brief/design/config/lane-list/rerun file was edited. Request merge with `--pairs 4`.

## check.repair — red merge exit, 2026-12-07

Outcome: **ready** after F6, a leaf-caused proof-fixture correction. Rejected head: `2da8bf46b1573b3a8d3dca7b0e70625f382db257`. Repaired head: `b8d94f0599718160f23b76ba79178c22307965bb`. No rebase or product-code change. This visit has **0 pairs** because the repair changes only an existing test fixture. F1-F5 remain repaired. No handoff, operator action, remaining Fix or Nit.

### Merge evidence and cause

State/prompt: `merge-exit=red`, `run=9e03f9de-801a-41d2-892f-93070321b9a8`, `top=2da8bf46b1573b3a8d3dca7b0e70625f382db257`. State supplies no `refusal`, `base`, or `base_verdict`. The recorded merge receipt has `patch_base=f0e4ef934eaa5d09425ffe565c98285b8d25973a`, attempt `e5538301-8753-4545-8001-ea1daf5dc09d`.

Read the receipt and both kept logs with `akrogon log`:

- `implementation/check-verify-1796658098883-3646027.log`: the command-owned `bun run framework:verify` run is red. Cheap passes, all lanes execute, and the sole failing title is `root-state-guard > destructive child fails both guarded public package entry points`.
- `implementation/check-verify-1796658104358-3646027.log`: the command's automatic named retry is also red, 0 pass and 1 fail. Its printed retry is `bun run hooks:selftest -t ^root-state-guard destructive child fails both guarded public package entry points$`.

Both report `Cannot find module './verify-scope-gate'` from the scratch copy of `run-verify-stages.ts`. This leaf added that runner import, and the gate imports `verify-lanes`. The existing test copied only the runner into its scratch tree, so module loading failed before the destructive child could run. That contradicts the fixture's purpose and prevents its unchanged guard assertions from being exercised. This is a leaf-caused broken fixture, not a main red or an inconsistent run. No base comparison or known-red disposition is needed.

The earlier verification missed this downstream fixture: cheap does not run this test, and the prior focused run covered `verify-aliases.test.ts`. Searched all TypeScript references to `run-verify-stages` under `.claude/`. This was the only detached scratch copy. The other staged-runner tests already invoke the real source runner.

### F6 correction and proof

Commit `b8d94f0599` changes one call in `.claude/hooks/tests/run-with-root-state-guard.test.ts`: `fs.copyFileSync` becomes `fs.symlinkSync` for the scratch staged-runner entry point. The fixture now runs the actual runner with its own imports, removing the need for a copied dependency list. The guarded scratch cwd, sandboxed consumer, destructive command, package entry points, all 33 guard tests, and every assertion stay unchanged. No case is added, removed, filtered, or weakened. The commit's `Test-Change:` trailer names this exact path and cites the rejected merge run and its missing-module output.

Recorded runs from the leaf worktree:

1. **Red on the rejected head.** `akrogon run-check --name merge-red-guard -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --timeout=10000 ./.claude/hooks/tests/run-with-root-state-guard.test.ts'`. `check merge-red-guard: 1 implementation/check-merge-red-guard-1796658204856-3816093.log`: 32 pass, 1 fail, reproducing the same missing-module error and title. The configured setup ran before this dependency-using proof.
2. **Deliberate product break on the corrected fixture.** `akrogon run-check --name merge-real-runner-plant -- bun <leaf>/implementation/plant-stage-status.ts`. `check merge-real-runner-plant: 1 implementation/check-merge-real-runner-plant-1796658370078-3833752.log`: all 33 guard cases run, 30 pass and 3 fail. The temporary break changes the runner's failure return from `outcome.status ?? 1` to `0`. The corrected destructive-child case now reaches the child and fails because the guard reports successful child termination instead of exit 3. Two existing signal/exit tests catch the same break. The script restores the runner's exact original bytes in `finally`; no product mutation is committed.
3. **Green after restoring the product.** `akrogon run-check --name merge-final-guard-and-scope -- bun test --timeout=10000 ./.claude/hooks/tests/run-with-root-state-guard.test.ts ./.claude/hooks/tests/verify-aliases.test.ts`. `check merge-final-guard-and-scope: 0 implementation/check-merge-final-guard-and-scope-1796658391944-3835456.log`: **59 pass, 0 fail**, 222 assertions, all 33 guard cases and 26 scope cases run, 13.24 seconds total. The previously failing title passes. This run uses the final committed fixture bytes.

`akrogon verify` on committed head `b8d94f0599718160f23b76ba79178c22307965bb` is **green**, run `e049ec62-a867-4cfa-9a90-f8d6344e7086`: setup exit 0 in `implementation/check-setup-1796658404696-3838878.log`, cheap exit 0 in `implementation/check-cheap-1796658413894-3838878.log`. Read the cited logs back with `akrogon log`. No full merge suite was rerun by this seat. The gate's product files, package/config/lockfiles and prior reproduction inputs are unchanged, so their earlier accepted records stand. The current 59-case run also re-proves the scope criteria after this fixture edit.

The final diff from the rejected head is exactly one test-fixture call replacement. Working tree is clean, the deliberate mutation is restored, and scratch roots are removed by the existing fixture cleanup. No documented product behavior changed. Request merge with `--pairs 0`.
