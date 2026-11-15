# Leaf review D: portable-framework-tests

Checked 2026-11-13 at the main checkout, HEAD `048383df93` (past the brief's `9a03e89f3a`). Tiers: [read], [run]. Disagreements only. `ISSUE.md`, all four `state.yaml` (seven sources on each leaf matches the one-completion-owner rule) and the unlisted criteria: none.

## update-fixture-portability

- **U1: criterion 6 and the design promise a per-fixture log that does not exist.**
  - `run-fixtures.ts` buffers all output, writes one log per run after the loop (`writeFileSync(logPath, chunks.join(""))`) and already prints `log: <path>` on pass and fail. [read]
  - At FAIL time the file is not written yet, so "Each FAIL prints the log path" points at nothing.
  - Change, criterion 6: replace "a failing fixture's log path is printed" with "the run's log is written outside the root and its path is printed, after passing or failing fixtures". Design: delete "Each FAIL prints the log path."
- **U2: the pinned commits are misstated for transition-five.**
  - `transition-five.fixtures.ts` names `fe45d4f079` as its own `OLD_BASE` and holds no `5234db4668` (`grep -c`: 0). [run]
  - "Add the same check for `OLD_BASE` in the other three (transition-five also pins `fe45d4f079`)" reads as two commits there. A check for `5234db4668` would add a needless SKIP.
  - Change: "each fixture checks the commit its own constant names: bun-pin-drop `16d679d841`, project-wrangler and transition-single `5234db4668`, transition-five `fe45d4f079`."
- **U3: no criterion runs the real absent-commit path.**
  - The consumer-shaped copy is built from a `--shared` clone of the framework, so it holds all three commits. The proof test's skip case is a synthetic throw. [read]
  - The fixed error name then lives in two files (`fixture-harness.ts`, import-free `run-fixtures.ts`) with nothing showing they agree.
  - Change, add to criterion 4: "In a `git clone --depth 1` of the leaf head, the runner reports SKIP for bun-pin-drop, project-wrangler, transition-single and transition-five, each naming its absent commit." Make no claim on that run's exit code: other fixtures there are unchecked. Open for the plan: whether `--shared` clones from a shallow source (not probed).
- **U4: the sweep proof has no stated temp scope.**
  - `runCopied` in `run-fixtures-proof.test.ts` spawns `bun` with the inherited env, so the copied runner sweeps the real `os.tmpdir()`. [read]
  - A planted `factory-update-run-<deadpid>` dir there is visible to every concurrent run on the host.
  - Change, design: "the new proof cases spawn the copied runner with `TMPDIR` set to their own scratch dir and plant the dead-pid root there."
- **U5: name the predicate.** "The excluded-path predicate beside it" is `isProtected`, which repeats `.spec`, `issues` and `MARKER_PATH` inline. [read] Change: "`reservedPaths` and `isProtected` both read the constant."
- **U6: `replay-consumer.ts` is not in the suite.** No fixture imports it. It runs only as `replay:factory-update` in `package.json`. [run] Change: drop it from the two lists of helpers `TMPDIR` covers. This corrects my own rebuttal.
- **U7: script names in criteria, unverified.**
  - Criterion 1 here names `bun run test:factory-update`. test-path-fixes criterion 1 names `test:satellite-network-plan`.
  - `akrogon.yaml` holds only `issues_repo`, and I found no `checks` or `merge_checks` list for this repo. [run]
  - Change: the door confirms neither is a `merge_checks` command, or rewords to "the factory-update fixture suite" and "the retired-path check".

## rubric-content-pin

- **R1: criterion 4 cannot be proven as the design states, and the open question is already answered.**
  - `run-unit-outcome-proof.ts` exports nothing. `runKind` calls the imported `launchSkillSession` directly, with no parameter. [read]
  - The file has no test of its own. `check-unit-outcome-proof.test.ts` reaches it only through `Bun.spawnSync(['bun', DRIVER, ...args])`. [read]
  - So the only proof today is a paid session, and the leaf has no grant.
  - Change, design owned surfaces: "`runKind` is exported and takes the launcher as a parameter that defaults to `launchSkillSession`. The proof calls it with a launcher that throws. `runKind` still writes `evidence.json` after a failed launch (its header comment), so the file must carry `rubric_blob`." Delete "if `runKind`'s launch can be injected".
- **R2: "which `KindSpec` identifies rendered-review" is not open.**
  - `KINDS` holds `extraction-review`, `satellite-update` and `rendered-review`. The pin test walks only `rendered-review`. [read]
  - Change: replace the open item with "the field is written only when `spec.kind === 'rendered-review'`."
- **R3: name the READMEs.** `re_derived` appears in exactly four: `rendered-review/{stub,distinct-15,photo-carry,nav-wrap}/recording/README.md`. [run] Change: list them and drop "the plan greps".

## print-plan-dirty-tree

- **P1: criterion 1 contradicts the design.**
  - Criterion: with a modified tracked file under `.claude`, the plan equals the clean-tree plan.
  - Design: a dirty `.claude` edit to the trap preload or the fixture network reaches the print-plan consumer.
  - Change, criterion 1: "a modified tracked file under `.claude` that is neither the trap preload nor a fixture-network input".
- **P2: the evidence-dir open item is answered.** `printPlan` only appends `'evidence-dir: ' + evidenceDir` to its output and writes stdout. Its body has no file write. [read, callees not traced] Change: state it as a fact and keep the open item only for the callees.
- **P3: criterion 3 is ambiguous.** "Header text" can mean the header comment or `USAGE`, which `--help` prints. Only the comment mentions a dirty tree today. [run] Change: "The driver's header comment says…", matching the binding decision.

## test-path-fixes

- **T1: criterion 3 cannot go red on this host as the design describes.**
  - `which bun node`: `/usr/bin/bun`, `/usr/bin/node`. [run]
  - `pathWithoutWrangler` hard-codes `/usr/bin`. A bare `bun` in the wrapper therefore resolves even when the suite runs from a scratch bun copy. [read]
  - "No `bun` in `/usr/bin` on its PATH" is not reachable without changing the system or the test.
  - Change, design: "Red-first is shown at the wrapper: a wrapper generated by `createFixture` is run under a PATH holding only a scratch dir with `sh`. It exits 127 before the change and runs the shim after. The full deploy run of criterion 3 is shown green only on this host."

## Most important

R1 and T1 block an implementer: each names a proof that cannot be run today. U1 to U3 and P1 are wording that would be built wrong as written.
