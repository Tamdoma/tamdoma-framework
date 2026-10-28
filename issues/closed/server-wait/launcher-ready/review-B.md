# Review B: launcher-ready

Date: 2026-10-27. Phase: check.review. Verdict: **fix**.

Base: `022d40cf15ac530c38067dde918be9600bbf799d`.
Reviewed head: `d3106276bd90ffcdc22ac84d2bd37f90359c0695`.
The final commit is empty. Its tree equals the reported implementation head `b542dd961`; the saved green proofs therefore cover the reviewed code. No implementation files were edited or committed during this review. Initial review performed independently.

## Fixes

### F1: Astro exit 0 does not guarantee that the returned origin listens

Location: `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts:102-110` and its byte-synced test-site copy.

Real source: run a conversion command such as `scripts/export.ts` against a project that already has an Astro dev session. `export.ts:215-219` obtains a fresh free port, calls this launcher for that project, then requests the returned origin. `fill-local.ts` has the same call shape. Neither the launcher contract nor these callers exclude an existing session.

Astro 7.3.3's installed `dist/cli/server.js:117-120` returns successfully for any existing project server, without starting the requested port. The new `await proc.exited` accepts that exit 0 and returns the requested, unused port. This contradicts brief criterion 1 and the new readiness comment at launcher lines 68-69. The initial fresh-root tests do not catch it.

Concrete run through the real fixture installer and launcher:

```text
Dev server running at http://127.0.0.1:43103 (pid 1148742)
Dev server already running at http://127.0.0.1:43103 (pid 1148742)
{"firstOrigin":"http://127.0.0.1:43103","returnedOrigin":"http://127.0.0.1:41095"}
TypeError: ECONNREFUSED
```

Evidence: `check review-b-existing-server: 1 implementation/check-review-b-existing-server-1793119557394-1148330.log`, read back with `akrogon log`. The check starts the same real kit project twice on separately allocated free ports, then fetches the second returned origin immediately. Its finally blocks stop the first server and dispose the fixture. The live source trace is retained by `check review-b-lines: 0 implementation/check-review-b-lines-1793119664459-1163820.log`.

Required outcome: a resolved launcher handle must name the server that actually listens, including this existing-project path, with a regression proof at that boundary. Do not restore startup polling.

### F2: The planned isolated-test commands select no tests

Location: `plan.md`, Done-criteria → observation commands for C1/C2 and the per-file sweep; `implementation/report.md`, Proof-command corrections.

Real source: replay the plan's exact command from this worktree:

```sh
akrogon run-check --name kit-local-dev -- bun test --isolate .claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts
```

On the installed Bun 1.4.4 this exits 1 with `The following filters did not match any test files` and runs no cases. Bun explicitly requests a `./.claude/...` path. The import command as written in the plan fails identically. Using the explicit relative path runs the import suite and reaches its real beforeAll failure instead.

Evidence, all read back with `akrogon log`:

- `check review-b-kit-planned-command: 1 implementation/check-review-b-kit-planned-command-1793119607336-1157012.log`.
- `check review-b-import-retry: 1 implementation/check-review-b-import-retry-1793119509846-1142440.log` (no tests selected).
- `check review-b-import-path: 1 implementation/check-review-b-import-path-1793119551393-1148439.log` (the actual test runs).

The saved implementation logs do contain real test runs, so this is a proof-command correction, not a claim that those runs were fabricated. However, the report records only the typecheck corrections and does not record this departure from the commands the plan names. The replayable C1/C2 proof currently fails before exercising the launcher. This hits check-issue's planned-command check and plan.synthesis's proof-command correction rule.

Required action for A: record the old and corrected commands, reason and equivalence evidence under that rule, preserving all planned files and cases. Reuse valid current runs where their actual commands and inputs can be established. No product or expectation change is needed for this finding.

## Verification and criteria

`akrogon verify` returned exit 0 and reused receipt `47b234c4-7f1d-455b-8f1d-40c289bd006e`, tree `e80291ed79b74e6c312f9f7667575280ee139948`. No merge_checks ran.

