# Blind notes B: runner-contract

Only the permitted Question/Carries and B's prior evidence used. No A notes, Findings or merged file read. No runs repeated.

## Q1 — Runner contract and code

**Pick 1a.** Keep `--isolate` as the supported contract. In pool-parity's `afterAll`, replace direct fixture removal with existing `project.cleanup()` and reset the repo-root cache. The fixture owns the env mutation and already has a cleanup method that restores it. This removes the demonstrated leak at its producer without promising plain shared execution repo-wide. Cost: a small test-only change and focused regression proof. It cannot establish that every shared-mode fixture is sound.

This bounded combination is preferable to the map's no-code recommendation: it separates repairing the identified owner from adopting a broader runner contract.

Rejected:

- **1b:** Existing isolation prevents the reported failures, so no production fix is justified. However, leaving the known fixture teardown broken gives up a small source repair using code already present. Less consistent with the carried source-fix signpost than 1a.
- **1c:** Expands two reports into a repo-wide fixture contract and migration. Shared caches, explicit root overrides and preload lifetimes need separate ownership analysis. No evidence justifies that scope.

Evidence:

- **E1 — operator; intake, read 2026-11-08:** #577/#578 report a plain four-directory run, not a named package script. The reports are explicitly unverified. Carries retain the smallest source repair and no-waiver choices as A's autopilot picks, not verbatim operator decisions.
- **E2 — better-than-training; `package.json`, `issues/config.yaml`, B map F1, inspected 2026-11-08:** The four package scripts already isolate files, including at the intake base. Merge verification reaches them. Cheap verification alone does not run them.
- **E3 — better-than-training; pool-parity, `hooks/tests/harness/temp-project-root.ts`, repo-paths/index.ts; B map F4/F7/F8/F9, inspected/measured 2026-11-08:** Teardown deletes the fixture but does not restore env. The existing cleanup restores project/spec env; cached roots require invalidation too. Pool-parity followed by v2-resume fails with `blueprint-unloadable`; its isolated pair passes 21 tests. The schema victim pair independently exits 1 on the leaked root.

Pitfalls and removal:

- **R1:** Restore env but retain a cached deleted root. Remove through both existing cleanup and root-cache reset at teardown. Do not change production root detection.
- **R2:** Read 1a as a promise of green plain shared runs everywhere. Remove by keeping the package-script contract explicit and proving only this producer's identified victim pairs in shared mode.
- **R3:** Close the reports as proof of a green full suite. Remove by recording the focused results separately from the archive-scan/browser failures. B's full isolated probe was stopped; its three v2 files passed all 10 tests. The cleanup itself remains unimplemented and unverified.

Unasked **U1:** What closes these reports when unrelated checks remain red? Require the repaired producer/victim pairs to pass without isolation, retain the isolated package commands, and classify remaining failures individually. Do not require unrelated repairs in this leaf or claim a complete verification pass.

## Q2 — Schema resolver

**Pick 2a.** Keep it unchanged. The schema read already goes through `resolveRepoPathField` and `repoRoot()`. The demonstrated wrong input is the fixture-root env/cache, shared with blueprint loading. Cost: importing under a wrongly selected fixture root still fails, which should remain visible rather than being hidden by another resource root.

**Reject 2b.** Module anchoring changes which checkout owns the schema and can bypass the existing repo/`CLAUDE_PATH` selection. Lazy loading moves the failure to a later read. Neither repairs the shared root leak or blueprint loading. No demonstrated product requirement supports either change.

Evidence:

- **E4 — better-than-training; operator-invariants.ts/defaultReadFile/loadSchema and repo-paths/index.ts; B map F3/F10, inspected/measured 2026-11-08:** Same repo-root resolution exists at the intake base. A foreign CWD with correct project env imports successfully. An empty project-root env with CWD unchanged produces the ENOENT.
- **E5 — better-than-training; B map F8/F9, measured 2026-11-08:** The v2 target remains unresolved with `blueprint-unloadable`, not a resolved retired phase. The schema import error prevents victim-file initialization and makes Bun exit 1. Both observations contradict parts of the intake diagnosis.

Pitfalls and removal:

- **R4:** Add a schema fallback or move resource ownership to make the symptom disappear. Remove by correcting fixture ownership under 1a and retaining the current resolver and error.
- **R5:** Preserve the incorrect CWD/retired-phase explanations when closing. Remove by recording E4/E5 with the runner-contract decision. No validator relaxation is needed.

Unasked **U2:** Should schemas belong to the selected repository or the executing module bundle? Current code chooses the selected repository. Changing that is a separate contract decision requiring consumer evidence, not a repair for this fixture leak.
