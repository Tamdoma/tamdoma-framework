# Library tests: independent map B

Inspected HEAD `b0af6392815c5a48566cdb238d8aacf0ceddc851`, Bun 1.4.4. Read INTAKE in full, signposts `Taken` and the library-test `Needs` row, testing guide `Cheaper-proof rule` / `Merge-cost duty`, and the 2026-11-12 sibling-test lesson. No other seat's map read. No implementation changes made.

## Forks

- **D1: Name the approved 11 files.** Options: explicit operands, a direct `*.test.ts` shell glob, or a directory/recursive glob. Pick explicit operands appended to the existing `bun test --isolate` command. `package.json` names five of the 16 direct files elsewhere and none of the remaining 11. A direct glob picks up all 16, duplicating five; passing the directory discovers 34 tests, including 18 nested files. For example, `hosting-ledger/live.test.ts` enables Cloudflare API work when its account/token variables exist. Explicit names preserve the approved boundary without exclusion logic or moving other suites. Tradeoff: future files still need an explicit routing decision. This chart does not authorize an expanding discovery check.

- **D2: Keep `test:audit-satellite-network` as the home.** Options: extend it, add a shared-library script, or use `hooks:selftest` / cheap verification. Pick the approved existing script. Its current command is `bun …/test/run-fixtures.ts && bun test --isolate ./…/test/`; append operands to its second command. Preserve the fixture stage and failure propagation. `framework:verify` reaches `framework:verify:core`, which already invokes this script. `issues/config.yaml` runs cheap checks per leaf and `framework:verify` at merge. A new script adds routing work; hooks and cheap checks change the wrong boundary. Audit fixtures already resolve a real browser in `test/run-fixtures.ts` around the rendered-review cases, so this is not introducing the first browser prerequisite there.

- **D3: Leave the five existing routes intact.** Options: leave them, duplicate them, or centralize all 16 and remove their current operands. Pick leave them. The script graph reaches `landing-census.test.ts` through `framework:verify:rest-c → test:landing-census`, `site-design{,-constraint}.test.ts` through `rest-c → test:homepage-design`, and `ranked-window` / `provider-ranking` through `rest-d → test:satellite-content`. Centralizing would change what those useful standalone commands prove. Duplication adds executions without new coverage. Explicitly adding only the missing files avoids both costs.

- **D4: Repair the observed test interference before wiring it as a blocker.** Options: repair ownership assertions, omit/delete the file, retry failures, or serialize other suites. Pick a narrow test repair, then retain all five runtime cases. In `page-measure-runtime.test.ts:98`, the real launch and owned link/runtime cleanup assertions passed, but the whole-`/tmp` snapshot failed because pre-existing `page-measure-WqNARP` and `page-measure-profile-Tubo37` disappeared. The exact case passed on a focused rerun in 1.35s. Inspect the other global snapshots in this file too. Existing assertions already prove that the returned real directory stays beneath the padded test TMPDIR, its symlink resolves correctly, and both owned paths disappear after close. Keep equivalent evidence for failed launch and injected post-mint failure using paths owned by that child. Do not merely remove leak detection. Production `browser-owner/index.mjs` already mints beneath TMPDIR and removes explicit `{link, dir}` pairs. A global directory comparison does not represent that contract. Omitting the file loses socket, cleanup and XDG regressions; retries hide the race; serializing this script cannot isolate it from the other parallel merge scripts.

- **D5: Keep the substantive tests and current isolation first.** Options: retain, parallelize, shorten real deadlines, or cut slow cases. Pick retain with existing `--isolate`, without adding parallelism or timeout flags in this change. Separate runs took 194.74s total, dominated by page-measure and runtime failure cases. `page-measure.test.ts` deliberately exercises a late response around 31s and a silent session against production deadlines; runtime's fake browser sleeps nine seconds and production retries launch. These prove transport and cleanup behavior beyond the audit fixtures. No inspected cheaper test replaces those checks, so deletion is unsupported under the testing guide. This is a measured serial cost, not a measured increase in total merge duration.

- **D6: Record the wider class only.** Options: stay within these direct files or sweep `.claude/` and add a coverage guard. Pick the intake boundary. The 2026-11-12 lesson establishes the broader failure mechanism, but signposts reserve every wider blocking change for the operator. A literal `bun test` operand census found 125 files outside the reachable framework commands, before tracing imperative harnesses. I have not established the brief's approximate 108 count. Neither count justifies widening this chart.

## Run evidence

Ran `bun test --isolate ./<file>` separately for each missing file through an hc background program. All paths below are directly under `.claude/skills/_shared/libraries/`. No files were skipped.

| File | Seconds | Result |
| --- | ---: | --- |
| page-measure.test.ts | 136.49 | 42 pass |
| page-measure-runtime.test.ts | 34.05 | 4 pass, 1 fail |
| satellite-site-capture.test.ts | 14.99 | 8 pass |
| page-measure-lifecycle.test.ts | 6.36 | 4 pass |
| page-measure-full-id.test.ts | 2.47 | 3 pass |
| build-record.test.ts | 0.09 | 16 pass |
| homepage-design.test.ts | 0.09 | 7 pass |
| satellite-review-records.test.ts | 0.08 | 32 pass |
| chrome-copy.test.ts | 0.06 | 16 pass |
| static-http.test.ts | 0.05 | 11 pass |
| tree-hash.test.ts | 0.02 | 2 pass |

Focused rerun: `bun test --isolate --test-name-pattern 'long TMPDIR launches' ./.claude/skills/_shared/libraries/page-measure-runtime.test.ts`: 1 pass, 4 filtered out. This does not erase the initial failure.

## Pitfalls and remaining proof

- **R1: Host prerequisites.** The four page-measure files and satellite-site-capture launch headless Chromium using blepsis. Source inspection shows local fixture HTTP/CDP traffic, not a required public service or secret. They require the installed browser, blepsis with `serve` and full target IDs, a writable valid XDG_RUNTIME_DIR, and Linux tools/filesystem behavior (`/proc`, `ps`, symlinks). `issues/config.yaml` already forwards XDG_RUNTIME_DIR. `page-measure.test.ts` specifically checks the Playwright-managed binary, so an arbitrary inherited browser override can invalidate that expectation. Do not turn missing prerequisites into skips.
- **R2: Isolation has limits.** `bun test --help` says `--isolate` gives each file a fresh global. It does not isolate `/tmp` from other processes. Keep the current flag because page-measure tests mutate PATH and other environment values, while fixing cross-process assertions at their ownership boundary.
- **R3: Merge proof is still outstanding.** These were separate file runs, not the proposed combined audit invocation or `framework:verify`. The implementation must run both after the repair, confirm all 11 remain selected, and record the audit suite's sorted `Done in` lines and actual merge cost as the testing guide requires. No new selection guard is needed for this proof.

## Questions to settle during implementation

- **Q1:** Can the runtime repair still fail on an injected leak of its own runtime/link while a foreign browser starts or closes? Require that evidence before accepting removal of a global snapshot.
- **Q2:** Does the existing audit command plus the explicit 11 pass under the normal merge wrapper and concurrent browser load? If it fails, diagnose that failure before deciding to cut coverage. No additional operator answer is needed for the recommended route; dropping tests or widening blockers would need one.