Saved implementation logs were opened with `akrogon log`:

| Evidence | Observation |
| --- | --- |
| `implementation/check-kit-local-dev-red-1793116720576-3863903.log` | Four expected failures before product edits, including immediate ECONNREFUSED and a failing start resolving instead of rejecting. |
| `implementation/check-kit-local-dev-1793118191573-587785.log` | 8 pass, including both hosts, dead-child rejection and byte parity. Current inputs. C1 still has the reachable F1 gap. |
| `implementation/check-client-acceptance-1793118856210-791037.log` | 3 pass. Localhost launcher used by both callers. SITE, process EMDASH_SITE_URL and wrangler vars derive from the same host/port by source inspection. |
| `implementation/check-end-offer-1793118781174-691101.log` | 64 pass. Overlays precede launch; the variant and both legal routes are fetched once with status 200 checks; first-visit capture remains. |
| `implementation/check-e2e-kit-1793118972878-875198.log` | 16 Playwright tests pass under Node. |
| `implementation/check-e2e-conv-1793119053883-962018.log` | 3 Playwright tests pass under Node. Both spawn shims expose exited. |
| `implementation/check-fill-local-1793118272066-598177.log` | 3 pass. |
| `implementation/check-crawl-compare-1793118389473-619115.log` | 4 pass. |
| `implementation/check-route-fidelity-1793118460702-651829.log` | 3 pass. |
| `implementation/check-emdash-tsc-1793118118649-579785.log`, `check-emdash-tsc-allowjs-1793118122728-580634.log`, `check-emdash-tsc-specs-1793118134491-583345.log` | Saved successful typecheck logs, including spine/live-probe and specs. The scoped allowJs split retains strict checking of the changed TypeScript files and resolves the documented untyped import boundaries. |
| `implementation/check-migrate-workers-tsc-1793118124307-580942.log` | Configured typecheck includes cache-proof-live.ts. |
| `implementation/check-cheap-1793118507148-678875.log` | Configured cheap checks completed; current-tree receipt accepted by verify. |

Source search retained by `check review-b-source-list: 0 implementation/check-review-b-source-list-1793119570969-1150638.log` confirms all designated startup waits and localhost launcher copies are removed. Remaining polls check content changes or other explicitly excluded behavior. Diff: 22 files, +229/-404. Fixture owners wrap rejected launches and remove their roots as designed. The timeout limitation and excluded remote deployment scripts were not expanded into review requirements.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the kit README and quickref, and `libraries/emdash-runtime-guide.md`. Their byte-copy and local-config contracts remain accurate. The new launcher readiness claim is covered by F1. No AREA.md was changed or deleted, so no changed-area path listing is applicable. No lesson claim or lesson removal occurs in the diff.

## Existing base failure

The implementation import failure has no causal connection to the deleted startup waits: it occurs in beforeAll before any launcher call. Retried the actual path invocation and compared the same isolated file on base:

- Head: `check review-b-import-path: 1 implementation/check-review-b-import-path-1793119551393-1148439.log`.
- Base: `check review-b-import-base: 1 implementation/check-review-b-import-base-1793119562100-1149511.log`.

Both completed runs report the same beforeAll assertion, write-profile expected 0 / received 2, with zero test bodies reached. The base run prints the compared base SHA. Read both logs back. Source inspection shows the caller omits write-profile's required --composition-maps argument. This is an ad-hoc planned suite rather than a configured checks failure, so no known-red verify substitution is claimed. The plan explicitly permits a named base-identical result for this sweep; it does not explain away F1.

Lifecycle intake attempted using seed-issue, routed by root akrogon.yaml to `Tamdoma/tamdoma-framework`. Both required lookups were retried once after 401 responses. Creation also failed, with no issue URL returned:

`check review-b-file-base-red: 1 implementation/check-review-b-file-base-red-1793119640679-1160262.log`.

