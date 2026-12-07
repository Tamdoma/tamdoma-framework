# Plan: cut-heavy-hooks-shared

## Read first

- `brief.md` and `design.md` in this leaf folder; standing design `/home/ivan/.akrogon/releases/517a3622ab4232b1ade7b43d20510288ca7bc806/skills/chart-issues/assets/standing-design.md` (proof-order line, model-choice line).
- The merged sibling's precedent: `issues/open/lean-tests/test-trim/cut-heavy-emdash/plan.md`, `implementation/nominate-heavy.ts`, `implementation/heavy-cases.json` and `implementation/report.md` — the same leaf shape already planned, implemented and reviewed; its nomination script is the form to follow for this area.
- `docs/reference-index.md` → `.claude/hooks/AREA.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`; the skill docs of each owned skill folder before cutting its tests.
- `learnings/LESSONS.md` — mechanisms that bind this leaf: bulk trims end with a structural scan plus per-file test-count reconciliation because green cannot see orphaned dead code (2026-12-06, array row trim orphans); never trim `test.each` arrays with brace-matching tools blind to the invocation shape (same); never signal a process outside this leaf's runs (2026-12-06); `bun test -t` joins describe and test titles with a plain space and a non-matching filter yields 0 pass 0 fail (2026-12-05); a fixture server on the main thread hangs a blocking `spawnSync` child that calls back — host in a Worker thread or keep calls in-process (2026-09-26, binds port-0 mock replacements); never wrap heavy promises in async `.rejects` (2026-11-21); `bun test <path>` needs the `./` prefix (2026-09-13); `NODE_ENV=test` leaks into spawned builds (2026-12-01, binds the factory-update fixtures if they spawn anything).
- `issues/verify-runs.jsonl` in the main checkout `/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl` (untracked, absent from the worktree) plus the first-leg log the nomination reads (D1).
- Live wiring: `package.json` (`framework:verify:cheap`, `framework:verify:core`, lane members and the owned script lines), `hooks:selftest`'s ignore list, `.claude/hooks/tests/verify-on-demand.txt`, `.claude/hooks/tests/verify-aliases.test.ts` (ownership and shape pins recomputed live).
- The design's own file:line pointers as starting evidence, re-verified live: `schema-spine.test.ts` stage 8-9 `astro build` near `:361-373`, `composition-spine.test.ts` `:1643`, `csp-spine.test.ts` stage 4 `:218-236`, `media-intake-spine.test.ts` `:1464,1552`, all confirmed present on the base tree.

## Gap decisions

