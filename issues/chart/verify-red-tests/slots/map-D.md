# Opening map, verify-red-tests, slot D, 2026-11-20

Main at `a8273211f1`. Paths are under `.claude/` unless they start with `issues/`. Ran two single test files. Edited nothing.

## M: state on main

- M1. Neither seed is red on main today. `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts` gave 5 pass, 0 fail in 11 s. `bun test ./.claude/hooks/tests/internal-gate-function.test.ts` gave 21 pass, 0 fail, and both `meta.json` hashes match the live gate files.
- M2. No stored failure of either test exists. I searched every `(fail)` line in the 144 `issues/closed/*/evidence.tar.zst` archives since 2026-11-10 and found none for these tests. `issues/verify-runs.jsonl` holds exit codes only, and no `check-*.log` remains under `issues/`, so per-test failure rate cannot be read.
- M3. Both seeds were seen in a consumer repo. The chart is corrective for consumers and preventive for main. It is small.
- M4. #747 mechanism. `gitStatus` in `hooks/tests/driver-failure-mode.test.ts` runs `git status --porcelain --ignored` over the whole checkout. `expectNoNewEntries` fails on any new line, from any process, during each of the 5 cases. The drivers get a private `TMPDIR` and `HOME`, so this is the only assertion in the file that reads state another process writes. The seed's run had 5 forks writing in the repo. The seed never captured the assertion text of its two alone-run failures, so the cause of those two is inferred, not observed.
- M5. Three cases run in a private `createLinkedRepo`. The two `run-effort-guard-live` cases run with `cwd: repoRoot`, the real checkout.
- M6. The class has three files. `hooks/tests/recorder-proof-isolation.test.ts` carries a verbatim copy of `expectNoNewEntries`. `hooks/tests/capture-failure-mode.test.ts` takes the same whole-checkout snapshot.
- M7. #751 mechanism. The gate-text drift lane in `hooks/tests/internal-gate-function.test.ts` asserts `expect(live).toBe(meta.gate_text_sha256)`. Any byte edit to `fidelity-gate.md` or `pre-page-gate.md` fails it. Only the test, `workflow/scripts/run-internal-gate-function-proof.ts`, the two metas and `recordings.json` name `gate_text_sha256`.
- M8. The replay lane never reads the gate text. It runs the live verifiers on the recorded `project/` tree and expects the recorded exit and marker.

## S: stocks and loops

- S1. #747 feeds the rerun loop: flake, rerun, and a real red hidden behind a known flake. Its inflow is concurrent writers times the window per case. A consumer walk always has forks, so it flakes most where it is run most.
- S2. #751 feeds consumer-local patches. The proof driver builds its consumer from committed HEAD, so an uncommitted gate edit can never be re-recorded. A consumer that edits a gate stays red until it patches the test locally, which Buffalo did.

## F: forks

- F1. What the drift lane does on a mismatch (#751).
  - O1 warn (lead-agent pick). It adds a report nobody reads inside a 5,500-test run. `learnings/LESSONS.md` 2026-10-30 records that bun prints an expect message only on failure.
  - O2 remove the live-hash comparison. Keep the gate-file-exists check and the hash format check in `metaErrors`. Staleness stays derivable from data already recorded: `git diff <meta.source_revision> HEAD -- <meta.gate_file>`. The batched re-record leaf of signposts 5a is the sink.
  - O3 keep the red. Signposts 5a rejects it.
  - Pick O2. It is main's own #734 precedent: `declared-surfaces.test.ts`, `csp-spine.test.ts`, `finished-site-review.test.ts` and `backlink-audit-spine.test.ts` compare against the recorded pin and report nothing. Under 3a bounded by 4a, the warning is an added path that nothing needs. Trade: the seed asks that the need to re-prove be visible, and O2 makes it derivable, not printed.
- F2. What the checkout assertion observes (#747).
  - O1 scope the status call to the trees a driver can reach, the `dirs` list passed to `createLinkedRepo` (`.claude`, `integrations`), and run the two effort-guard cases in the linked repo like the other three.
  - O2 delete the checkout assertion. A driver that writes through a linked directory into the checkout then goes unseen.
  - O3 retry or serialize the file. It adds machinery and keeps the false check.
  - Pick O1. Residual: a concurrent edit under `.claude/` during a case still fails it. Forks write under `.spec/`, so the consumer case is removed.
- F3. Scope of #747: the seeded file, or the class of three (M6).
  - O1 seeded file only.
  - O2 one helper in `hooks/tests/harness/`, used by all three.
  - Pick O2. The helper is already duplicated, and fixing one file moves the flake to its sibling.

## P: pitfalls

- P1. A quiet-tree pass proves nothing, because the file passes 5 of 5 today with no fix. Removed by a done-criterion that runs a concurrent writer (L2).
- P2. Scoping to `.claude` would hide a driver that writes `.spec/` or `.temp/` into the checkout. Removed by F2 O1's second half: with every case in the linked repo, such a write lands in the private repo, which has one writer and can be asserted exactly.
- P3. The buildRepo comment in the test says bun resolves `__dirname` through symlinked scripts. `run-effort-guard-live.ts` must be a `realFiles` entry, or it re-derives ROOT at the checkout.
- P4. After F1 O2, `gate_text_sha256` is written and never compared. Keep it as the captured-input identity. Recordings are not hand-patched, so the metas cannot drop it.
- P5. The replay lane is the lasting tie (M8). A verifier change that flips a recorded verdict cannot be fixed by hand and costs two paid sessions.

## L: leaves

- L1. Drift lane (#751). Done when a one-byte edit to either gate file leaves `internal-gate-function.test.ts` green, and a removed gate file still fails it. Deterministic. No paid launch.
- L2. Checkout status scope (#747, the three files). Done when the three files pass while a loop adds and removes untracked files outside the scoped trees in the leaf worktree, and a planted write inside a scoped tree still fails. Deterministic. No paid launch.
- L1 and L2 share no file and no output. No blocked-by. No re-record leaf: this chart changes no recording input.

## X: other charts that trip these tests

- X1. extraction-lane #749 item 7 edits `shownFieldErrors` in `skills/dev-build-astro/scripts/lib/composition/section-contract.js`. `verify-composition-coverage.js` imports it, and the pre-page replay expects exit 0 with marker `missing required`. Buffalo has item 7 applied with `hooks:verify` green, so it is likely safe.
- X2. extraction-lane #758 edits `pageImports` in `lib/architecture/composition-page-map-resolver.js`, which the same verifier imports. It has no consumer evidence. Its leaf needs `internal-gate-function.test.ts` green as a done-criterion.
- X3. #750 item 4 edits `fidelity-gate.md`. Signposts 3a bounded by 4a drops it. If revived, it needs L1 first.
- X4. #752's gate crash is fixed in `structure-checks.js`. The consumer diff has no `pre-page-gate.md` hunk, so it does not trip L1's lane.
- X5. Any leaf whose verify runs in the main checkout while the door creates a new `issues/chart/<name>/` directory gains a status line and trips #747 until L2 lands. Merge verify runs in `~/.akrogon/worktrees/framework/verify-<run>`, where only sibling tests write.

## E: operations a done-criterion rests on

- E1. `createLinkedRepo` (`hooks/tests/harness/linked-repo.ts`) taking `run-effort-guard-live.ts` as a real file. Observe by running the test file. Free.
- E2. `run-internal-gate-function-proof.ts --record`: two paid `claude -p` sessions. This chart does not need it.
- E3. Failure frequency of either test: not observable (M2). No done-criterion should rest on it.

## Top

M1 with M3, F1 O2, P1.
