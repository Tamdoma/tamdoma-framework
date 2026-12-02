# Intake: issue-loops

## Scope

Shared opening chart for the 2026-12-02 door session. Holds the session's signposts original and the shared opening map over every pulled seed. After the map it keeps only the cross-cutting category its map assigns to it; every other category gets its own chart with its sources copied verbatim there.

## Provenance

- Operator: 2026-12-02 door session, two messages in the door terminal (t1xr)

## Source: operator 2026-12-02 message 1

I just pulled another series of issues. Where are they coming from?

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Agent findings

- Pull 2026-12-02T07:50:20Z: 56 open reports mirrored in `issues/seeds/`.
- Owned elsewhere, skipped: #650 (chart report-owner-sweep, open), #936 (chart local-landing-services, open), #723 (leaf akrogon/bun-test-path-refusal).
- #795, #809, #810, #811, #848, #855, #856, #858: no owner; ended charts ownerless-reports, analytics-port, truthful-gates, walk-stop-truth, satellite-live-edge and satellite-state-truth name them. ownerless-reports `wait:` line holds them on needs rows N5 (#795), N6 (#809-#811), N7 (#855), N8 (#848, #858), N9 (#856), all pending operator supplies. Drafts exist in those charts. They are carried onto this session's needs sheet and enter the map for loop analysis only; they are not re-charted until their rows are supplied.
- #795, #809, #810, #811 hold `## Operator decision (Ivan Juras, …)` sections; their decision forks already exist in ownerless-reports/forks (taken at that chart's import). #936's decision belongs to local-landing-services.
- #957-#1001 (45 reports): no owner. 37 (#960-#996) were filed by the operator's /learn-issues run 2026-12-01 16:30 UTC (Checkable outcome, `learn-issues/SKILL.md` § Sort), each with a `Lesson history:` line. #957, #959, #998, #999, #1000 come from consumer projects (filed by CastrumS). #958, #997, #1001 were filed by the operator outside that run.
- Reading of "slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort" (A's): two door-created consultants, B = agy gemini-4-neon-high at effort high, C = Fable 5.2 at effort medium on C's default harness pi (`opencode/claude-fable-5-2`).
- Reading of "After every chart, use Akrogon Next and notify the watcher (w-framework)" (A's): after each chart's handoff, run `akrogon next` at the registered root and `hc send` a one-line notice to the w-framework terminal (t1xw at 2026-12-02). This operator instruction overrides the default "handoff runs no `akrogon next`".

## Provenance (imported 2026-12-02)

- GitHub: Tamdoma/tamdoma-framework#957
- GitHub: Tamdoma/tamdoma-framework#995
- GitHub: Tamdoma/tamdoma-framework#996
- GitHub: Tamdoma/tamdoma-framework#958
- GitHub: Tamdoma/tamdoma-framework#961
- GitHub: Tamdoma/tamdoma-framework#962
- GitHub: Tamdoma/tamdoma-framework#963
- GitHub: Tamdoma/tamdoma-framework#964
- GitHub: Tamdoma/tamdoma-framework#965
- GitHub: Tamdoma/tamdoma-framework#967
- GitHub: Tamdoma/tamdoma-framework#969
- GitHub: Tamdoma/tamdoma-framework#970
- GitHub: Tamdoma/tamdoma-framework#972
- GitHub: Tamdoma/tamdoma-framework#973
- GitHub: Tamdoma/tamdoma-framework#977
- GitHub: Tamdoma/tamdoma-framework#978
- GitHub: Tamdoma/tamdoma-framework#981
- GitHub: Tamdoma/tamdoma-framework#982
- GitHub: Tamdoma/tamdoma-framework#983
- GitHub: Tamdoma/tamdoma-framework#986
- GitHub: Tamdoma/tamdoma-framework#989
- GitHub: Tamdoma/tamdoma-framework#992
- GitHub: Tamdoma/tamdoma-framework#1001

## Source: Tamdoma/tamdoma-framework#957

# Accepted checker complaints go void for good after a legitimate manifest change, and block every skill dispatch

Source: Tamdoma/tamdoma-framework#957
URL: https://github.com/Tamdoma/tamdoma-framework/issues/957

Origin repo: withheld at the operator's request (a consumer project repository on framework hooks as installed 2026-12-01)

Unverified intake.

## Observation

Phase `direct-mode` (no blueprint walk). Four checker complaints from a dev-build-astro gate run were answered "good enough" by the operator with `record-residue-acceptance.ts`:

- `14c79d207441fb29` = `checker:architecture-compliance:8a2770b1f4f88f55`
- `233106f4428cb3c1` = `checker:markdown-leak-dist:318ab235abab9eb4`
- `a26ebf339abca2d3` = `checker:href-gate:ca6a1ffb4dfcb6cb`
- `905120952f647ca0` = `checker:schema-conformance:f5927450eea00d27`

Each problem's `bindings.manifest` is `{ path: "website/manifest.yaml", sha: <hash at the time of that run> }`. A later commit renamed one product unit in `website/manifest.yaml` (a legitimate content change). From then on, every Skill call except dev-build-astro is blocked:

```
[tamdoma][BLOCK][verification-gate] Checker complaint checker:architecture-compliance:8a2770b1f4f88f55 is unresolved for phase direct-mode. Re-run its skill to resolve it.; Checker complaint checker:markdown-leak-dist:318ab235abab9eb4 is unresolved for phase direct-mode. Re-run its skill to resolve it.; Checker complaint checker:href-gate:ca6a1ffb4dfcb6cb is unresolved for phase direct-mode. Re-run its skill to resolve it.; Checker complaint checker:schema-conformance:f5927450eea00d27 is unresolved for phase direct-mode. Re-run its skill to resolve it.
```

- Re-answering: `record-residue-acceptance.ts --report <fresh --print-report> --answers <4 × "good enough">` returned `recorded: [all 4], open: [], refused: []`. The block stayed.
- The hook's recovery ("Re-run its skill") was followed: dev-build-astro ran an evidence-only gate rerun with a fresh handoff (the old one was refused by `log-collision`). The dispatch completed with `completion_outcome: passed`. The gate runner reported the same four gates failing plus one new one (composition-coverage), and wrote `gate_runs` records. But no new triage problems were recorded, `pending_verification_gates` is absent, and the four old problems were neither retired nor rebound. `residueDisposition` still returns `{ status: "void", current: false }` for all four, so the block stays.

## Location

Skill admission (PreToolUse Skill) in direct mode: `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/hooks/infrastructure/residue-triage.ts` `residueDisposition()`, and `.claude/workflow/scripts/record-residue-acceptance.ts`.

## Reproduction

1. Run dev-build-astro so that some checker gates fail and record triage problems with manifest bindings.
2. Answer them "good enough" with `record-residue-acceptance.ts`. Skills now run.
3. Commit any change to `website/manifest.yaml` (for example, rename one unit).
4. Invoke any non-dev-build-astro skill. Result: BLOCK verification-gate as above.
5. Answer the same problems "good enough" again. Result: recorded, still BLOCK.
6. Rerun dev-build-astro (evidence only, fresh handoff). Result: dispatch passed, no new problems, still BLOCK.

Seen once, reproducible from state.

## Expected behavior

Not provided by the reporter as a decision. The operator expects some route to clear accepted complaints after a legitimate manifest change: answering again, a rerun that records replacement problems, or a documented operator command.

## Urgency

High for the affected project. Every record, design and deploy skill is blocked in direct mode, so business-record amends, design-record updates and the deploy-record skill cannot run. Operator answers are recorded but have no effect, which is misleading. Workaround: none supported. Editing `.hook-state.json` by hand was not tried. Site code changes still ship through git push and Workers Builds outside the skills.

## Suspected cause

Agent view, supported by reading the code:

- In `residueDisposition()` (`.claude/hooks/infrastructure/residue-triage.ts`), an acceptance is current only if `bindingsCurrent(problem)` holds. `bindingsCurrent` calls `manifestCurrent(bindings)`, which compares `fileSha(website/manifest.yaml)` with `problem.bindings.manifest.sha`.
- `problem.bindings` is frozen when the problem is recorded, so after any manifest edit the comparison can never pass again. A new acceptance only re-stamps `bindings_sha` over the same stale bindings.
- Contributing: in direct mode `phaseIsHistory` never applies, so the closed-phase escape does not help.
- Contributing: a passing dev-build-astro rerun neither retires nor supersedes old checker problems, because no new problems were recorded.
- `verification-gate-failure.ts` then blocks every Skill whose skill does not match the problem's skill (`isGateRerun`).

Files read: `.claude/hooks/infrastructure/residue-triage.ts` (`residueDisposition`, `bindingsCurrent`, `manifestCurrent`, `attemptCurrent`), `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`, `.claude/workflow/scripts/record-residue-acceptance.ts` (header and answer parsing), `.claude/hooks/infrastructure/hook-state-tracking.ts` (`listPendingVerificationGates`). These are the consumer's installed copies, not the framework source checkout.

Not inspected: the skill-completion code path that decides whether a gate rerun records or supersedes checker problems (`.claude/hooks/posttool/skill-completion.ts`). Why this rerun recorded no problems is not established.

Related reports:
- Tamdoma/tamdoma-framework#492 (closed): same class, an acceptance bound to the dist build voided by a legitimate rebuild in a blueprint walk. This report is the manifest binding in direct mode.
- Tamdoma/tamdoma-framework#339 (closed): accepted residue blocking every dispatch through a freshness re-check.
- Tamdoma/tamdoma-framework#792 (closed): a passing gate rerun cannot supersede failed records.

Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 (limit 30), "residueDisposition manifest" (limit 10), "residue acceptance void" (limit 10). No open report covers this.

## Source: Tamdoma/tamdoma-framework#995

# DONE-log collide guard in pretool-skill.ts refuses re-dispatching a batch handoff whose owned units drifted (complete but not revisions_current)

Source: Tamdoma/tamdoma-framework#995
URL: https://github.com/Tamdoma/tamdoma-framework/issues/995

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-18-outcome-store-attempt-idempotent.md

Unverified intake.

## Observation

Operator-approved removal report: remove or narrow the DONE-log collide guard at `.claude/hooks/pretool/pretool-skill.ts:401-450`. The guard refuses re-dispatching a batch handoff whose DONE log survives while units it owns have drifted (complete but not `revisions_current`), so those units cannot be re-dispatched.

The lesson's second 2026-10-18 case: on a cadence-capture resume, the re-dispatched b9 batch worker rewrote site-4 `04-content/evidence` files. That drifted the recorded `artifact_revision` for 22 complete units owned by b11/b12/b13, which then failed coverage. Their DONE logs still sat at `log_path`, so the pending filter skipped their handoffs and the units could never be re-dispatched.

## Location

`.claude/hooks/pretool/pretool-skill.ts:401-450` (runAdmission, rule `log-collision`). Workflow: batch handoff re-dispatch, for example `run-satellite-cadence-capture.ts --from-stage` resume.

## Reproduction

1. A batch handoff completes and writes a DONE log at its declared `outputs.log_path`.
2. A later write (for example a sibling batch worker's shared-file rewrite) changes bytes of a unit that handoff owns, so the unit stays `complete` in `unit-outcomes.json` but reads not `revisions_current`.
3. Re-dispatch the same handoff. pretool-skill blocks with `log-collision: Declared log path already holds a DONE log`.

Frequency: Not provided. Seen in the cadence-capture live run named in the lesson.

## Expected behavior

Not provided beyond the request: the drifted units can be re-dispatched.

## Urgency

Drifted units cannot be re-dispatched, so coverage stays incomplete and the phase cannot advance. Known workaround from the lesson: delete the DONE log of each handoff that owns a dropped unit before resuming.

## Suspected cause

Supported hypothesis. The guard at `pretool-skill.ts:401-450` reads only the declared log's outcome (`readLogFacts(...).outcome` is DONE or PARTIAL, else raw frontmatter `result`/`status`) and the owning dispatch's `completion_outcome`. Its only exemption is `completion_outcome === 'blocked'`. It does not read the unit-outcomes store, so a handoff whose units the store holds complete but not `revisions_current` still collides. Contributing condition: `recordOutcomes` in `.claude/skills/_shared/scripts/unit-outcomes.ts:633-641` never re-records a unit a same-key attempt already completed ("post-completion drift voids it through revisionsMatch instead"), and `storeAdjustedOutcome` keeps such units from reading complete, so the only path to fresh revisions is a new attempt, which this guard refuses while the DONE log exists. The lesson's "Applied" note (commit 3b4839b156, `log_fingerprint` in the record key) covers the first case (same-id redelivery after a deleted DONE log), not this guard.

Whose view: reporter (operator request and lesson) and agent (code read).

Files read: `.claude/hooks/pretool/pretool-skill.ts:380-465`, `.claude/skills/_shared/scripts/unit-outcomes.ts:600-680`, `learnings/history/2026-10-18-outcome-store-attempt-idempotent.md`, grep hits for `revisions_current` (`unit-outcomes.ts:58,924-926,1032`, `.claude/hooks/infrastructure/residue-triage.ts:55,419`).

Not inspected: the `--from-stage` pending filter in `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, and whether any current resume path deletes DONE logs of handoffs owning drifted units. A resume path that already prunes those logs would make this guard unreachable in that case.

Related reports: Tamdoma/tamdoma-framework#496 and #433 (closed, same `log-collision` guard blocking re-dispatch, but caused by a new cycle reusing handoff ids, not unit drift). Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-11-29` (limit 50), "log-collision DONE log" (limit 10), "drifted units DONE log" (limit 10).

## Source: Tamdoma/tamdoma-framework#996

# Source-regex hook-shape pins in hook-runtime-overhead.test.ts and verification-gates.test.ts refused the reviewed-pages-stay-complete F2 repair (755fca9c4) with runtime behavior unchanged

Source: Tamdoma/tamdoma-framework#996
URL: https://github.com/Tamdoma/tamdoma-framework/issues/996

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-21-source-regex-hook-shape.md

Unverified intake.

## Observation

Operator-approved removal report: remove the source-regex hook-shape pins in `.claude/hooks/tests/hook-runtime-overhead.test.ts:78-95` and `.claude/hooks/tests/verification-gates.test.ts:583-763`. They refused commit 755fca9c4, the reviewed-pages-stay-complete F2 repair that moved step commits behind a shared completion path with runtime behavior unchanged.

From the lesson (2026-11-19 entry): `bun run framework:verify` failed on 755fca9c4. Four tests across the two files failed because they read the old wrapper count, function names and guard text. The same four failures reproduced in the two files alone and passed after commit 11b1175ac updated their source anchors. The runtime tests in `posttool-skill.test.ts` and `promotion-recheck.test.ts` passed on the same change, including fail-open Git handling, a failing gate that prevents promotion and progression, and an accepted close that progresses.

## Location

- `.claude/hooks/tests/hook-runtime-overhead.test.ts:78-95` (test "skill-completion wraps commitStepOutputs in a fail-open boundary")
- `.claude/hooks/tests/verification-gates.test.ts:583-763` (bypass, shell-safety, ordering, guard-text and fail-closed source checks over `.claude/hooks/posttool/skill-completion.ts`, `posttool-core.ts` and `.claude/hooks/infrastructure/verification-gates.ts`)
- Command: `bun run framework:verify` at merge verify

## Reproduction

1. Restructure `.claude/hooks/posttool/skill-completion.ts` so the step-commit call or verification calls move or rename without changing runtime outcomes (as the F2 series ending at 755fca9c4 did).
2. Run `bun run framework:verify`, or the two test files alone.
3. The source-anchor tests fail while the runtime tests pass.

Frequency: seen once at the 755fca9c4 merge. Further frequency not provided.

## Expected behavior

Not provided beyond the request: a refactor with unchanged runtime behavior is not refused by these tests.

## Urgency

A behavior-preserving change to the shared completion path fails merge verify until the source anchors are hand-updated (as 11b1175ac did). Known workaround: update the anchors in the same change.

## Suspected cause

Supported hypothesis. The pinned tests read source text, not behavior: they `readFileSync`/`readRepoFile` the hook sources and assert `indexOf` order of call names (`consumeVerificationGates(`, `evaluateSkillCompletion(skillName`, `evaluateVerificationDisposition({`, `processProgression(completion.progression`), exact guard strings (`logPath && (failureEvidence === null || gateExcused) && effortEligible`, `emit('WARN', 'shared-promotion-failed'`), a call count of exactly one `commitVerifiedStepOutputs(` call site, and an open `try {` before that call. Any rename, move or call-site split reads red even when runtime outcomes hold. Contributing condition: runtime tests already cover the same ordering and fail-open behavior (per the lesson), so these pins add a second, text-shaped check over the same guarantees.

Note: `git show --stat 755fca9c4` changes one line in `skill-completion.ts` ("fix: require a log for reviewed writer outcomes"). It is the head of the F2 series (94310a6683, 4a1580accd and others) that moved the step commits, and the verify ran at that head.

Whose view: reporter (operator request and lesson) and agent (code read).

Files read: `.claude/hooks/tests/hook-runtime-overhead.test.ts:60-110`, `.claude/hooks/tests/verification-gates.test.ts:575-770`, `learnings/history/2026-10-21-source-regex-hook-shape.md`, `git show --stat` of 755fca9c4 and 11b1175ac, `git log` 755fca9c4~6..755fca9c4.

Not inspected: the runtime test bodies in `.claude/hooks/tests/posttool-skill.test.ts` and `.claude/hooks/tests/promotion-recheck.test.ts`, and whether every guarantee pinned in lines 583-763 (for example the `skipVerificationGates` absence, `execSync` absence, `process.execPath` use) has a runtime counterpart. A pinned guarantee with no runtime test would not be covered after removal.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-11-29` (limit 50), "source regex hook-runtime-overhead" (limit 10), "verification-gates.test.ts source" (limit 10), "source shape pin" (limit 10).

## Source: Tamdoma/tamdoma-framework#958

# Builds spawned inside bun test inherit NODE_ENV=test and emit dev-shaped bytes

Source: Tamdoma/tamdoma-framework#958
URL: https://github.com/Tamdoma/tamdoma-framework/issues/958

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-12-01-node-env-test-leaks-into-builds.md

Unverified intake.

## Observation

`bun test` exports `NODE_ENV=test` into the test process. A harness that spawns a production build (astro/vite-class toolchains) with `env: { ...process.env }` inherits it; vite reads it as development mode and svelte compiles a dev client graph, so the emitted chunks differ byte-wise from real production bytes. In the emdash-offer-production-hub leaf the approved-side build emitted a 36 kB dev-shaped svelte runtime (legacy-mount exports) while the production twin emitted the 26 kB production runtime, failing the compare fingerprints with no product cause. Probe builds outside `bun test` were byte-stable.

## Location

Test harnesses under `.claude/skills/` that spawn `astro build` (or any vite-based build) from inside `bun test` and compare the output against production-built bytes. Concrete fixed instance: `.claude/skills/dev-build-emdash/test/helpers/offer-hub-publish.ts` `buildApprovedDist`, fixed in the leaf by deleting `NODE_ENV` from the spawn env. `startProductionEmDash` already forces `NODE_ENV=production` with a comment citing this mechanism. Other spawn sites were not audited.

## Reproduction

Build the same astro project twice, once through plain `bun script` and once from inside a `bun test` file passing `...process.env`; hash the emitted `client.*.js` chunk. 100% reproducible in the leaf's fixture.

## Expected behavior

Harness-spawned production builds emit production bytes regardless of the runner's environment.

## Actual behavior

Dev-shaped output under `bun test` unless each spawn site strips or overrides NODE_ENV.

## Urgency

Low-to-moderate: the failure mode is a false compare mismatch costing hours of false diagnosis (chunk fingerprints diverge with no product diff). No known check guards other harnesses writing similar build-and-compare fixtures. Workaround: strip NODE_ENV per spawn site.
## Source: Tamdoma/tamdoma-framework#961

# Business write gate checks only symlinks and realpath, so a Bash hard-link alias of a from-client file can be written through Write/Edit

Source: Tamdoma/tamdoma-framework#961
URL: https://github.com/Tamdoma/tamdoma-framework/issues/961

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-01-copy-mode-hardlink-alias.md

Unverified intake.

## Observation

Lesson-triggered report. A hard link to a protected source file is a writable alias. Checks that only look for symlink components and resolve realpath do not see it, so a write through the alias changes the original.

The case still looks reachable:
- The Bash cp/ln mode classifier (`.claude/hooks/validation/classify-spec-bash-mutation.ts`) was deleted in commit 79465165dc ("Remove Bash PreToolUse enforcement surface, add lease-refresh observer"). Bash `cp -l` and `ln` are no longer gated.
- The Write/Edit business write gate guards `from-client` only through `hasSymlink` (`.claude/hooks/validation/business-write-gate.ts:104`) and the realpath classification in `resolveBusinessRealPath` (`business-write-gate.ts:203-229`). A hard link has no symlink component, and its realpath is its own path, so a hard-link alias outside `from-client` classifies as `inside-root`, not `inside-from-client`.

So a hard-link alias of a `from-client` file made through Bash and then written through Write/Edit would pass the gate and change the original.

## Location

- `.claude/hooks/validation/business-write-gate.ts` (Write/Edit business path classification)
- Bash surface after commit 79465165dc (no cp/ln mode classification)

## Reproduction

Not run in this pass. Steps from the mechanism:
1. Through Bash, `ln` or `cp -l` a file under the business `from-client` folder to a writable business path.
2. Write or Edit the new path.
3. Check the `from-client` original.

The lesson history records the original Bash-hook form (findings F3 and F8 in `issues/open/business-data-writes/info-gathering-business-writes/review-B.md`), where the real commands changed the protected original.

## Expected behavior

A write allowed by the business write gate does not change a `from-client` original.

## Urgency

Not provided. Impact: client-original source files can be changed silently through an alias. Low confidence on scope: if protection against Bash-made aliases is out of scope now that Bash is ungated, this case may count as stopped by the removal rather than a live defect.

## Suspected cause

Supported hypothesis (agent view): the gate identifies `from-client` files by path spelling and realpath only, which cannot detect a second hard-link name for the same inode. The contributing condition is the removal of the Bash cp/ln mode classifier, which had been the only place hard-link creation was checked. No `nlink` or inode check appears in `.claude/hooks/` business write code (grep for `nlink` and `.ino` found only `transcript-position.ts`).

Files read: `.claude/hooks/validation/business-write-gate.ts:90-115,195-235`, `learnings/history/2026-10-01-copy-mode-hardlink-alias.md`, `git show --stat 79465165dc`.

Not inspected: an end-to-end run of the alias steps against the current hooks, and whether another hook or session policy blocks Bash `ln`/`cp -l` into business paths. A run where Write to the alias is rejected, or where the original stays unchanged, would disprove this.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states, own reports since 2026-11-29 limit 60; "hard link business-write-gate" limit 10; "hardlink alias" limit 10).

## Source: Tamdoma/tamdoma-framework#962

# check-font-delivery.ts --dir <file> passes the existsSync guard and crashes with uncaught ENOTDIR instead of a usage error

Source: Tamdoma/tamdoma-framework#962
URL: https://github.com/Tamdoma/tamdoma-framework/issues/962

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-23-cli-dir-arg-existssync-passes-file.md

Unverified intake.

## Observation

`check-font-delivery.ts --dir <path>` guards the directory argument with `existsSync(dir)` only. A path that exists but is a regular file passes that guard, then `checkDir` calls `readdirSync(dir, { withFileTypes: true })`, which throws an uncaught `ENOTDIR` stack instead of the script's usage error (exit 2). The case was first seen as client-font-delivery review-A nit N1 at head `621b9c025e6c5d5ff0b9276fd60a40ad0cf12cef`, and the current source still has the same shape.

## Location

- `.claude/skills/_shared/scripts/check-font-delivery.ts:465` (`--dir` branch, `if (!existsSync(dir))`)
- `.claude/skills/_shared/scripts/check-font-delivery.ts:270` (`checkDir`, `readdirSync(dir, { withFileTypes: true })` with no further check)
- Caller: `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md:192` runs `bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir "<mockups_dir>"`.

## Reproduction

`bun .claude/skills/_shared/scripts/check-font-delivery.ts --dir <path to an existing regular file>`. Expected per source reading: uncaught `ENOTDIR` from `readdirSync`. Not run in this filing.

## Expected behavior

A `--dir` value that is not a directory is reported as a usage error with exit 2, the same as a missing path (`check-font-delivery: directory not found: <dir>`).

## Urgency

Low. Callers pass a mockups directory, so normal runs are unaffected. A wrong path that points at a file produces a stack trace instead of a clear CLI error. Workaround: pass a directory.

## Suspected cause

Supported hypothesis (agent): the guard answers "does the path exist", not "is it a directory". `existsSync` is true for files, and nothing between the guard at :465 and `readdirSync` at :270 checks the path type. The `--publish-dir` branch at :475 has the same `existsSync`-only guard, and `checkPublishDir` (:346) calls `collectHtmlPaths(dir, '', ...)`, which runs `readdirSync(join(root, sub))` at :335, so it likely fails the same way (inferred from source, not run).

Whose view: agent, from the lesson record and current source.

Files read: `.claude/skills/_shared/scripts/check-font-delivery.ts` (lines 255-290, 328-350, 440-490), `learnings/history/2026-09-23-cli-dir-arg-existssync-passes-file.md`, caller lines in `design-create-mockup/subroutines/finalize/variant-assembler.md:192` and `dev-lens-connector/subroutines/connectors/publish.md:83`.

Not inspected: the script was not executed, and other `_shared/scripts` CLIs taking a directory argument were not checked.

Related reports: Tamdoma/tamdoma-framework#265 (same script, different defect: `var()` font-family values, closed). Searched Tamdoma/tamdoma-framework, query "check-font-delivery dir", state all, limit 10, plus the filing account's reports since 2026-11-29, limit 50.

## Source: Tamdoma/tamdoma-framework#963

# SKILL.md bang-line test checks $ARGUMENTS form only on inject-context lines, so a new braced ${ARGUMENTS} bang line would pass unchecked

Source: Tamdoma/tamdoma-framework#963
URL: https://github.com/Tamdoma/tamdoma-framework/issues/963

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-13-arguments-brace-form-not-substituted.md

Unverified intake.

## Observation

A lesson recorded on 2026-09-13: in SKILL.md `!` lines the CLI substitutes only bare `$ARGUMENTS`, never braced forms such as `${ARGUMENTS}` or `${ARGUMENTS#/}`. `ARGUMENTS` is also absent from the `!` shell env. Under claude 2.1.268, 80 framework `cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` lines ran `cat <root>/` and failed `Is a directory`.

Today those braced `cat` lines are gone. No SKILL.md under `.claude/skills/` contains `${ARGUMENTS`, and every shipped `!` line is an inject-context line.

The only test that pins the `$ARGUMENTS` form is `.claude/hooks/tests/page-line-contract.test.ts`. It collects body lines with `INJECT_BANG = /^!`.*inject-context/` (line 20, used at line 34) and checks only those against `PAGE_LINE`, which requires `"$ARGUMENTS"` (line 13, checks at lines 40-67). A new `!` line that does not call inject-context and uses `${ARGUMENTS...}` is never collected, so it would pass this test.

## Location

Tamdoma framework, SKILL.md `!` (bang) startup lines under `.claude/skills/*/SKILL.md`, and the hooks self-test `.claude/hooks/tests/page-line-contract.test.ts`.

## Reproduction

Not reproduced. The mechanism from the lesson history: a SKILL.md `!` line that uses `${ARGUMENTS#/}` runs with the braced text unsubstituted under claude 2.1.268, so a `cat` of a repo-relative handoff path cats the repo root and fails `Is a directory`. No such line exists in the tree today.

## Expected behavior

Not provided.

## Urgency

Low today. No current SKILL.md line is affected. If a non-inject `!` line with a braced `${ARGUMENTS}` form is added, its skill would load wrong or empty startup context at dispatch with no test failure. Workaround: none needed for the current tree.

## Suspected cause

Supported hypothesis (low confidence): the `$ARGUMENTS` form is checked only as part of the strict inject-context page-line shape. Lines are selected by matching `inject-context` (page-line-contract.test.ts:20, :34), so the substitution rule is not checked for `!` lines of any other shape. The original 80 braced lines were removed, which closed the known case but not the shape.

Whose view: agent, from the lesson record.

Files read: `.claude/hooks/tests/page-line-contract.test.ts` (lines 1-80), `learnings/history/2026-09-13-arguments-brace-form-not-substituted.md`. Searched all `.claude/skills/**/SKILL.md` for `${ARGUMENTS` (none) and for `!` lines without `inject-context` (none). Grepped `.claude/hooks` tests for other `ARGUMENTS` checks: context-delivery, slot-render and parallel-execution-mandate tests use `$ARGUMENTS` in fixtures only and do not scan SKILL.md bang lines.

Not inspected or would disprove: `scan-skill-shape.ts` and other non-test scans were not read in full for a bang-line `$ARGUMENTS` rule. Whether current claude versions still skip braced substitution was not re-tested.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, filing account's reports since 2026-11-29 (limit 60), and keywords "ARGUMENTS bang line" (limit 10) and "page-line-contract" (limit 10).

## Source: Tamdoma/tamdoma-framework#964

# browser-owner.test.ts afterEach SIGKILLs every cleanup-list pid with no positive-pid guard; a pid 0 entry kills the test process group

Source: Tamdoma/tamdoma-framework#964
URL: https://github.com/Tamdoma/tamdoma-framework/issues/964

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-15-kill-zero-sends-signal-to-own-process-group.md

Unverified intake.

## Observation

`process.kill(0, sig)`, or a pid 0 entry in a cleanup list that `process.kill` consumes, signals the caller's whole process group. On 2026-10-15 this SIGKILLed `bun test` together with its `akrogon run-check`/`akrogon verify` wrappers under `systemd-run` (auditd caught `syscall=kill a0=0x0 a1=SIGKILL` from the test process itself). The leaf fixed that one case by moving the pm- link to `tmpDirs` (`69af6896b`).

The consumer that turned the placeholder into a group kill is unchanged. `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts:40-41`:

```ts
for (const { pid, dir } of cleanup.splice(0)) {
  try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ }
```

It kills every entry's `pid` with no positive-pid condition. Current pushers are lines 233, 303, 389 and 407. Lines 233 and 407 push `state.browserPid` read from a lane's state JSON, and line 303 pushes `pidsP[0]`. In the same library, `index.mjs:38` (`ensureWatcher`) refuses `pid <= 0`, but that is one path. `stopBrowsersByProfiles` at `index.mjs:175` takes pids from `/proc` entries, which never include 0.

## Location

`.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` `afterEach` cleanup, run by `bun test`, `akrogon run-check` and `akrogon verify`.

## Reproduction

Not reproduced in this pass. History case: a `cleanup` entry with `pid: 0` made `bun test browser-owner.test.ts` die with SIGKILL about 10 s in with no result lines, and the `akrogon verify`/`run-check` callers died the same way.

## Expected behavior

A cleanup entry never signals the test's own process group or its harness wrappers.

## Urgency

When it happens, the whole verify or run-check invocation dies with no result lines, and the failure looks like a harness crash rather than a test failure. No current pusher is known to pass 0, so the case needs a new placeholder pid or a lane state that reports 0. Workaround: Not provided.

## Suspected cause

Supported hypothesis: the cleanup consumer treats every `pid` as a live target, and Linux `kill(0, sig)` broadcasts to the caller's group. Contributing condition: nothing in the test suite or its checks refuses a literal pid 0 or a kill of an unvalidated pid in a cleanup list, so the 2026-10-15 class can recur through any new entry.

Whose view: agent, from the lesson and the files read.

Files read: `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` (lines 1-80, 222-234, 380-408), `.claude/skills/_shared/libraries/browser-owner/index.mjs` (lines 1-80, 160-180), `learnings/history/2026-10-15-kill-zero-sends-signal-to-own-process-group.md`.

Not inspected: the lane script that writes `browserPid` into its state JSON, so whether it can ever write 0 is unknown. Other test files with similar pid cleanup lists were not searched.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports created >= 2026-11-29 (limit 60), "process.kill cleanup" (limit 10), "browser-owner.test.ts" (limit 10), "process group kill" (limit 10).

## Source: Tamdoma/tamdoma-framework#965

# Miniflare dispatchFetch under bun skips its origin rewrite, and bun tests still construct Miniflare instances that can call it

Source: Tamdoma/tamdoma-framework#965
URL: https://github.com/Tamdoma/tamdoma-framework/issues/965

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-25-miniflare-dispatchfetch-under-bun.md

Unverified intake.

## Observation

Miniflare `dispatchFetch` silently bypasses its origin rewrite when run under bun. It relies on undici honoring a custom `dispatcher`, and bun's undici ignores that dispatcher, so hostname-dependent requests go to the URL's real host and fail DNS (`TypeError: getaddrinfo ENOTFOUND fixture-static.test` in the recorded case, while the same setup under node returned 200).

No `dispatchFetch` call remains under `.claude` today. The mechanism is still reachable: bun tests still construct Miniflare instances, so any new `.dispatchFetch(` call in bun test or harness code hits the same bypass.

## Location

- `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts:256-268`: the only hostname-dependent harness. It avoids `dispatchFetch` and fetches the server origin with an `MF-Original-URL` header. The reason lives only in a code comment there.
- `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts:30,86` and `.claude/skills/dev-cf-workers-deploy/test/upload-review-rejection.test.ts`: bun tests that load `miniflare` (`fixtures/upload-review-miniflare/package.json` pins `miniflare@5.20260926.1-alpha`) and construct `new Miniflare(...)`.
- `biome.json:3-4`: one grit plugin (`.claude/scripts/file-url-pathname.grit`), which covers only `new URL(..., import.meta.url).pathname`. Nothing covers a `dispatchFetch` call.

## Reproduction

Recorded case (leaf `emdash-cache-purge/scheduled-sweep-purge`, 2026-11-25): boot a worker under pinned `miniflare@5.20260926.1-alpha` in a bun test and call `mf.dispatchFetch("https://fixture-static.test/")`. Result: `getaddrinfo ENOTFOUND fixture-static.test`. Frequency: every call under bun with a hostname that does not resolve. Not reproduced in this pass.

## Expected behavior

A Miniflare dispatch in a bun test reaches the worker with the requested hostname, or fails in a way that names the cause rather than a DNS error for the test hostname.

## Urgency

Latent. No current test calls `dispatchFetch`, so nothing fails today. A new bun test that uses it fails with a misleading DNS error and costs a debug cycle. Known workaround: fetch the server origin directly with `MF-Original-URL: <full original url>` (and `redirect: "manual"` when redirect responses matter), as `worker-response.test.ts:263-268` does.

## Suspected cause

Supported hypothesis. Main condition: under bun, `undici.fetch(url, { dispatcher })` never calls the custom dispatcher's `dispatch`, so `dispatchFetch`'s origin rewrite never happens (probe recorded in the lesson history). Contributing condition: the constraint is recorded only as a comment in one test file and in the lesson, while Miniflare stays a dependency of bun tests, so nothing stops a new call.

Whose view: reporter (lesson) and agent.

Files read: `.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` (imports and 245-275), `.claude/skills/dev-cf-workers-deploy/test/media-range.test.ts` (Miniflare import and construction lines), `.claude/skills/dev-cf-workers-deploy/test/fixtures/upload-review-miniflare/package.json`, `biome.json`, `.claude/scripts/file-url-pathname.grit`, the lesson history file. `grep -rn dispatchFetch .claude --include=*.ts` matched only the comment in `worker-response.test.ts`.

Not inspected: miniflare's `dispatchFetch` source and bun's undici source in the installed versions. A bun or miniflare release that honors the dispatcher would disprove current reachability.

Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "dispatchFetch miniflare" and "miniflare bun", limit 10, plus the filing account's reports since 2026-11-29, limit 60).

## Source: Tamdoma/tamdoma-framework#967

# Leaf report and plan proof commands quote grep without -E using an unescaped |, so they match only a literal pipe and read as no hits

Source: Tamdoma/tamdoma-framework#967
URL: https://github.com/Tamdoma/tamdoma-framework/issues/967

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-28-quoted-grep-bre-literal-pipe.md

Unverified intake.

## Observation

Search commands quoted as proof in leaf `implementation/report.md` and `plan.md` files use `grep` without `-E`/`-P` while the quoted pattern holds an unescaped `|`. In basic regex `|` matches a literal pipe, so the command as written returns nothing, and an empty result reads the same as "no matches".

Original case: `remove-legacy-route` criterion 3 quoted `grep -rln "dev-anonymize-dom|blueprints/satellite-network.md|...|legacy-anonymizer" .claude package.json` (issues/closed/legacy-route-retirement/remove-legacy-route/implementation/report.md:116, also :117). A verbatim re-run gave zero hits. The report's hit list matched only the reviewer's `grep -rlnE` re-run.

The same form still appears in reports and plans written after the lesson (2026-09-28), for example:

- issues/closed/blepsis-cutover/chrome-tools-removal/implementation/report.md:33 (2026-10-05): criterion 4 proof `grep -n "personal|chrome-cdp|claude-in-chrome" .claude/docs/browser-default.md` → "no hits (exit 1). PASS." As written, this negative check cannot match anything. Line 30 uses the same form for criterion 1.
- issues/closed/log-contract/deliverable-obligations/implementation/report.md:31 (2026-10-10): `grep -n "extractDeliverablePathFromListItem|readDeliverablesCreatedPaths|MAX_DELIVERABLE_SCAN_FILES"`
- issues/closed/effort-guard-false-blocks/effort-evidence-lag/implementation/report.md:30 and plan.md:81, :96
- issues/closed/legacy-route-retirement/repair-shutdown-deploy/implementation/report.md:43
- issues/closed/satellite-network-simplify/satellite-content/content-batch/implementation/report.md:80
- issues/closed/skill-contradiction-fixes/write-content-contradictions/implementation/report.md:1121, :1135, :1213, :1255, :1316-1321
- issues/closed/homepage-variant-process/isolated-variant-workers/plan.md:83, :121
- issues/closed/placement-mix/placement-mix-rule/plan.md:12
- issues/closed/spaced-path-output/handoff-path-lines/implementation/report.md:54

Other reports in the same tree write `\|` (e.g. issues/closed/fetchmerge-lockfile-recovery/bun-only-lockfile/plan.md:35), which does alternate in GNU basic regex.

## Location

Leaf proof and evidence commands in `issues/**/plan.md` and `issues/**/implementation/report.md`, used by plan, implement, check and merge passes.

## Reproduction

1. Open any listed line.
2. Run the quoted command verbatim against the files it names.
3. Compare its output with the hit set or "no hits" the report states. For a negative check, the empty output does not show the searched terms are absent.

Frequency: about 25 lines across 11 leaf folders in issues/closed (count from a read-only scan of `grep "<pattern>"` with no E/P flag and an unescaped `|`).

## Expected behavior

A quoted proof command reproduces the hit set or the absence the report claims when re-run verbatim.

## Urgency

Silent. A positive claim with an unreproducible command still misleads a reviewer who trusts the quoted text. A negative "no hits → PASS" claim built on this form proves nothing, so a done criterion can pass with no evidence. Known workaround: the reviewer reruns the command as `grep -E` by hand, as in the original case.

## Suspected cause

Proof commands in reports and plans are written by models as text, and no pass re-runs them verbatim or checks their regex dialect. GNU grep treats `|` as literal in basic regex, so the command exits 1 with no output instead of failing loudly. Contributing condition: "no output, exit 1" is the result the author expects for a negative check, so it gets recorded as a pass.
Whose view: agent, from the lesson history and the listed lines.
Files read: learnings/history/2026-09-28-quoted-grep-bre-literal-pipe.md; the report and plan lines listed above (read-only regex scan of issues/**/plan.md and issues/**/implementation/report.md).
Not inspected: whether any listed claim's conclusion was actually wrong. The original case's conclusion was correct, and only the command was unreproducible. Not checked whether any check or merge step re-runs quoted proof commands. Finding such a step would disprove the "nothing re-runs them" part.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60, and "grep literal pipe", "quoted grep evidence", "proof command grep" limit 10 each).

## Source: Tamdoma/tamdoma-framework#969

# emdash fleet backup manifest schema can gain a required key without a version change, and no gate covers skill data schemas

Source: Tamdoma/tamdoma-framework#969
URL: https://github.com/Tamdoma/tamdoma-framework/issues/969

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-02-locked-backup-schema-evolution.md

Unverified intake.

## Observation

Lesson-triggered report. A new required manifest field added under the same schema version invalidates immutable retained backups, so the recovery reader fails on records already written. The lesson case (`deployed_commit_source` added as required with `_schema_version` still `1.0.0`) is fixed: the field is now optional (`.claude/skills/admin-emdash-fleet/data/backup-manifest.schema.json:5-9,18`).

The mechanism is still reachable:
- The manifest schema pins `_schema_version` to const `"1.0.0"` (`backup-manifest.schema.json:11`) and sets `additionalProperties: false`.
- The restore drill imports that same schema and validates every stored manifest strictly against it (`.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:19,312`). There is one schema for writer and reader.
- The only schema version gate, `test:schema-version-bumps` (`.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`, part of `framework:verify:cheap`), diffs only `.claude/schemas/` (lines 88, 104, 117). Skill `data/*.schema.json` files are not covered.

So a new key added to this schema's `required` array with no version change would pass verification and would make restore fail on backups already stored under the retention lock.

## Location

- `.claude/skills/admin-emdash-fleet/data/backup-manifest.schema.json`
- `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts` (restore reader)
- `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (`test:schema-version-bumps`)

## Reproduction

Not run in this pass. The lesson history records the original case: real object `sites/emdash-fleet-v0/20261002T102946Z/manifest.json` passed the earlier schema and failed the schema with the new required field (finding F6 in `issues/open/emdash-cms/emdash-operations/emdash-fleet-backup/review-B.md`).

## Expected behavior

A schema change that would reject already-written backup manifests does not pass verification unnoticed.

## Urgency

Not provided. Impact if it recurs: restore of locked backups fails validation even though the recovery data is intact. No live failure today.

## Suspected cause

Supported hypothesis (agent view): the writer and the restore reader share one strict schema with a fixed version const, and the version-bump gate only scans `.claude/schemas/`, so nothing ties a `required` change in this skill data schema to a version change or to a read of already-written records.

Files read: `backup-manifest.schema.json:1-40`, `run-restore-drill.ts:15-22,305-318`, `schema-producer-gate.ts` (path filters at 88, 104, 117), `package.json` (`test:schema-version-bumps`, `framework:verify:cheap`), `learnings/history/2026-10-02-locked-backup-schema-evolution.md`.

Not inspected: whether any test reads stored or fixture manifests written by an earlier schema, or whether another check covers `data/*.schema.json`. Either would weaken this report.

Related reports: Tamdoma/tamdoma-framework#302 (closed; same class of failure, a schema change breaking in-flight records, but on a different schema). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60; "backup manifest schema" limit 10 (none); "schema-version-bumps" limit 10 (#419, #212 unrelated).

## Source: Tamdoma/tamdoma-framework#970

# test-audit-design-impeccable run-fixtures exempts overused-font by substring, so a listed family like Aria suppresses an Arial finding

Source: Tamdoma/tamdoma-framework#970
URL: https://github.com/Tamdoma/tamdoma-framework/issues/970

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-23-substring-exemption-over-matches.md

Unverified intake.

## Observation

In the test-audit-design-impeccable fixture harness, `detect()` skips an `overused-font` finding when any family from the fixture's `client-fonts.json` is a substring of the lowercased `font-family` capture. A listed family that only contains part of an overused name, such as `Aria` against `Arial`, suppresses the finding even though `Aria` is not the family in use. First seen as design-facts-only review-A nit N2 at head `64843ba83`. The current source still has the same check.

## Location

- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts:143`: `if (exemptFonts.some((exempt) => family.includes(exempt))) continue;`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts:142` builds `family` from the whole `font-family:` value up to `;` or newline, lowercased.
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts:179` passes `clientFontFamilies(caseDir)` (lowercased `families` from `client-fonts.json`) as `exemptFonts`.
- Run by `package.json:33` `test:audit-design-impeccable`.

## Reproduction

Not run. Per source reading: a fixture whose `client-fonts.json` lists `Aria` and whose source has `font-family: Arial` produces no `overused-font` finding.

## Expected behavior

Only a family actually listed in `client-fonts.json` exempts the finding. Per the lesson, `Aria` does not exempt `Arial`.

## Urgency

Low. Affects fixture verdicts in the impeccable audit harness: a fixture can pass while a real overused font goes unflagged. Existing fixtures 15/16 pass because `Inter` matches exactly. No known workaround beyond choosing fixture family names that are not substrings of overused names.

## Suspected cause

Supported hypothesis (agent): `String.prototype.includes` on the full captured `font-family` value accepts any listed name that appears anywhere inside it, including inside a longer family name. The capture holds the whole comma-separated stack as one string, so a token boundary or per-entry comparison never happens.

Whose view: agent, from the lesson record and current source.

Files read: `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (lines 115-165, 179), `learnings/history/2026-09-23-substring-exemption-over-matches.md`, `package.json:33`.

Not inspected: the harness was not run, and other fixture harnesses that suppress findings by name were not checked. Whether the production audit (outside `test/`) uses the same exemption logic was not checked.

Related reports: none found. Searched Tamdoma/tamdoma-framework, queries "overused-font exemption" and "run-fixtures impeccable", state all, limit 10 each, plus the filing account's reports since 2026-11-29, limit 50.

## Source: Tamdoma/tamdoma-framework#972

# Test fixtures cast to contract types with `as unknown as` (e.g. ParsedHandoff) keep typechecking when the contract changes

Source: Tamdoma/tamdoma-framework#972
URL: https://github.com/Tamdoma/tamdoma-framework/issues/972

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md

Unverified intake.

## Observation

Test fixtures built as object literals are cast to contract types through `as unknown as <Type>`. That cast turns off excess-property and required-field checks, so a fixture keeps compiling after the contract gains or renames a required field. Schema validation is then the only net for fixture drift.

The original case (the `readinessDependencies` and `classifyReadiness` casts in `deploy-core.test.ts`) is gone. The same shape is still present in current tests, for example:

- `.claude/hooks/tests/deliverable-notice.test.ts:119-122` and `:228`: handoff literals `as unknown as ParsedHandoff`
- `.claude/hooks/tests/manual-phase-close.test.ts:252`, `held-files.test.ts:234`, `phase-close-commit.test.ts:233`, `step-commit-baseline.test.ts:188`, `step-commit-retry-ownership.test.ts:177,192`, `unit-verdict-blocks.test.ts:201,598`, `residue-gate-runner.test.ts:616`: `as unknown as ParsedHandoff` (interface at `.claude/hooks/types/index.ts:211`)
- `.claude/hooks/tests/republish.test.ts:79` and `.claude/skills/_shared/libraries/network-text/network-text.test.ts:45`: literals `as unknown as SatelliteNetworkConfig`

Counts: `as unknown as` appears 269 times across 88 tracked `*.test.ts` files. Not all are contract fixtures. The sites in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (:5360, :7175, :7210, :10288, :10290, :12814) are fetch stubs, timer stubs and optional module access, not contract fixtures.

`biome.json` has no rule covering these casts. Lint runs `biome lint .claude integrations shared` (package.json:18).

## Location

Framework test suites under `.claude/hooks/tests/` and `.claude/skills/**/test*/`, typechecked by `bun run hooks:typecheck` and linted by `bun run lint`.

## Reproduction

Per the lesson history: a contract field rename or added required field leaves `as unknown as`-cast fixtures typechecking. A current run against one of the sites above: Not provided.

## Expected behavior

Not provided.

## Urgency

No observed failure in production. Impact: tests whose fixtures no longer match the emitted contract shape can keep passing typecheck, so drift is found late or only by schema tests. Known workaround: Not provided.

## Suspected cause

Supported hypothesis. Inline fixture literals widen (`string` instead of literal unions, optional fields), so tests cast through `unknown` to satisfy the contract type. The cast also removes the compiler's shape checks against that contract. Contributing condition: no lint or typecheck setting in this repo reports the cast, so new fixtures repeat it.

Whose view: both (lesson record and agent inspection).

Files read: `learnings/history/2026-09-18-as-unknown-cast-test-fixtures.md`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (cited lines), `.claude/hooks/tests/deliverable-notice.test.ts:110-123`, `.claude/hooks/types/index.ts:211`, `biome.json`, `package.json:18`, grep of tracked `*.test.ts` files.

Not inspected: whether any listed fixture already diverges from its current contract type. A typecheck of each site without the cast showing no missing or extra fields would show no present drift (the mechanism would remain).

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: `as unknown as` (limit 10, no matching report), `fixture cast drift` (limit 10, none), and the filing account's reports since 2026-11-29 (limit 50, none covering).

## Source: Tamdoma/tamdoma-framework#973

# Variant when: keys are never checked against declared inputs or handoff fields, so removing a field leaves its when: conditions silently dead

Source: Tamdoma/tamdoma-framework#973
URL: https://github.com/Tamdoma/tamdoma-framework/issues/973

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-14-variant-when-dead-after-field-removal.md

Unverified intake.

## Observation

A lesson recorded on 2026-09-14 (leaf `strip-removed-field`): removing the `inputs.subroutines` handoff field left `inputs.variants[].when: {subroutines: [...]}` conditions in `write-content/SKILL.md` and `dev-build-astro/SKILL.md` that could never match again, with no error.

That case is gone. The same path is still open for any other field:

- `.claude/hooks/validation/validate-handoff-schema.ts:695-700` (`isManifestVariantActive`) and `:718-723` (`variantConditionMatches`) resolve each `when` key as `inputs[key]`, then `handoff[key]`. A key that names neither resolves to `undefined` and the variant is inactive.
- `.claude/hooks/infrastructure/handoff-resolver.ts:157-160` (`activeRequiredEntries`) uses the same `inputs[key]` then `draft[key]` lookup.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts:476-485` (`variantConditionIsDeterminate`) treats a `when` key that is neither a phase input nor one of `blueprint`, `skill`, `phase`, `route` as indeterminate, so the variant's required inputs are proven as a separate branch, with no error.
- The manifest shape check at `validate-handoff-schema.ts:505-527` only requires `when` to be an object. It does not check that each key names a declared input or a handoff field.

Live `when` keys today: `parked_handoff_role` (admin-create-resume-state), `blueprint` (design-create-compositions, dev-build-astro), `deploy_mode` (dev-cf-pages-deploy), `deploy_action` (dev-cf-workers-deploy), `scope` (test-audit-backlink-portfolio).

## Location

Tamdoma framework, SKILL.md input manifests (`inputs.variants[].when`), handoff validation (`.claude/hooks/validation/validate-handoff-schema.ts`), handoff resolution (`.claude/hooks/infrastructure/handoff-resolver.ts`) and the producer-consumer bindings check (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`).

## Reproduction

Not reproduced. From the lesson history: remove a handoff input or top-level field that a skill's `variants[].when` names. The variant's `required` inputs stop being enforced on every handoff, and no validator reports the dead condition.

## Expected behavior

Not provided.

## Urgency

No known live dead condition. If one of the five live `when` keys, or a future one, is removed or renamed, the variant's required inputs silently stop being required for that skill. A handoff missing them would then pass validation. Workaround: none.

## Suspected cause

Supported hypothesis: the variant matchers resolve `when` keys by lookup with an `undefined` result treated as "no match" (handoff schema, resolver) or "indeterminate" (bindings), and no manifest check ties a `when` key to a declared `inputs` key or a known handoff field. The lesson history also notes the original `subroutines` conditions were dead even before removal, because an array value was compared against a scalar.

Whose view: agent, from the lesson record.

Files read: `learnings/history/2026-09-14-variant-when-dead-after-field-removal.md`, `.claude/hooks/validation/validate-handoff-schema.ts` (505-527, 680-735), `.claude/hooks/validation/validate-producer-consumer-bindings.ts` (378-395, 460-495), `.claude/hooks/infrastructure/handoff-resolver.ts` (150-170), and the `variants[].when` blocks of the six SKILL.md files above.

Not inspected or would disprove: whether each of the five live `when` keys is a declared input of its own manifest was not checked. `scan-skill-shape.ts` and other contract scans were not read for a `when`-key rule. A scan that rejects undeclared `when` keys would disprove this.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, filing account's reports since 2026-11-29 (limit 60), and keywords "variant when condition" (limit 10) and "variantConditionMatches" (limit 10).

## Source: Tamdoma/tamdoma-framework#977

# bun test skips an afterAll registered inside a beforeAll that throws, and no repo check refuses that shape in test files

Source: Tamdoma/tamdoma-framework#977
URL: https://github.com/Tamdoma/tamdoma-framework/issues/977

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-18-afterall-inside-beforeall-skips.md

Unverified intake.

## Observation

Under `bun test` 1.4.4, an `afterAll` registered inside a `beforeAll` callback is skipped when that `beforeAll` throws. The cleanup it carries never runs on the setup-failure path. A probe in the bun-test-exit-cleanup leaf (2026-11-18) showed this:

- A file whose `beforeAll` registered `afterAll` and then threw produced no afterAll marker and left its fixture directory behind.
- The same registration fired when `beforeAll` succeeded.
- An `afterAll` registered at file scope ran after a `beforeAll` throw.

The leaf avoided the shape with a `try`/`catch` arm in `.claude/hooks/tests/validate-handoff-schema.test.ts` (`beforeAll` at :3435, catch calling `cleanupRouteFixtureSkill()` at :3481-3482, commit `6bc88ee8e1`).

Current state: the lesson's sort pass ran an AST scan over every `*.test.ts`/`*.fixtures.ts` that uses `afterAll`/`afterEach`. It found no `afterAll` or `afterEach` call inside a `beforeAll` or `beforeEach` callback today. Nothing in the repo refuses the shape: `biome.json` runs the recommended rules plus one grit plugin (`.claude/scripts/file-url-pathname.grit`), and no test was found that checks hook placement. A new test file can bring the shape back.

## Location

Any bun test file under the biome-covered trees (`.claude/hooks`, `.claude/skills`, `.claude/workspaces`, `.claude/workflow`, `.claude/scripts`, `integrations`, `shared`) that registers cleanup hooks during setup.

## Reproduction

History probe: a `beforeAll` that calls `afterAll(cleanup)` and then throws. The cleanup marker never appears and the fixture remains. Frequency: deterministic in the probe under bun 1.4.4. The local bun is now 1.4.5, and the behavior there was not re-probed.

## Expected behavior

Cleanup a test file arms for its setup also runs when that setup throws, so a failed setup leaves no fixture behind.

## Urgency

No current instance exists. If the shape recurs, a failing setup leaks its fixture directories or other setup state into the checkout or tmp, and the leak shows only on red runs. Known workaround: Not provided.

## Suspected cause

Supported hypothesis: bun's hook runner registers an `afterAll` added during a failing `beforeAll` but skips it on hook failure. Translating `process.on('exit', ...)` cleanup into a hook inside setup looks correct and passes every green run. Contributing condition: no lint rule or test inspects where cleanup hooks are registered, so the shape is caught only by reading.

Whose view: agent, from the lesson history and the files read. The "no current instance" finding comes from the sort pass's AST scan and was not repeated here.

Files read: `learnings/history/2026-11-18-afterall-inside-beforeall-skips.md`, `biome.json`, `package.json` (bun engine `>=1.3.4`, `@types/bun` 1.3.14), hook lines in `.claude/hooks/tests/validate-handoff-schema.test.ts`.

Not inspected: bun 1.4.5 behavior, and whether `beforeEach`/`afterEach` nesting behaves the same as `beforeAll`/`afterAll` (the probe covered only `afterAll` inside `beforeAll`).

Related reports: Tamdoma/tamdoma-framework#671 (closed: test files register `process.on('exit')` cleanup that bun test never runs). It is the earlier cleanup gap whose fix led to this lesson, a different mechanism. Searched Tamdoma/tamdoma-framework, all states: own reports created >= 2026-11-29 (limit 60), "afterAll beforeAll", "bun test cleanup hook" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#978

# On Bun 1.4.5, a default Bun.spawnSync child does not see process.env changes made after startup

Source: Tamdoma/tamdoma-framework#978
URL: https://github.com/Tamdoma/tamdoma-framework/issues/978

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-25-bun-spawn-sync-env-snapshot.md

Unverified intake.

## Observation

In the copy-review-record canonical-path regression test, the fixture set `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` in the test process. The child seal started with a default `Bun.spawnSync` call (no `env` option) did not see those values and could not find the fixture. With `env: { ...process.env }` (commit `6c36f405d2`), the child found it.

A probe on Bun 1.4.5 set one variable after startup. A default `Bun.spawnSync` child printed it as absent. A child given an explicit `env` printed the new value, and so did a default `node:child_process.spawnSync` child. All three exited 0 (leaf artifact `implementation/check-recheck-b-bun-spawn-env-1795568310405-3439024.log`). The lesson sort repeated it on 2026-12-01 on Bun 1.4.5: after `process.env.B09_PROBE='set'`, a default `Bun.spawnSync` child printed "absent". `bun --version` in this repo prints 1.4.5.

## Location

Test files that assign `process.env` after startup and start Bun children with `Bun.spawnSync`. 39 `*.test.ts` files under `.claude`, `integrations` and `shared` both assign `process.env.X =` / `process.env[...] =` and call `Bun.spawnSync`. 29 `Bun.spawnSync` calls in those files pass no `env`, for example:

- `.claude/workflow/scripts/check-unit-outcome-proof.test.ts:362` (`bun run-unit-outcome-proof.ts` child, in a file that sets `CLAUDE_PROJECT_DIR` at `:254` and `:536`)
- `.claude/skills/dev-build-emdash/test/write-profile.test.ts:1029,1057` (`write-policy.ts` child, in a file that sets `TEST_EMDASH_*` at `:30-31,38-39`)
- `.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts:335` (`bun -e` child, in a file that sets `SATELLITE_REVIEW_CAPTURE_STUB`, `AUDIT_SATELLITE_LIGHTHOUSE_VERSION` and `PATH` at `:96,109,196`)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1592,1624,1641,3130` (in a file that sets `CLAUDE_PROJECT_DIR` and `CF_WORKERS_*` at `:805-806,1081-1082`)
- `.claude/hooks/tests/client-voice-spine.test.ts` (10 calls, for example `:207`)

## Reproduction

1. On Bun 1.4.5, in a running process, set `process.env.B09_PROBE = 'set'`.
2. Run `Bun.spawnSync` with no `env` on a child that prints `B09_PROBE`.
3. The child reports it absent. With `env: { ...process.env }` it prints `set`.

Reproduced twice (2026-11-25 and 2026-12-01).

## Expected behavior

Not provided.

## Urgency

A test whose child depends on a variable the test changed fails before it reaches the behavior under test, and the failure looks like a fixture or product defect. In the history case it cost a diagnosis round. Workaround from the lesson: pass `env: { ...process.env }` to the call.

## Suspected cause

Supported hypothesis (reporter and agent) for the mechanism. On Bun 1.4.5, `Bun.spawnSync` with no `env` gives the child an environment that does not include `process.env` changes made after startup. `node:child_process.spawnSync` in the same process does include them. Many test files change `process.env` at module top or in test bodies and also start children without `env`, so a child that reads one of the changed variables gets the startup value.

No supported hypothesis about which current call sites are affected. The 29 calls listed were found by a text scan. Six were opened: `satellite-trial.test.ts:129,131`, `prepare-briefs-live-plan.test.ts:81` and `client-voice-spine.test.ts:207` run `git`/`tar` children that do not read the changed variables. For `check-unit-outcome-proof.test.ts:362`, `write-profile.test.ts:1029` and `chain-recorded-audit.test.ts:335`, it was not confirmed whether the child reads a changed variable. The next evidence needed is, per call, whether the child reads any variable the file changes before the call.

Whose view: both.

Files read: `learnings/history/2026-11-25-bun-spawn-sync-env-snapshot.md`, and the cited lines of `step-commit.test.ts`, `failure-path-close.test.ts`, `satellite-trial.test.ts`, `prepare-briefs-live-plan.test.ts`, `client-voice-spine.test.ts`, `deploy-core.test.ts` (workers), `check-unit-outcome-proof.test.ts`, `write-profile.test.ts`, `chain-recorded-audit.test.ts`, `page-records-e2e.test.ts`.

Not inspected: the leaf artifact log, Bun release notes or source for this behavior, and the remaining scanned call sites. A default `Bun.spawnSync` child that sees a post-startup change on Bun 1.4.5 would disprove the mechanism.

Related reports: Tamdoma/tamdoma-framework#974 (open, a different mechanism: module-top `CLAUDE_PROJECT_DIR` assignments leak across files in multi-file `bun test` runs). Tamdoma/tamdoma-framework#851 (closed, a different mechanism: `spawnSync` with `env: {}` has no PATH). Searched Tamdoma/tamdoma-framework, all states: `spawnSync env` limit 10, `--author @me created:>=2026-11-29` limit 60.

## Source: Tamdoma/tamdoma-framework#981

# Lesson-triggered: committed generator outputs regenerated before a rebase can land stale; the two current generated files both have freshness checks

Source: Tamdoma/tamdoma-framework#981
URL: https://github.com/Tamdoma/tamdoma-framework/issues/981

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-12-checksums-after-rebase.md

Unverified intake.

## Observation

Lesson case (2026-09-12, leaf skill-frontmatter-sweep): `.claude/hooks/checksums.json` was regenerated before a rebase. The rebase changed `tests/test-input-manifest-vocabulary.ts`, so the committed file kept the pre-rebase hash (`510eb98d…` vs actual `b264641f…`). That file and its generator were removed in commit 70cb76dfcc.

The lesson sort named two committed generator outputs as still reachable:

- `.claude/workflow/skill-dependencies.yaml`, written by `.claude/workflow/scripts/generate-skill-deps.ts:16,155` (`bun run generate:deps`). The sort noted that `.claude/hooks/tests/receiving-contract-draft.test.ts:449-465` compares only the `input_producers` key set.
- `.claude/skills/dev-cf-pages-deploy/data/deploy-error.schema.json`, written by `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts:7,14` (`bun run skills:generate-schemas`). The sort found no freshness check.

Inspection of the current tree contradicts both "no full check" claims:

- `.claude/workflow/scripts/contracts-verify.ts:949-990` regenerates `skill-dependencies.yaml` in memory and compares the full normalized content (ignoring only the generated header and `last_updated`), failing with `skill-dependencies.yaml is stale` (:1079-1084). `contracts:verify` runs in `framework:verify:cheap` and `hooks:verify:core` (package.json:197, :216).
- The generator for `deploy-error.schema.json` rewrites only `properties.error_code.enum` from `HALT_CODES`. `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts:485-488` asserts that enum equals `HALT_CODES` as a set. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6191-6193` asserts the same for the workers copy.

These are the only two generator scripts in package.json (:15, :207).

## Location

Committed generator outputs and the verify path: `contracts:verify`, `framework:verify:cheap`, `hooks:verify:core`, the dev-cf-pages-deploy and dev-cf-workers-deploy test suites.

## Reproduction

Not provided. No current stale-output case was found.

## Expected behavior

Not provided.

## Urgency

No current impact found. A stale committed output for either named file would fail an existing check in the verify path. Known workaround: Not provided.

## Suspected cause

No supported hypothesis for a current defect. The lesson mechanism (a generator run before a rebase leaves its committed output stale when the rebase changes generator inputs) is real. The reachable case named for this report is contradicted by the evidence above: both named outputs have a freshness comparison in the verify path. Evidence needed next: a committed generated file whose generator is not in package.json and has no freshness comparison, or a key ordering or element-order change in `deploy-error.schema.json` that the set comparison would not catch and that matters to a consumer.

Whose view: both (lesson record and sort evidence from the reporter; contradiction from agent inspection).

Files read: `learnings/history/2026-09-12-checksums-after-rebase.md`, `.claude/workflow/scripts/generate-skill-deps.ts` (:1-30, :145-165), `.claude/hooks/tests/receiving-contract-draft.test.ts:440-470`, `.claude/workflow/scripts/contracts-verify.ts` (:945-1000, :1068-1085), `.claude/skills/dev-cf-pages-deploy/scripts/libraries/generate-schemas.ts`, `package.json` (generator and verify scripts), grep of both deploy-core tests for `HALT_CODES`.

Not inspected: committed generated files produced by scripts not listed in package.json, and whether every merge path runs `contracts:verify` and the deploy test suites before landing.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: `skill-dependencies.yaml stale` (limit 10, none), `generated rebase stale` (limit 10, none), and the filing account's reports since 2026-11-29 (limit 50, none covering).

## Source: Tamdoma/tamdoma-framework#982

# Child bun test console output omits (pass) lines when CLAUDECODE is set, so console-line assertions over a child run depend on the host env

Source: Tamdoma/tamdoma-framework#982
URL: https://github.com/Tamdoma/tamdoma-framework/issues/982

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-11-19-bun-child-pass-lines-hidden.md

Unverified intake.

## Observation

During planning for timed-out-case-keeps-its-root (#705), a scratch probe under bun 1.4.4 ran `bun test --timeout=300 ./late.fixture.ts` from a Claude Code session with `CLAUDECODE` set. The console printed `(fail) case 1` and `^ this test timed out`, but no `(pass)` line for the two passing cases. The same command under `env -u CLAUDECODE -u AGENT` printed `(pass) case 2` and `(pass) case 3`. With `--reporter=junit --reporter-outfile=j.xml`, all three `<testcase>` entries appeared in declaration order, and the timed-out one carried `<failure type="TimeoutError" ...>`.

Current state: no test or script in the repo matches `(pass)`/`(fail)` text in a child `bun test` run's output. A `git grep -F` for `(pass)` and `(fail)` in `*.ts`/`*.mjs` found only unrelated `pass` variables. The one test that reads per-case results from a child run, `.claude/skills/admin-satellite-discard/test/late-case.test.ts:29-37`, reads them from `--reporter=junit --reporter-outfile`. Nothing in the repo refuses a new test that asserts on a child's console lines.

## Location

Any test or script that spawns `bun test` and reads per-case results from the child's stdout/stderr.

## Reproduction

From the history: run a child `bun test` on a file with passing cases and one timed-out case, once with `CLAUDECODE` set and once with it unset (`env -u CLAUDECODE -u AGENT`). With it set, the `(pass)` lines are missing. Frequency: consistent in the probe. The local bun is now 1.4.5, and this was not re-probed.

## Expected behavior

A test's verdict does not depend on whether the suite runs under an agent env (Claude Code) or a plain shell.

## Urgency

No current instance exists. If the shape recurs, such a test passes for one runner and fails for another. Seats run under Claude Code and operators may run from a plain shell, so the red or green would not reproduce across them. Known workaround: Not provided.

## Suspected cause

Supported hypothesis: bun's console reporter picks its output based on environment variables such as `CLAUDECODE`/`AGENT`, so the console stream does not report every case for a child run started from an agent session. Contributing condition: no repo check looks at how a test reads a child run's results, so this depends on the author knowing the reporter behavior.

Whose view: agent, from the lesson history, the files read and the grep.

Files read: `learnings/history/2026-11-19-bun-child-pass-lines-hidden.md`, `.claude/skills/admin-satellite-discard/test/late-case.test.ts` (child spawn and JUnit read lines). The history itself notes that planning found no reachable case.

Not inspected: bun's reporter source for the exact env variables and conditions that switch the output, bun 1.4.5 behavior, and akrogon-side tooling outside this repo that may parse bun console names.

Related reports: none found. #705 (closed) is the case whose planning surfaced this, not this mechanism. Searched Tamdoma/tamdoma-framework, all states: own reports created >= 2026-11-29 (limit 60), "CLAUDECODE bun test", "junit reporter", "pass lines" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#983

# Model-written breakpoint CSS can pair max-width: X with min-width: X, which both match at X, and rendered captures sample only 360/390/1024/1440

Source: Tamdoma/tamdoma-framework#983
URL: https://github.com/Tamdoma/tamdoma-framework/issues/983

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-29-media-range-pairs-need-exclusive-bounds.md

Unverified intake.

## Observation

Two media queries meant to split one range, `@media (max-width: X)` and `@media (min-width: X)`, both match at exactly X. In the original case, site-nav's styles.ts emitted a `max-width: 70rem` / `min-width: 70rem` pair. At 1120px every nav surface on pinned-bar pages was `display: none` at once. On pinned and static pages, the `position: fixed` menu panel was forced visible with no non-JS way to close it.

That emitter is gone. The pooled path was retired in e3cef45a3f, and .claude/skills/dev-render-satellite/templates/styles.ts:98 now emits only a `prefers-color-scheme` query. A read-only scan of `.claude` (no node_modules) found the same-bound pair only in test fixture strings in .claude/skills/_shared/libraries/page-measure.test.ts (e.g. :135 and :141). Breakpoint CSS is still written by models in Astro builds, mockups and site-design packages, and no check found in this pass looks for a `max-width`/`min-width` pair at the same bound. The rendered satellite captures measure at fixed widths only: `CAPTURE_WIDTHS = [360, 1440]` and `HEADER_MEASURE_WIDTHS = [360, 390, 1024, 1440]` (.claude/skills/_shared/libraries/satellite-site-capture.ts:31-32). A split at any other pixel, such as 1120px, is never rendered.

## Location

Model-written stylesheets: dev-build-astro builds, design-create-mockup variants and satellite site-design packages. Rendered review capture in .claude/skills/_shared/libraries/satellite-site-capture.ts.

## Reproduction

1. Write a stylesheet containing `@media (max-width: 70rem) { ... }` and `@media (min-width: 70rem) { ... }` that hide/show complementary nav elements.
2. Load the page at exactly 1120px wide (70rem at a 16px root).
3. Both rule sets apply. Run the same page through the rendered satellite capture widths: none of them lands on 1120px.

Frequency: the original case was found once in review (review A F2). No current non-test instance was found.

## Expected behavior

Not provided. Per the lesson, exactly one of two partitioning queries matches at the split point.

## Urgency

When it happens, a visitor at one specific viewport width sees no navigation, or a fixed menu panel covering the page. Review screenshots at the sampled widths look correct. No current instance is known. Known workaround: Not provided.

## Suspected cause

Main condition: `max-width: X` and `min-width: X` are both inclusive, so a hand-written "complementary" pair overlaps at X. Contributing conditions: the breakpoint CSS that ships is written by models, not emitted from a tested template. The rendered review samples a fixed width set, so it only sees the overlap when X is one of 360, 390, 1024 or 1440px. The original repair pinned the emitted literals in a test (variant-geometry.test.ts per the history), but that emitter has since been retired.
Whose view: agent, building on the lesson history.
Files read: learnings/history/2026-09-29-media-range-pairs-need-exclusive-bounds.md; .claude/skills/dev-render-satellite/templates/styles.ts:90-105; .claude/skills/_shared/libraries/page-measure.test.ts:125-145; .claude/skills/_shared/libraries/satellite-site-capture.ts:31-36; .claude/skills/dev-build-astro/kit/typed-mobile-nav-template.astro (single `min-width: 1024px` query, no paired bound); scan of `.claude` for files holding both `max-width: X` and `min-width: X` (only page-measure.test.ts, plus impeccable-design-contract/reference/adapt.md:279/:295, which pairs an `img sizes` value with a `<picture>` source and is not a stylesheet pair).
Not inspected: consumer-built sites and saved site-design packages outside this repo, where the model-written CSS actually lives. A scan of those would confirm or rule out a live instance. The test-audit-design-impeccable and finished-site-review checks were not read in full, so a same-bound check there would disprove the "no check" part.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60, and "media query overlap", "min-width max-width", "70rem" limit 10 each; #373/#382 are phone-menu overlap defects with a different mechanism).

## Source: Tamdoma/tamdoma-framework#986

# Portal and Formspark integrations interpolate ids into request paths unencoded, so an id with /, ? or # hits a different route

Source: Tamdoma/tamdoma-framework#986
URL: https://github.com/Tamdoma/tamdoma-framework/issues/986

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-12-encode-url-path-params.md

Unverified intake.

## Observation

Request paths in the portal and Formspark integrations are built with raw `${...}` template interpolation of ids. An id containing `/`, `?` or `#` changes which route the request hits, so the failure surfaces as a remote 404 (`PortalApiError`, `FormsparkApiError`) rather than a client-side error naming the bad id.

Current sites:

- `integrations/portal/commands/pull-request-responses.ts:12`: `` `/info-requests/${requestId}` ``, where `requestId` is the caller's `--request-id` argument (:6).
- `integrations/portal/commands/pull-client-credentials.ts:41`: `` `/clients/${clientId}/vault/${credentialId}/reveal` ``, where `credentialId` comes from splitting the caller's `--credential-id` argument (:32-34). `clientId` (:30, :41) comes from the portal session exchange.
- `integrations/formspark/update-run.ts:299`, `:380`, `:381`: `` `/forms/${entry.form_id}` `` for GET and PATCH.
- `integrations/formspark/provision-run.ts:151`, `:165` (and `:257`): `` `/forms/${entry.form_id}` ``, where `form_id` is read from the local receipt entry (`integrations/formspark/receipt.ts:21`).

The request helpers pass the path through as-is: `portalRequestJson` concatenates `baseUrl + normalizePath(basePath, route)` and calls `fetch` (`integrations/portal/shared.ts:24-28`, `:50-64`). The Formspark client builds `` `${root}${path}` `` (`integrations/formspark/client.ts:72`, `:124`).

## Location

`bun run integration portal pull-request-responses`, `bun run integration portal pull-client-credentials`, and the Formspark update and provision runs under `integrations/formspark/`.

## Reproduction

Not provided. Per the lesson history, the original finding was a review nit: server-issued opaque ids are safe today, and a caller-supplied id with `/`, `?` or `#` retargets the request.

## Expected behavior

Not provided.

## Urgency

Low while ids are server-issued opaque values. Impact when a malformed or hand-edited id reaches a site: a wrong request to a different route and a misleading 404 or 400. For the Formspark PATCH sites, the request writes to whatever route the id resolves to. Known workaround: Not provided.

## Suspected cause

Supported hypothesis. Ids from CLI arguments and local receipt files are interpolated directly into path segments, and neither request helper treats the route as anything other than a literal string. The original review kept it as a nit because current ids are opaque, so the sites stayed unchanged.

Whose view: both (lesson record and sort evidence from the reporter, request-helper behavior from agent inspection).

Files read: `learnings/history/2026-09-12-encode-url-path-params.md`, `integrations/portal/commands/pull-request-responses.ts`, `integrations/portal/commands/pull-client-credentials.ts:1-50`, `integrations/portal/shared.ts:20-75`, `integrations/formspark/update-run.ts:295-301,376-383`, `integrations/formspark/provision-run.ts:148-167`, grep of `integrations/formspark/client.ts`, `receipt.ts` and `provision-run.ts` for `form_id` and URL building.

Not inspected: whether `requireArg`, the receipt schema or the Formspark create step constrain id characters, and other integrations outside `portal` and `formspark`. A character constraint on these ids at their source would make the sites unreachable.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: `encodeURIComponent` (limit 10, #127 and #111, unrelated), `portal request path` (limit 10, none), and the filing account's reports since 2026-11-29 (limit 50, none covering).

## Source: Tamdoma/tamdoma-framework#989

# readUrlPolicy accepts any non-empty .build-origin.json base, so a malformed base surfaces as SITEMAP_DIRTY_LOC or HEAD_TAG_MISMATCH instead of SITEMAP_ORIGIN_MALFORMED

Source: Tamdoma/tamdoma-framework#989
URL: https://github.com/Tamdoma/tamdoma-framework/issues/989

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-29-partial-record-validation-misroutes-finding.md

Unverified intake.

## Observation

`readUrlPolicy` (.claude/skills/_shared/libraries/file-route/index.js:85-125) validates the `.build-origin.json` record. It rejects an empty `base` only (:103-104). `site` is URL-parsed and checked for an http(s) protocol (:101-102, :105-113), and `format` and `trailing_slash` are checked against fixed lists (:115-122). Any non-empty `base` string passes, and `fileUrl` folds it into every built URL (:70-77, which prepends `/` when it is missing). A garbage base then surfaces downstream as `SITEMAP_DIRTY_LOC` or `HEAD_TAG_MISMATCH` (verify-sitemap.js:45, :124) instead of `SITEMAP_ORIGIN_MALFORMED`, so the finding points at the pages instead of the record.

The original case was in `verify-sitemap.js` `readBuildOrigin`. The check has since moved to the shared file-route library, and the gap moved with it. The verify-sitemap fixture list (.claude/skills/dev-build-astro/scripts/verify-sitemap.js:406-408) covers a malformed record, a missing format and a bad site, but not a bad base.

## Location

.claude/skills/_shared/libraries/file-route/index.js `readUrlPolicy`, shared by dev-build-astro verifiers: verify-sitemap.js:7, verify-nav-closure.js:140, verify-href-gate.js:172, verify-schema-conformance.js:361.

## Reproduction

1. In a built dist, write `.build-origin.json` with a valid `site`, `format` and `trailing_slash` and a malformed `base` (e.g. `"not a path?x"`).
2. Run the dev-build-astro sitemap verify on that dist.
3. Findings name `SITEMAP_DIRTY_LOC` / `HEAD_TAG_MISMATCH` rather than `SITEMAP_ORIGIN_MALFORMED`.

Frequency: Not provided. Not run in this pass. Steps come from the code paths above.

## Expected behavior

Per the history, plan D2 of the original leaf names "unparseable site/base" as `SITEMAP_ORIGIN_MALFORMED`. A malformed `base` is reported under that finding.

## Urgency

Low. Per the history, the gate still fails closed, so the impact is diagnostic precision: the operator is pointed at page URLs instead of the build-origin record. Known workaround: inspect `.build-origin.json` by hand when sitemap/head findings look systematic.

## Suspected cause

Main condition: the validator checks only the field it parses for navigation (`site` via `new URL`). `base` gets only an emptiness test, so an unchecked field flows into URL building and the downstream checks. Contributing condition: the fixture set has no bad-base case, so the routing gap is not exercised.
Whose view: agent, building on the lesson history.
Files read: learnings/history/2026-09-29-partial-record-validation-misroutes-finding.md; .claude/skills/_shared/libraries/file-route/index.js:1-125; .claude/skills/dev-build-astro/scripts/verify-sitemap.js:40-50, :120-126, :371-410; callers found by grep of `readUrlPolicy`.
Not inspected: which writers produce `.build-origin.json` (pattern-astro-config-template.mjs, emdash config). If every writer can only emit a well-formed base, the reachable case narrows to hand-edited or foreign dists. Not run against a fixture.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60, and "readUrlPolicy base", "SITEMAP_ORIGIN_MALFORMED", "build-origin base" limit 10 each).

## Source: Tamdoma/tamdoma-framework#992

# Fixed and pid-named paths directly under os.tmpdir() are still written in verify-script-execution.js self-test and browser-owner dir registry

Source: Tamdoma/tamdoma-framework#992
URL: https://github.com/Tamdoma/tamdoma-framework/issues/992

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-22-predictable-tmpfile-symlink.md

Unverified intake.

## Observation

A lesson recorded on 2026-09-22: a file under `os.tmpdir()` named from a fixed string plus the pid is guessable, and `writeFileSync` follows a symlink pre-created at that name, so another process on the same host can redirect the write. The original site, the factory-update commit body, is fixed: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:1180` now uses `mkdtempSync(path.join(tmpdir(), "factory-body-"))`.

The same path shape is still written elsewhere:

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js:874-875` (self-test) sets `SCRIPT_EXECUTION_STUB_STATE` to `os.tmpdir()/script-execution-stub-${process.pid}.json` and `SCRIPT_EXECUTION_STUB_OPS` to `os.tmpdir()/script-execution-ops-${process.pid}.txt`. The stub adapter `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` writes them with `writeFileSync(STATE_PATH, …)` (line 60) and `appendFileSync(OPS_PATH, …)` (line 26). Its fallback when the env var is unset is the fixed `tmpdir()/script-execution-stub-state.json` (line 22).
- `.claude/skills/_shared/libraries/browser-owner/index.mjs:69` uses the fixed directory `tmpdir()/tamdoma-browser-dirs`. `registerRuntimeDir` (lines 76-81) runs `mkdirSync(DIR_REGISTRY, { recursive: true })`, then `appendFileSync` of `<owner key>.dirs` inside it. The owner key holds a random UUID (line 64). `.claude/skills/_shared/libraries/browser-owner/reaper.mjs:123-155` reads that registry file after the owner dies and runs `rmSync(dir, { recursive: true, force: true })` on each listed dir that passes `underTmp`.

## Location

Tamdoma framework: the `dev-build-astro` script-execution gate self-test (`verify-script-execution.js` and its stub `fixtures/script-execution-gate/bin/blepsis.mjs`), and the shared browser-owner library (`_shared/libraries/browser-owner/index.mjs`, `reaper.mjs`).

## Reproduction

Not reproduced. From the lesson history: pre-create a symlink at the predictable path under the shared temp directory before the process runs. The process's `writeFileSync` or `appendFileSync` then writes through the link to its target.

## Expected behavior

Not provided.

## Urgency

Low. These are local tools run by one user, which is why the original case was recorded as a review nit. On a host with other local users or processes, the self-test's stub state and ops writes can be redirected through a symlink at a guessable name. For the browser-owner registry, the per-owner file name is not guessable, but the parent directory name is fixed, so a pre-existing `tamdoma-browser-dirs` directory or symlink owned by someone else would receive the registry writes. Workaround: none needed on a single-user host.

## Suspected cause

Supported hypothesis: the factory-update fix changed that one site only. Other scripts still build scratch paths as `join(tmpdir(), <literal>)` or `<literal>-<pid>` with no `mkdtemp`-created parent, and nothing in the repo flags that shape.

Whose view: agent, from the lesson record.

Files read: `learnings/history/2026-09-22-predictable-tmpfile-symlink.md`, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (1176-1184), `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (865-900, plus grep of the two env vars), `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` (grep of writes and env vars), `.claude/skills/_shared/libraries/browser-owner/index.mjs` (55-110), `.claude/skills/_shared/libraries/browser-owner/reaper.mjs` (115-160).

Not inspected or would disprove: no repo-wide search was made for other `join(tmpdir(), …)` write targets, so more sites may exist. `underTmp` in `reaper.mjs` was not read, so how far a planted registry entry could reach is unknown. Tests `page-measure-runtime.test.ts:194` and `page-measure.test.ts:1188` also read the fixed registry path and were not inspected further.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, filing account's reports since 2026-11-29 (limit 60), and keywords "tmpdir symlink" (limit 10), "tamdoma-browser-dirs" (limit 10) and "verify-script-execution" (limit 10). The hits for the last search are about other gate behavior.

## Source: Tamdoma/tamdoma-framework#1001

# fill-local dev boot can compile home/sitemap routes before src/emdash/entry-ids.json exists (theoretical; vite scan window unproven)

Source: Tamdoma/tamdoma-framework#1001
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1001

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The emdash-directory-lane leaf (issues/open/emdash-suite-truth/emdash-directory-lane) considered and then reverted a product change to `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (an absence-only compile placeholder for `src/emdash/entry-ids.json` written before the dev-server boot). The motivating theory: generated home and sitemap routes statically import `src/emdash/entry-ids.json` (kit pattern `pattern-emdash-home-route.astro:23`), whose real content fill-local writes only after its PUT round-trips complete (fill-local.ts writes it around line 503, after the server is already up). A vite dependency scan or early compile reaching either route during the boot window would hit a missing file. Whether this actually kills or degrades the dev server was never observed: the only vite ENOENT/ENOTEMPTY errors on record came from a deliberately-broken negative fixture where entry-ids.json is expected never to exist, and the one directory-run failure attributed to this (fill-local exit 1 under parallel load) is equally or better explained by the 240 s cold-boot deadline under contention. The race window is theoretically narrow because vite compiles routes lazily and nothing fetches `/` before the fill completes in normal conversion order.

## Location

`.claude/skills/dev-build-emdash/scripts/fill-local.ts` (boot sequencing) and `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-home-route.astro` + the sitemap route (static entry-ids.json import). Surfaced inside `bun test ./.claude/skills/dev-build-emdash/test/` directory runs of the framework verify.

## Reproduction

Not provided — the defect has never been reproduced. The reverted placeholder was written on inference, not on a witnessed crash. A reproduction would be a fill-local boot whose dev.log shows a missing entry-ids.json compile failure on the home or sitemap route in a project with a VALID seed.

## Expected behavior

If the race is real, fill-local should either write entry-ids.json before boot or boot ordering should make the compile impossible before the write. If it is not real, no change is needed.

## Urgency

Low to unknown. No failure has ever been attributed to this mechanism with evidence. Workaround if it ever fires: none needed in practice, since the reverted placeholder was never in any released state. Filed because review of the emdash-directory-lane leaf (review-B F3) required the theory to leave the leaf's scope through the door rather than land as an unproven product change.

## Suspected cause

No supported hypothesis — the mechanism is structurally plausible (static import of a file that does not exist until after boot) but unwitnessed, and the evidence that motivated the placeholder was traced to unrelated noise. Evidence needed next: a dev.log or test output showing a missing-entry-ids compile error in a valid project, or a deliberate probe that forces vite to compile the home route before fill-local's write and observes the consequence. Whose view: agent (leaf review pass). Files read: fill-local.ts (base and placeholder versions), pattern-emdash-home-route.astro, build-seed.ts, the leaf's review-B.md F3 discussion. Not inspected: emdash package internals of vite/astro dev boot sequencing; whether astro pre-compiles routes at startup in this template. Related reports: none found (search "entry-ids fill-local", open+closed, limit 8).