- D1 — The nomination reads merge run `fd76d3cc-4900-4114-becb-e047d0fa584f` (verify-area-lanes land, sha `396c2a3b`), log `issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log`, the same log cut-heavy-emdash's nomination uses. Reason: heavy-out unwired the spine files, the `_shared` browser files and the other heavy targets out of verify before its own land, so the base land run `1fc531db` (sha `90707fc3`, the literal "latest green land") cannot time the files this leaf exists to cut; fd76d3cc's full first leg ran them wired. Rejected: the base land log — it leaves the deletion targets uncovered for time, the failure emdash's D1 already rejected. Run id and sha are recorded in `implementation/heavy-cases.json` as criterion 1 requires.
- D2 — Runner seconds come from the nomination log's lane timings where the log measures them; only an owned runner the log does not measure is timed once live through `akrogon run-check`. Runners already wired to `true` (`test:motion-probe`, `test:port-parallel`) and the never-wired e2e specs are recorded as unmeasured, which the nomination design explicitly allows. Rejected: re-timing every runner live — it re-pays exactly the cost this leaf removes (emdash D2's rejected alternative).
- D3 — Criterion 3's "area's lanes" run is one `akrogon run-check` after the cut chaining the surviving owned script lines plus `hooks:selftest`, sequential with `--no-exit-on-error`; per-case seconds come from bun's own output and each owned runner's wall time from the log. Reason: this leaf's owned scripts sit in nearly every lane mixed with the sibling cut leaves' files, so no lane subset is "this area"; a full `framework:verify` at implement time mostly re-runs unowned heavy cases the in-flight sibling leaves have not cut yet, measures nothing the criterion needs beyond owned cases, and the merge verify recomposes everything anyway. Rejected: full `framework:verify` as the proof run.
- D4 — Replacement cases land in the fast remnants of the same files the cut reduces: the form-delivery slow-route/`submit_timeout` classifier case in the reduced `verify-form-delivery.test.ts` (the only other file in that folder is the product module); the wrong-purchase-identity refusal in the surviving fast files of `dev-cf-domain-purchase/test/` (`purchase-approval.test.ts`/`purchase-domains.test.ts`, reduced not deleted, per the design's "in the existing purchase tests, not copies"); the rollback replacement inside the reduced factory-update fixture suite; the extract-template-family fast `spawnSync` stage stays in its own spine file on tiny input. Reason: criterion 4 demands an existing wired file of the same area with no new file, and these files are certain to survive because they carry the fast stages the design keeps. Rejected: cross-area hosts (violates the same-area clause) and pinning a file the same diff deletes.
- D5 — No L1 one-time end-to-end proof: this leaf deletes and reduces; it builds, boots and browses nothing itself and changes no tool that does, so L1's trigger never fires here. Rejected: a farewell run of the spines "for the record" (emdash D9's rejected alternative; the spines' red/green history already lives in merge logs).
- D6 — `implementation/` holds the nomination script as `nominate-heavy.ts` and its output as `heavy-cases.json`, matching the sibling leaf's names, so the reviewing seat reads one shape across the four cut leaves. Rejected: inventing leaf-specific artifact names.

## Criteria proofs

### C1 — nomination script and output in `implementation/`

Proof form: reviewing seat's reading plus one recorded validation run. The artifact is a one-shot leaf lifecycle file — a permanent test of it violates the no-stacking rule, and no kept test or step can observe a leaf artifact, so forms two through four do not hold.

- Observation: `implementation/heavy-cases.json` and `nominate-heavy.ts` read by the reviewing seat — the named run id and sha (D1), per-file build/boot/browser file:line evidence (direct, helper or spawned, followed to the call), per-case seconds from the log for cases of 5 s or more, per-runner seconds (D2), uncovered-for-time paths listed and still read. One recorded run through `akrogon run-check` validates the output: JSON parses, every evidence line resolves inside its file, every listed path is tracked; log cited in `implementation/report.md`.
- Size: minutes for the read-and-confirm pass; seconds for the validation run.
- Rerun trigger: rerun only if review rejects the nomination's completeness.

### C2 — build/boot/browser cases and runners deleted; the four spines lose build stages and keep fast stages; mock doubles named with times

Proof form: recorded run plus the reviewing seat's read of the diff. A deletion is a diff fact; the re-nomination of C6 is the mechanical sweep, the green lane run of C3 proves the surviving fast stages still pass, so no separate test form holds.

- Observation: the diff showing every C1-listed build/boot/browser case, runner and stage gone or reduced — `schema-spine`, `composition-spine`, `csp-spine`, `media-intake-spine` keeping their fast stages on tiny pre-built input; each surviving in-process port-0 mock double named in `implementation/report.md` with its measured seconds from the C3 run.
- Size: seconds to read the diff; the lane run is C3's.
- Rerun trigger: none — merge-time evidence.

### C3 — 5 s rule applied; no per-case timeout above 10000; lanes green fast

Proof form: recorded run — the criterion names its own observation. No permanent test form: the K2/K3 ongoing locks are `verify-scoped-collapse`'s and a local permanent guard would duplicate them.

- Observation: the D3 run after the cut, log in `implementation/report.md`, showing no owned case or runner at 5 s or more; a diff-scoped scan in the same run showing no surviving owned file carries `}, <n>)` or `timeout:` above 10000. Condition check per the condition rule: the only decision that could violate the no-timeout condition is D4's host choice, and it cannot — the hosts are existing fast files with no overrides, and the same scan catches any violation in the same run. Reduced slow spines (`ia-spine` 131 s, `client-voice-spine` 66 s, `phase-advance-replays` 164 s, `fixture-weave-recorder-repair` 293 s, `release-drop.test.ts` 45 s, the factory-update runner 365 s) show their before/after seconds for C8.
- Size: minutes.
- Rerun trigger: the owned scripts rerun inside `framework:verify` on every merge.

### C4 — only-catcher replacements in the same diff, green on head, red under plant

Proof form: recorded run for the plants and greens; reviewing seat's reading for the only-catcher mapping. The replacements' criterion proof is the scratch-worktree plant run made once (form one); a permanent test of a test is meaningless, so forms two through four do not hold for the proof — the replacement cases themselves then live on as ordinary fast cases inside existing files.

- Observation: per replacement, `implementation/report.md` names the failure the deleted case, runner or stage caught (the design's list as floor: the form-delivery false `submit_timeout`, the factory rollback, the purchase-identity refusal, the extract-template-family broken-template-scalars spawn, plus whatever the nomination's per-deletion row check adds), the replacement case title and host file (D4), the green-on-head run log, the scratch-worktree plant log showing the same case red, each under 5 s in the C3 run. Every other deleted case with another catcher names that catcher.
- Size: minutes per plant; a handful of plants.
- Rerun trigger: redo a plant only if review rejects its causal fit; the replacements rerun inside `framework:verify` on every merge.

### C5 — titles name the wrong outcome; smallest input; no new test file

Proof form: reviewing seat's reading backed by a recorded file-count sweep. The title/input-quality judgment is a model choice with no one-right-answer source, so no script check can hold it; the no-new-file half is a diff fact.

- Observation: `git diff --name-status` over the leaf range in a recorded run showing zero added test-file paths, log cited; replacement titles read by the reviewing seat against criterion 5's naming rule.
- Size: seconds for the sweep; minutes for the read.
- Rerun trigger: none.

### C6 — re-run nomination clean after the cut

Proof form: recorded run — the criterion names its own observation. The ongoing lock (K1) belongs to `verify-scoped-collapse`, so no permanent form is added here.

- Observation: the nomination re-run post-cut through `akrogon run-check`, output in `implementation/report.md`, listing no build/boot/browser call in owned files; any surviving hit is itself the failure the run exposes.
- Size: minutes over fewer files.
- Rerun trigger: none — one-time post-cut evidence.

### C7 — wiring lines edited in the same diff; fixtures and helpers swept

Proof form: recorded run plus reviewer reading; the ongoing half is already covered by the kept wiring test `verify-aliases.test.ts` inside cheap (form two — it recomputes ownership, ignore lists and script-shape pins live from the tree, so a wrong wiring edit fails cheap with no new case).

- Observation: the diff showing emptied scripts set to `true` (never a lane line), the `verify-on-demand.txt` line removals and the `hooks:selftest` ignore-entry edits in the same commits as their file deletions; the implement-end `akrogon verify` cheap receipt green (the wiring test inside it); the fixture/helper sweep run over every surviving tracked reader giving the same result before and after, logs cited.
- Size: seconds for cheap; minutes for the reader sweep.
- Rerun trigger: the wiring test reruns inside cheap on every merge.

### C8 — counts and seconds in the report

Proof form: reviewing seat's reading. A count table in a lifecycle file has no one-right-answer check beyond the rows and logs it cross-references.

- Observation: the counts block in `implementation/report.md` — deleted count and summed seconds, before/after seconds of each reduced case or runner, count of replacements — cross-read against the C1 output and the C3 log.
- Size: minutes.
- Rerun trigger: none.

### C9 — `Test-Change` per deleted or modified test file, written by script

Proof form: existing lifecycle machinery plus reviewer reading — akrogon's phase move refuses a modified or deleted test file no trailer names (`src/phase.ts`), so a missing line blocks mechanically.

- Observation: leaf-branch commit messages carrying one `Test-Change: <exact path> <verdict citing this leaf's rule>` line per touched test file, generated by the throwaway script whose invocation is recorded in `implementation/report.md`; completeness enforced by the phase-move gate.
- Size: minutes.
- Rerun trigger: none.

### C10 — grouped commits with recorded scope

Proof form: reviewing seat's reading of the leaf-branch `git log` against `implementation/report.md`. No test form holds for commit structure.

- Observation: one commit per coherent group in the design's order (replacements proven first, then catchers, then heavy cases by seconds descending, then the 5 s list), each group recorded in the report as completed scope.
- Size: minutes.
- Rerun trigger: none.

## Docs

- No agent or human doc line is affected at planning scope: `docs/reference-index.md`'s IA-spine line stays accurate (the file survives reduced), `.claude/hooks/AREA.md`'s `hooks:selftest` description stays generic, and a planning grep over `docs/`, `.claude/guides/`, `.claude/agents/` found no reference to the deletion candidates. Implementation re-greps skill kit docs before each deletion and edits in the same diff any line that names a deleted file or runner (same obligation as the sibling leaf; the guides stale-kit-docs lesson).

## Red run

Red run: none. This leaf adds no test file at planning and no product behavior — its product is deletions, reductions, wiring edits and fast replacement cases decided once in code by the implementing session, and `implement: inline` makes no violation proof at planning. Every criterion's proof is a recorded run produced during implementation (nomination validation, the lane run, plant runs, sweeps, the cheap receipt) or the reviewing seat's reading of `implementation/report.md`, the diff and the commit trailers; no existing done-criterion test exists to run red.

## Implementation notes

- 2026-12-07 (B, F4): add the missing kept capture observation for the newly committed schema, 404, CSP and composition build recordings, using the recovered original capture commands with existing Bun/Astro tools in scratch. Design “Fixtures and recordings” requires capture-command provenance and Scoped verify Q4 L1 requires the run-check log. This preserves D5's refusal of a farewell suite build and adds no recurring test.