Last operation: intake creation failed with HTTP 401 Requires authentication; search failed for both required issue-list commands.
Next: none intake not submitted; GitHub authentication is required.

## Operator actions

Authenticate the default gh identity with `gh auth login -h github.com`, then rerun `seed-issue` for the base-red isolated import test using the head/base evidence above. The seat used gh's default GitHub identity, which could not authenticate. It attempted both issue lookups twice and `gh issue create -R Tamdoma/tamdoma-framework --title 'Import integration test stops in write-profile setup' --body-file -`; GitHub returned HTTP 401. Owner: operator. No credentials were printed or env files opened. This action concerns base-red intake only and gates no done-criterion, so it is not a repair Fix or an immediate failed-phase stop.

## Test-Change trailers

Checked the changed-file rule in akrogon's `src/test-files.ts` and every trailer in base..HEAD. No existing behavioral expectation was removed or weakened. The added origin assertion and new cases are criterion proofs; startup-wait deletions and shim changes cite the binding design.

| Commit | Test-Change paths and source judgment |
| --- | --- |
| `8a50a0213` | `.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts`: adds host vars, parity, immediate readiness and dead-start cases under plan.synthesis. `.claude/skills/dev-build-emdash/test/client-acceptance.test.ts`: adds localhost origin assertion. Both citations match criteria 1/2/4/6. |
| `119c94450` | No trailer in this commit. Its matched `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` change is cited by the final empty citation commit below. Source is binding byte parity, not a changed expectation. |
| `cc16b4124` | `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts`, `content-fixture.ts`, `offer-hub-end.ts`: startup-wait deletion, rejected-start root cleanup and prelaunch overlays. Citations match design items 1/2/4. |
| `42088b8ce` | `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`, `import.test.ts`, `client-acceptance.test.ts`, `fill-local.test.ts`, `crawl-compare.test.ts`: startup waits removed and localhost launcher folded into kit. Citations match design items 2/3. The WebAuthn cast changes only typing, not runtime expectations. |
| `580fc7374` | No test-matched file changed. No trailer required. |
| `c64771547` | `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts`, `launch-recovery-live.ts`, `cache-proof-live.ts`, and `.claude/skills/admin-emdash-fleet/test/live-probe.ts`: startup waits removed under design item 2. |
| `b542dd961` | `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts`, `.claude/skills/dev-build-emdash/test/e2e.spec.ts`: Node exited shim and kit startup-wait removal. Citations match the design correction; content polling remains. |
| `d3106276b` | `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts`: byte sync under design item 3 and criterion 6. Valid source for the earlier copy change. |

Full literal trailer listing: `check review-b-context: 1 implementation/check-review-b-context-1793119476074-1117096.log`, read back with akrogon log. That inspection's exit 1 came from its final search for an unavailable skill reference path, not a test or configured check. The reference was subsequently resolved from the installed release and read successfully. Other review traces and git diff --check completed successfully.

No Nits held. No lesson files written.

## check.repair — 2026-10-27

Starting head: `d3106276bd90ffcdc22ac84d2bd37f90359c0695`. Read both initial reviews. A has no Fixes; its three Nits remain deferred. This is the first repair round for F1.

F1 repaired in two commits:

- Reproduction: `34a88ba997e4c0c27da091252122e3460fa76855`. Adds one real-start test for the same project launched on two fresh ports, the call pattern used by export.ts and fill-local.ts. Existing expectations remain unchanged.
- Product: `0669b34a9d8d35de9c3cf3124f9340527448e684`. Adds Astro's existing `--force` option to the shared launcher and byte-syncs the test-site copy. Astro now replaces an existing project server before starting with the requested port and env. The fix uses Astro's own lifecycle, adds no polling, and keeps the existing exit-code gate and failure cleanup. Both commits carry the required Test-Change trailers.

The installed Astro 7.3.3 `background` implementation already handles `flags.force` by stopping the existing server, then launching and awaiting its replacement. No runner, helper, dependency or locked decision was changed. The launcher copies remain identical. The whole leaf still deletes more than it adds: +251/-404.

