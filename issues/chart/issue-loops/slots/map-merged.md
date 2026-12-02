# Opening map, merged (A from map-A, B from map-B, C from map-C)

## Loops

- L1 lesson → report → guard → refusal of valid work → lesson. Reinforcing. (A,B,C) Evidence: #996, #995, #957, and the guard-only reports. Cut in this repo: signposts 1a and 2a. Cut at the source: the /learn-issues filing bar, which lives in akrogon and is recorded for the operator.
- L2 split truth: two readers of one fact drift apart. (A,B,C) #957 (manifest sha vs live manifest), #995 (DONE log vs unit store), #990 (raw config vs schema default), #993 (TS type vs manifest), #998/#999 (provider host compared in several places, C counts six), #979/#980/#985 (docs and templates vs live code). Cut: one reader per fact.
- L3 frozen acceptance against a moving tree. (C) #957, plus closed #492, #339, #792. Cut: an acceptance binds to the complaint identity. (A,B) treat this as part of L2.
- L4 model-judged repair loop with no bounded exit. (A,B,C) #1000. Cut: hand the leftover pairs to the existing network-human-gate after the one allowed repair.
- L5 absence reads as pass. (A,C) #960, #975, #990, #994, #968. (B) groups these under B1, a degraded feedback loop. Cut: absent evidence is a halt at each reader, one to three lines per site (C). No shared abstraction (C).
- L6 shared test process. (A,B,C) #974, #988, #997. C finding: 87 of the 88 package.json test scripts already pass `--isolate`, and the 88th uses `--parallel=4`, which isolates on bun 1.4.5 (C probe, confirmed by B). `bunfig.toml` `[test] isolate = true` is ignored on 1.4.5 (B,C probe). The loop lives only in ad-hoc commands that seats type.
- L7 a host-wide browser with no owner. (B) #959. (A,C) treat it as a single chart.

## Charts (order per signpost 4a)

1. issue-loops (framework), hook gates: #957, #995, #996. Reduces code. (A,B,C). B also puts #961 here, A and C close it (see dispositions).
2. satellite-convergence (framework): #1000, #975, #998, #999, #990, #994. (A) one chart. (B) splits it into satellite-walk-gates (#1000, #975) and satellite-truth (the rest). (C) puts #1000 and #975 in gate-authority and the rest in satellite-truth. Mixed code delta: #1000 deletes the blocked-row path (B,C), #975 adds a halt, #998/#999 add one matcher and fold duplicates (B,C), #990 and #994 replace absence-as-pass.
3. test-isolation (framework): #997 with #974 and #988 riding in its sources, plus #968, #984, #987, #971, #976, #960. (A,B,C) on the core. #960 is grouped in small-truths by B and C.
4. small-truths (framework): #979, #980, #985, #993, plus #966/#991 subject to a fork. (B,C)
5. blepsis-browser-owner (blepsis): #959. Adds a little code in blepsis and no framework wrapper. (A,B,C)

## Dispositions

Close (one-line reason as it would be posted):
- #958 (B,C): the named instance is fixed (`offer-hub-publish.ts`), and no other harness was shown comparing build output to production bytes.
- #961 (A,C) vs keep (B): Bash writes are ungated since 79465165dc, so Bash can write the original directly and a hard-link check adds no protection. The from-client protection covers Write and Edit only, flagged to the operator. B would add an inode check in `resolveBusinessRealPath`.
- #962 (A,C) vs keep (B): it already exits non-zero with `ENOTDIR` and the path. Only the wording differs.
- #963 (A,B,C): no live site.
- #964 (C) vs keep (B): the pid 0 source was removed in 9304fb5044, so the guard would protect against code nobody wrote. A defers to C's commit evidence.
- #965 (A,B,C): no live site.
- #967 (A,B,C): the fix belongs to akrogon's lifecycle seats.
- #969 (A,B,C): the case is fixed, and the only fix left is a new schema gate.
- #970 (C) vs keep (B): test harness only, with no fixture or production detector that has such a family. A follows C.
- #972 (A,B,C): the only fix is a lint ban, and no drift was observed.
- #973 (B,C) vs keep (A): no dead `when` key today, so the fix is a guard only. A follows B and C.
- #977 (B,C): no live site (the AST scan found zero).
- #978 (B,C): bun runtime behavior with no failing call shown.
- #981 (A,B,C): contradicted, both generated files have freshness checks.
- #982 (A,B,C): no live site.
- #983 (A,B,C): no live site, the emitter was retired.
- #986 (A,C) vs keep (B): no failing input, since ids are server-issued or operator-typed.
- #989 (C) vs keep (B): the gate still fails closed, and only the diagnostic wording differs.
- #992 (C) vs keep (B): no failure, and the threat needs a hostile local process on a single-operator host.
- #1001 (A,B,C): not reproduced.
- #966 and #991: see fork F4.2.

Keep: #957, #959, #960, #968, #971, #975, #976, #979, #980, #984, #985 (after its proof), #987, #990, #993, #994, #995, #996, #997 (#974 and #988 ride along), #998, #999, #1000.

## Forks, slot positions

### Chart 1 issue-loops
- F1.1 What voids an accepted complaint (#957)?
  - a. Only a changed complaint id: drop the manifest binding from the currency check (`residue-triage.ts` `manifestCurrent`, written at `verification-gates.ts:233`). (C pick, A pick)
  - b. B's three parts: retire orphan problems when a newer current run covers them, refuse or refresh a re-answer on a void problem instead of silently writing a dead acceptance, and narrow `verification-gate-failure.ts` so stale direct-mode complaints do not wedge other skills. (B pick)
  - c. Bind to the named units. Adds code. (rejected A,B,C)
  - Open (C): the sibling currency bindings `evaluatorCurrent`, `attemptCurrent` and `buildCurrent` have the same shape. Delete them together, or name why each stays. Closed #492 was argued against them.
- F1.2 Does a completed gate rerun retire complaints it no longer reports (#957)? (C) pick a, if the retire path already runs and only `log-collision` cut it off, after tracing `skill-completion.ts`. (B) the same, inside F1.1b.
- F1.3 Delete or narrow `log-collision` (#995)? Delete (A,B,C). Proof needed (C P1): what posttool does when a second run completes on the same `log_path`. Reports #433 and #496 also hit this guard. Consumers of the block code to remove with it: `design-prep.ts`, `run-satellite-cadence-capture.ts`, `blueprint-run.ts`, `run-analytics-preflight-inputs-proof.ts` (A grep).
- F1.4 #996: delete the source-text pins (A,B,C). Keep or convert any invariant no runtime test covers. B names `skipVerificationGates` absence, `execSync` absence and `process.execPath` use (`verification-gates.test.ts:582-609`).

### Chart 2 satellite-convergence
- F2.1 #1000: after the one allowed repair, leftover pairs become findings at network-human-gate and the blocked-row path is deleted (A,B,C). C offers distinct header and menu patterns per site as a later chart.
- F2.2 #975: halt only in network-build when `photos.json` is missing (C), or set `checkpoint: true` and halt in `loadPhotosFile` (B). C warns that `satellite-review-records.ts` also calls `loadPhotosFile` for old networks.
- F2.3 #998/#999: one same-site matcher, host equal or subdomain, used at dilutor fit and assembly (B,C). C adds a platform-host rule (a provider on facebook.com is compared by URL prefix). Citations stay raw (B).
- F2.4 #990: reuse `satelliteConfigSchemaDefault` at the one raw read (C), or Ajv `useDefaults` (B). C warns that `useDefaults` silently changes `lighthouse_sample_size_per_site` (`|| 0` against a default of 5) and `lighthouse_floors`.
- F2.5 #994: the trap writes an armed line at load, and a missing log fails (B,C).

### Chart 3 test-isolation
- F3.1 Where does ad-hoc isolation live? A package.json `test` script plus one CLAUDE.md line (C). The same plus a preload that restores env and cwd and fails fast on a multi-file run without `--isolate` (B). C dissents from signpost 3a's second half: no new shared fixture primitive, because three helpers already exist (130, 27 and 16 users).
- F3.2 #984: `GIT_CEILING_DIRECTORIES` in the one fixture (C), or in the preload for every git-negative test (B).
- F3.3 #987: delete the exit handler that never runs (C), or switch it to afterAll with an exit fallback (B).

### Chart 4 small-truths
- F4.1 #993: add `optional` to `ManifestVariant` and validate it (C), or flatten the five live `variants[].optional` blocks into top-level `inputs.optional` and delete the test hack (B, reduces code).
- F4.2 #966/#991: close both and record an operator question about deleting migrate-to-baseline.js entirely, 1,283 + 663 lines (C). Or replace the hand-written scanners with the installed `@babel/parser`, only if consumer `node` resolution works, else close (B).
- F4.3 #979: prove no prose hands the kit file to workers before deleting it (C). Repoint `open-event-items.test.ts` and the two analytics docs (B,C).
- F4.4 #985: one direct fork launch proves whether `[Read, Write]` blocks the `!` line under `Bash(bun:*)` settings (C, paid launch). Or add Bash and fix the template without a launch (B).

### Chart 5 blepsis-browser-owner
- F5.1 Report only: the refusal names live tab daemons and last activity (C). Or also reap a dead or idle owner and relaunch on the same profile (B). Both keep one dedicated profile for the Maps cookies.

## Pitfalls (merged)

- Deleting `log-collision` reopens what #433 and #496 guarded. Removed by the F1.3 proof plus a runtime test of a second completion on one log path. (B,C)
- Removing the manifest binding reopens the #492 argument. Removed by naming the complaint id as the single identity and settling the sibling bindings together. (C)
- Source-text pins return the next time a lesson asks for a shape check. Removed by the #996 leaf adding no replacement, with signpost 2a quoted. (C)
- Variety findings at the human gate get ignored and look-alike sites ship. Removed by the gate summary listing the pairs with their captures. (A,C)
- CI pins bun 1.4.4 while seats run 1.4.5. Removed by an explicit `--isolate` on every script and one bun version for both. (C)
- Seats type `bun test` from habit and skip `bun run test`. Nothing in this repo removes it. The durable fix is in akrogon's plan text. (C)
- Host-suffix matching blocks a whole platform. Removed by F2.3's platform rule. (C)
- The closed reports are refiled at the next /learn-issues run. Removed by close comments that name signpost 1a, and the recorded filing-bar change. (C)
- Line numbers in seeds and maps drift. Each leaf re-opens its lines at plan time. (C)
- `useDefaults` mutates caller objects. (B)
- `loadPhotosFile` halting breaks fixtures that omit photos.json. (B)

## External operations needing a charting proof

`bun test --isolate`/`--parallel` on 1.4.4 and 1.4.5. `bun run test <paths>` argument pass-through. `biome lint --diagnostic-level=error` with one planted error. `GIT_CEILING_DIRECTORIES` in the step-commit fixture. `buildReleaseCommit` on `HEAD` detached. A direct fork launch for #985. The blepsis `launch` refusal shape with zero and one live daemon. Consumer `node` resolution of `@babel/parser` (only if F4.2b). Ajv `useDefaults` (only if F2.4b). (B,C)