Red before product edit, then green with the fix, using the same reproduction command:

```sh
bun test --isolate ./.claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts -t 'startLocalEmDash listens on the requested origin when the project already has a server'
```

- `check repair-b-existing-red-current: 1 implementation/check-repair-b-existing-red-current-1793119867021-1496958.log`: existing server stayed on 33439, returned origin used 36289, immediate fetch failed ECONNREFUSED.
- `check repair-b-existing-green: 0 implementation/check-repair-b-existing-green-1793119927327-1501770.log`: replacement listened at the returned origin; 1 pass.
- Full current test file: `check repair-b-kit-local-dev: 0 implementation/check-repair-b-kit-local-dev-1793120010414-1504142.log`: 9 pass, including the original C1/C2/C6 proofs.
- Planned proof B did not write: `check repair-b-e2e-kit: 0 implementation/check-repair-b-e2e-kit-1793120000251-1504140.log`, exact planned `bun run test:e2e:emdash-kit`: 16 pass on the committed repair head.
- `check repair-b-copy: 0 implementation/check-repair-b-copy-1793119930436-1503535.log`: byte parity.
- `check repair-b-tsc-local: 0 implementation/check-repair-b-tsc-local-1793119977577-1509483.log`: same strict flags as skills:typecheck, all three repair-touched TypeScript files.

These logs were read back with akrogon log. A preliminary bare `tsc` diagnostic could not find that executable on the run-check PATH (`check repair-b-tsc: 127 implementation/check-repair-b-tsc-1793119960799-1506190.log`); invoking the installed project binary `./node_modules/.bin/tsc` with identical arguments passed. It was not a type error or a configured-check failure.

The per-file Bun invocations above use explicit `./` paths to exercise the real files. They do not close F2 or change plan.md: A still owns the correction record and equivalence judgment for the planned commands.

### Handed to A

- F2: required proof-command correction under plan-issue plan.synthesis. Record the explicit `./.claude/...` commands, reason and equivalence evidence for the same planned files and cases. Preserve valid current runs and the deliberate-break evidence. B does not edit the plan or implementation report to make this correction.

### Open operator action

The prior GitHub intake action remains open. Rechecked the default gh identity via `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env` without opening or printing that file: `check repair-b-github-identity: 1 implementation/check-repair-b-github-identity-1793120019013-1514712.log`, HTTP 401 Requires authentication. No identity could authenticate. The operator must run `gh auth login -h github.com` and submit the already-recorded base-red intake. Because F2 remains handed to A, route to check.fix after the doable repair and checks; A owns the eventual operator-action stop under the skill's repair split.

### Further current-head proof

All results below are on committed head `0669b34a9d8d35de9c3cf3124f9340527448e684`; their logs were read back with akrogon log.

- C4: `check repair-b-client-acceptance: 0 implementation/check-repair-b-client-acceptance-1793120075577-1514936.log`, 3 pass, including localhost WebAuthn and two-session signCount.
- C5: `check repair-b-end-offer: 0 implementation/check-repair-b-end-offer-1793120284212-1504141.log`, 64 pass, including prelaunch variant/legal routes and retained first-visit capture.
- C7, second independent planned Node proof: `check repair-b-e2e-conv: 0 implementation/check-repair-b-e2e-conv-1793120105131-1517035.log`, 3 pass through exact planned `bun run test:e2e:emdash-conversion`.
- Per-file sweep: `check repair-b-crawl-compare: 0 implementation/check-repair-b-crawl-compare-1793120275510-1526851.log`, 4 pass.
- Import remains the same base-red: `check repair-b-import: 1 implementation/check-repair-b-import-1793120142912-1593684.log` and its exact retry `check repair-b-import-retry: 1 implementation/check-repair-b-import-retry-1793120149997-1602358.log`. Both stop at the unchanged beforeAll write-profile assertion before the launcher is called. The completed same-command base run recorded above (`check-review-b-import-base-1793119562100-1149511.log`, base `022d40cf15ac530c38067dde918be9600bbf799d`) shows that same failure. This is the same defect whose intake remains blocked by GitHub 401, not a new failure or a claimed green run.

The earlier successful cross-cutting typecheck evidence remains applicable to the unchanged callers and signatures. The repair-touched launcher, copy and reproduction test were additionally typechecked together on the repair head. No new remote or paid proof was run. No new Nit is held.

- Per-file sweep: `check repair-b-route-fidelity: 0 implementation/check-repair-b-route-fidelity-1793120386297-1965590.log`, 3 pass.
- Fill-local is **inconsistent**: `check repair-b-fill-local: 1 implementation/check-repair-b-fill-local-1793120273418-1591956.log` timed out in the unchanged beforeEach/afterEach hook after the second case; the test file has only an afterEach hook, removing scratch roots. The initial run completed all 83 assertions and its two other tests passed. The exact same command, arguments and working directory retried once: `check repair-b-fill-local-retry: 0 implementation/check-repair-b-fill-local-retry-1793120394555-1965063.log`, 3 pass and all 83 assertions. The repair does not change this hook, fixture-copy helper or test file, and the changed Astro option is not executed by scratch removal. Both logs were read back; no claim of a consistent green run or base-red filing is made for this timeout.
- `check repair-b-whitespace: 0 implementation/check-repair-b-whitespace-1793120405123-2006997.log`: git diff --check succeeds.

### Repair disposition

`akrogon verify` completed on the committed repair head and printed `verify leaf 0669b34a9d8d35de9c3cf3124f9340527448e684: green` (exit 0). Only configured checks ran, with their setup and cheap logs retained by verify. Cheap log: `implementation/check-cheap-1793120426545-2019636.log`, read back with akrogon log. No merge_checks ran.

F1 is repaired and supported by its red-first regression plus passing original planned Playwright proofs that B did not author. F2 remains handed to A under the proof-command exception. The GitHub-authentication operator action remains open and is not handed to A as a Fix. Next phase requested: check.fix, so A can finish F2 before the skill's operator-action stop. No implementation-report or design edits, unrelated changes, tests beyond the F1 reproduction or lesson writes were made in this repair pass.

## Re-check after check.fix — 2026-10-27

Verdict: **ready**. No open Fixes or Nits held by B.

Prior reviewed base/head: `022d40cf15ac530c38067dde918be9600bbf799d` / `d3106276bd90ffcdc22ac84d2bd37f90359c0695`.
Prior completed B repair head: `0669b34a9d8d35de9c3cf3124f9340527448e684`.
Handed-off base/head: `0b22b21f8829ccfc1b04db943e69617c7927cc20` / `7b6e2103f19903aad071c4b20b12f101275415f1`.

Computed the required range-diff independently:

```sh
git range-diff 022d40cf15ac530c38067dde918be9600bbf799d..d3106276bd90ffcdc22ac84d2bd37f90359c0695 0b22b21f8829ccfc1b04db943e69617c7927cc20..7b6e2103f19903aad071c4b20b12f101275415f1
```

`check recheck-b-range: 0 implementation/check-recheck-b-range-1793121907555-2906985.log`, read back with akrogon log: all eight initially reviewed commits are patch-identical. Only B's reproduction (`c532b4bd9`, formerly `34a88ba99`) and force-start repair (`d9eafed8d`, formerly `0669b34a9`) are added. No changed patches or conflict resolutions. The empty citation commit is now `7b6e2103f`.

### Earlier findings

- **F1 closed.** Inspected the repair diff: shared launcher adds `--force`, its copy remains identical, and one regression test exercises the reachable existing-project/fresh-port call pattern. Re-read the red-before and green-after logs plus the full nine-test green run (`check-repair-b-existing-red-current-1793119867021-1496958.log`, `check-repair-b-existing-green-1793119927327-1501770.log`, `check-repair-b-kit-local-dev-1793120010414-1504142.log`). The repair and test bytes are unchanged by the refresh.
- **F2 closed.** Plan now uses explicit `./.claude/...` paths for the same files and cases. Report records old/new forms, reason and equivalence. Read `check-f2-bare-path-1793120612474-2042602.log` (no file selected) and `check-f2-corrected-path-1793120674821-2047020.log` (real parity case runs). The filtered check proves selection only and is not substituted for a full-file run. The preserved full nine-test green run proves the current cases, and the original corrected-path red log (`check-kit-local-dev-red-1793116720576-3863903.log`, re-read) proves that the same path form executes the readiness/dead-start failures before the implementation. Thus the correction preserves both cases and sensitivity to the original break. No test, expectation, runner setting or configured check was skipped or disabled by this correction.

### Refresh and verification

`check recheck-b-proof-inputs: 0 implementation/check-recheck-b-proof-inputs-1793121931423-2909810.log` proves all leaf-changed files, the fixture/site trees, shared fixture-install/browser-owner helpers, conversion fixture helpers, lockfile and Bun config are byte-identical to B's completed repair head. Read the log back. Therefore the completed repair proofs remain current.

Also checked upstream inputs rather than assuming that unchanged leaf paths were sufficient. Package.json adds unrelated committed-site test wiring and changes no selected command or dependency. The one upstream template reached by convert-fit changes a comment only; convert-fit strips comments before reading its integration/adapter/plugin surface. Evidence: `check recheck-b-template-dependency: 0 implementation/check-recheck-b-template-dependency-1793121943498-2910651.log`. Upstream commits are not reviewed as repair. The report's statement about unchanged rebased trees is understood as unchanged leaf/proof inputs, not literal equality of whole-repository trees.

`akrogon verify` returned exit 0 and reused current receipt `f7045c84-9abc-416b-bb08-73109c9f0145`, tree `bb4c7d51393b527152ff975c0c311c6512ff09f4`. No redundant live suite or merge_checks was run. Re-read the refreshed parity log `check-local-dev-copy-1793120677927-2047126.log`. `check recheck-b-final-audit: 0 implementation/check-recheck-b-final-audit-1793121976720-2914505.log` confirms the reviewed head, clean worktree and clean diff check. The earlier fill-local cleanup timeout remains recorded as inconsistent with its successful identical retry; it is not recast as a consistently green run.

The report records the operator disposition resolving the earlier GitHub-intake action through the already-charted `emdash-base-red/emdash-test-contracts` leaf. Opened that leaf's brief: criterion 1 explicitly owns the import/content write-profile composition-maps omission. This supersedes the earlier pending intake action in this review. Authentication itself is not claimed repaired. The known import failure remains accurately recorded and is covered by the plan's base-red allowance, not by a claim that its tests passed.

### Trailers and documentation

Re-listed Test-Change trailers for the refreshed base..head in `check recheck-b-plan-correction: 0 implementation/check-recheck-b-plan-correction-1793121907530-2906988.log`. Earlier citations retain their prior source judgments under the range-diff mapping. New repair trailers:

```text
c532b4bd9
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/local-dev.test.ts F1: export.ts and fill-local.ts choose a fresh port while an existing project server can remain running; assert an immediate request to the returned origin succeeds

d9eafed8d
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts F1: byte-sync the kit launcher after fixing the existing-project export/fill-local origin mismatch, preserving criterion 6
```

Both cite the proven source and criterion correctly. No old expectation changed. Opened the current kit README local-dev entry; its byte-copy and local-origin claims remain accurate. No documented consumer behavior beyond the reviewed force-start correction changes, and no AREA.md is changed or deleted. The earlier inspection `recheck-b-repair-diff` exited 1 because its final absence assertion found the template dependency; that dependency was then traced as above. It was not a failed test or configured check.

No defect introduced by the repair remains. No reusable Nit is held, so no lesson write is required. No code edits or commits made during this re-check.
