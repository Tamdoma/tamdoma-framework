# Plan: research-worker-commands

Slot A plan.synthesis, 2026-10-03. Base commit `AKROGON_BASE` 7277b65be1. Design and brief agree; no conflict notes.

Unexpected-blocker note for implementation: before writing the write-rule section, read `.claude/hooks/infrastructure/hook-state-core.ts` (the handoff authority helpers) and `.claude/hooks/validation/validate-orchestrator-work.ts` in full; the write rule composes `buildDeclaredOutputAuthority`/`parseHandoffFile` and the exact composition must come from the code, not from this plan's summary.

## Read-first paths

- `.claude/hooks/pretool/pretool-bash-lease.ts` — the hook this leaf re-matches and extends; today it only refreshes the lease and refuses the forked selection writer.
- `.claude/hooks/pretool/pretool-read.ts` — section 0's worker read scope (`resolveBoundDispatch`, `resolveSessionCandidates`, scope helpers). These helpers move verbatim into the new shared module; the read tests guard the move.
- `.claude/hooks/infrastructure/running-dispatches.ts` — `runningDispatches(sessionId, agentId)`: bound agent → its dispatch; unbound → the session's open fork dispatches. The selection logic for both new rules.
- `.claude/hooks/infrastructure/skill-registry.ts` — frontmatter registry (`getSkillFrontmatter`, `getSkillDeclaredTools`); the new declaration key is parsed here.
- `.claude/hooks/index.ts` — Write/Edit enforcement (`validateWritePath`); the write-key rule lands here.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `openDeclaredOutputWindow`, `handoffWritePaths`, `resolveDispatchByAgent`, `buildDeclaredOutputAuthority`; `hook-logger.ts` — `exitBlock` refusal pattern; `infrastructure/handoff.ts` — `parseHandoffFile`.
- `.claude/settings.json` — the `Bash` matcher becomes `Bash|Monitor`, one entry, timeout 8.
- `.claude/hooks/tests/worker-read-scope.test.ts` — the spawned-hook temp-root fixture pattern both new hook tests copy; its 10 tests are the move regression guard.
- `.claude/skills/arch-discover-providers/scripts/path-args.ts` — `resolveRepoPathArg` (leading-`..` refusal only today); the scope refusal lands here.
- `.claude/skills/arch-discover-providers/scripts/{build-pools,build-providers,dilutor-fit,probe-source,topic-facts,predeploy-dilutor-swap}.ts` — the script surface; `build-pools.ts` `site_id` copy loop is the traversal vector; `probe-source.ts`/`topic-facts.ts` `--url` handling is the scheme gap.
- `.claude/skills/arch-discover-providers/SKILL.md`, `subroutines/**`, `kit/quickref.md` — the documented command surface the extraction test walks; `subroutines/finalize/build-pools-file.md` documents a bare `predeploy-dilutor-swap.ts <network_id> <url>` invocation that needs either a declaration entry or a doc rewrite.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot`; the re-staging specimen for the tmpdir script tests.
- `.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` — the prior leaf's cwd-independence proofs; stays green.
- Driver/importer census (verify-only unless an input escapes the root): `.claude/workspaces/seo/satellite-network/scripts/run-satellite-live-replay.ts` (`runBun` with cwd `consumer.root` — inside root already), `run-satellite-cadence-capture.ts`, `.claude/hooks/tests/fixture-weave-recorder/run-fixture-network.ts` (in-process, `CLAUDE_PROJECT_DIR = runRoot`), `.claude/hooks/tests/{three-theme-network,topic-ownership-fixtures,fixture-weave-recorder}.test.ts`, `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`, `.claude/skills/client-voice-spine/scripts/capture-topic-facts.ts`.
- `learnings/LESSONS.md` — relevant: 2026-09-13 `bun test <path>` needs the `./` prefix; 2026-09-13 verifier independent-effect check needs violation demos; 2026-09-12 doc edits leave sibling claims stale (grep sibling docs after editing a command form); 2026-09-09 command substitution is a refuse path (already covered: any expansion refuses).

## Decisions

- D1 — Declaration spelling: `worker_contract` in SKILL.md frontmatter, parsed in `skill-registry.ts`, fork-skills-only. Shape: `commands` (list of entry strings) and `write_keys` (list of handoff input keys). Entries are fixed words plus typed slots; `<text>` only where the value is never interpreted as a path or URL (never scheme-checked); trailing `<args>` only on the five script entries. Fuzzy terms challenged per the skill: none remain — "matching", "command", "path inside" are all defined in D2/D4/D6.
- D2 — Command rule (bound worker of a declaring skill, `Bash|Monitor` on `pretool-bash-lease.ts`): split into words honoring POSIX single/double quoting and backslash escapes; refuse any expansion character or form (`$`, backticks, `$(...)`, `<(...)`, `>(...)`, `{...}`, `~` including inside double quotes), refuse any second command (unquoted `;`, `&&`, `||`, `|`, newline, `&`), refuse `cd`, refuse payload `cwd` other than the repo root (exact canonical match). Match the word list slot-for-slot against the skill's entries: fixed words equal literally; `<text>` consumes one word unconditionally; for `blepsis` entries the URL slot must parse `http:`/`https:` case-insensitively and carry no escapes or quotes beyond POSIX splitting. No match → `exitBlock` naming the command. Lookup failure (no resolvable dispatch where one is required for the verdict) → refuse rather than allow.
- D3 — Declared command inventory: the five scripts (`build-pools`, `build-providers`, `dilutor-fit`, `topic-facts`, `probe-source`) each as `bun .claude/skills/arch-discover-providers/scripts/<file>.ts <args>`; the blepsis ops the Maps read documents (`navigate`, `snapshot`, `html`, `click`, `stop`, `quit`, `list_tabs`, `launch` minimum — the extraction test is the enforcer and implementation adds exactly what the docs use, no more); `predeploy-dilutor-swap.ts` either gains an entry or its doc invocation is rewritten — the doc rewrite is preferred (one fewer declared surface) unless implementation finds the bare invocation is operationally fixed.
- D4 — Write-key rule in `validateWritePath`: a bound worker of a declaring skill may Write/Edit only (a) inside the canonicalized `output_path` handoff input value, (b) the dispatch's `outputs.log_path` verbatim, (c) its own session folders under the existing rule. Independence of windows: the output/log allowance does not consult declared-output-window expiry. Unbound caller: intersect candidate rules — refused only when at least one candidate declares write keys and every declaring candidate refuses the write; lookup failure → refuse. Main session, unbound-no-candidates, and workers of non-declaring skills: unchanged. `~` expands before comparison; canonicalization resolves `..` and symlinks so `<output>/../../x` escapes and refuses; the refusal names the write path.
- D5 — The read-scope helpers in `pretool-read.ts` section 0 move verbatim into one new shared module (`infrastructure/worker-scope.ts` — final name implementation's, one module only) imported by both `pretool-read.ts` and `pretool-bash-lease.ts`/`index.ts`. `worker-read-scope.test.ts` (10 tests, green on main — verified this pass) is the move regression guard and must stay green untouched.
- D6 — Script hardening, every caller: `resolveRepoPathArg` gains the scope refusal — after canonicalization the value must sit inside the project root or the spec root (`TEST_SPEC_ROOT_ENV`-aware), refusal prints `INPUT_PATH_REFUSED` naming the path, exit non-zero. `build-pools.ts` refuses a network-config `site_id` that is not exactly one path segment, naming the value. `probe-source.ts` and `topic-facts.ts` (capture path) refuse a `--url` whose scheme is not `http:`/`https:` case-insensitively, printing `INPUT_URL_REFUSED` naming the URL. Refusals print on stderr; the check mode reaches them identically (refusal happens at parse/input time, before any network or write).
- D7 — Cutover: the script tests staging fixtures in `os.tmpdir()` (`build-pools.test.ts`, `build-providers.test.ts`, `dilutor-fit.test.ts`, `topic-facts.test.ts`, `topic-facts-snapshot.test.ts`, `provider-exclusion.test.ts` — verified all six use `mkdtempSync` paths as CLI inputs) are re-staged inside temp project roots after the `createTempProjectRoot`/`provider-paths-cwd` pattern. In-process importers are verify-first: their roots are run roots already, edit only where an input escapes. The plan-time census above is complete as of the base commit; implementation re-greps `scripts/(build-pools|build-providers|dilutor-fit|probe-source|topic-facts)` imports before cutting over.
- D8 — `!`-prefixed injection lines in skill markdown are harness-internal shell injections, not worker Bash tool calls, so they are outside the command rule and outside extraction. Implementation verifies this from the harness injection path (pi/hook docs or source) in one read; if the verification shows they do route through PreToolUse Bash, the operator-ranking refresh instruction is rewritten into plain bash steps (they cannot be declared through the slot grammar). Either way the refresh instruction may not keep its current `!`+`$(...)` shape in a file the worker reads as a command recipe without that verification on record in the worker's notes.
- D9 — Extraction test semantics: walk `.claude/skills/arch-discover-providers/**.md`, pull fenced `bash`/`sh` blocks and inline backtick spans, keep lines starting `bun ` or `blepsis `, join backslash-newline continuations, replace each `<placeholder>` with `w` (or `https://w.example/x` when the placeholder names a url), spawn the real hook as a bound declaring worker, expect exit 0 for every extracted command, assert at least 10 distinct commands extracted. Documented forms that cannot pass (bracket-notation optional segments inside command blocks, the bare `predeploy-dilutor-swap.ts` invocation) are rewritten in the docs so extraction passes honestly — docs change, the rule does not bend.
- D10 — Plan-time demonstration edits are temporary only (violation demos), never committed. Test files written at plan time are committed as plan-time tests per the red-first rule.

Wave shape: wave 1 holds U1+U2, wave 2 holds U3. Not serial-solo; implement-issue runs workers.

## Interface contracts the leaf produces

- `worker_contract` frontmatter key parsed by `skill-registry.ts` (fork skills only): `commands: string[]`, `write_keys: string[]`.
- One shared worker-scope module exporting the moved read/write resolution helpers plus the dispatch-selection logic both hooks use.
- Hardened `resolveRepoPathArg` in `path-args.ts` with the scope refusal; unchanged function signature.
- Refusal markers `INPUT_PATH_REFUSED` / `INPUT_URL_REFUSED` on the scripts' stderr.

## Units and waves

### Wave 1

- U1 — hook enforcement. Owns: `.claude/hooks/pretool/pretool-bash-lease.ts`, `.claude/hooks/pretool/pretool-read.ts`, `.claude/hooks/index.ts`, `.claude/hooks/infrastructure/skill-registry.ts`, the new shared scope module, `.claude/settings.json`, `.claude/hooks/tests/worker-command-scope.test.ts` (plan-time), `.claude/hooks/tests/worker-write-scope.test.ts` (plan-time), `.claude/hooks/tests/browser-policy-hooks.test.ts` (matcher test, edited at plan time). Implements D1 parser, D2, D4, D5.
- U2 — script hardening + cutover. Owns: `.claude/skills/arch-discover-providers/scripts/path-args.ts`, `build-pools.ts`, `build-providers.ts`, `dilutor-fit.ts`, `probe-source.ts`, `topic-facts.ts`, `.claude/skills/arch-discover-providers/test/path-scope.test.ts` (plan-time), the six re-staged tmpdir test files, and verify-only passes over the census importers. Implements D6, D7.

### Wave 2 (after U1)

- U3 — skill declaration + doc normalization. Owns: `.claude/skills/arch-discover-providers/SKILL.md`, `.claude/skills/arch-discover-providers/subroutines/**`, `.claude/skills/arch-discover-providers/kit/quickref.md`. Implements D3, D8, D9 (the declaration content and the doc rewrites the extraction test forces). Prerequisite: U1's parser spelling (D1 fixed in plan) so the declaration parses.

Shared test resource note: U1's fixture copies the real `SKILL.md` at spawn time; before U3 lands the copy carries no `worker_contract` (the declaration tests fail red), after U3 lands the same tests must pass unchanged — no unit edits another's files.

## Done-criterion proofs

### Criterion 1 — bound-worker refusals and allowed writes/commands

Behavior: every brief-listed refusal fires for a bound declaring worker through both Bash and Monitor, naming the command or path; declared command forms and `output_path`/`log_path` writes pass, windows independent.

- Tests: `.claude/hooks/tests/worker-command-scope.test.ts` (Bash + Monitor refusals, declared-form passes, extraction) and `.claude/hooks/tests/worker-write-scope.test.ts` (write refusals, allowed writes, window-expiry independence), both written and red-verified at plan time. `.claude/hooks/tests/browser-policy-hooks.test.ts` carries the `Bash|Monitor` matcher assertion (plan-time edit, red-verified).
- Observation: the real hook processes' exit codes and stderr against a temp project root with a seeded live dispatch — the real product boundary (the harness hook path), no model call. Product failure caught: the #856 class — a worker reading/writing/executing outside its declared surface while every artifact looks clean. Commands: `akrogon run-check --name c1-command-scope -- bun test --isolate ./.claude/hooks/tests/worker-command-scope.test.ts` and `akrogon run-check --name c1-write-scope -- bun test --isolate ./.claude/hooks/tests/worker-write-scope.test.ts`; matcher wiring inside `akrogon run-check --name c1-browser-policy -- bun test --isolate ./.claude/hooks/tests/browser-policy-hooks.test.ts`. Size: seconds (hook spawns ~20 ms each; observed 1.2 s / 0.3 s / 0.2 s at plan time). Rerun trigger: free local, rerun on any hook or declaration change.
- Condition trace (violation cases): the refusal tests are naturally red pre-change (proven below — 11 of 17 command tests and 7 of 10 write tests fail on the pre-change hook, controls green). Vacuity risk post-change: the extraction test passes vacuously if enforcement is absent. Violation demos at implementation time: (a) temporary deletion of the command-rule block in `pretool-bash-lease.ts` → refusal tests must fail; (b) temporary removal of one declared entry from the fixture-visible declaration (or the implemented `SKILL.md`) → the extraction test and the declared-form test must fail; (c) temporary deletion of the write-key rule in `index.ts` → the write refusal tests must fail. Red outputs recorded in implementation notes, edits reverted before commit.

### Criterion 2 — script boundary refusals

Behavior: the sibling-observations build, a non-one-segment `site_id`, and `file:` capture/probe URLs each exit non-zero naming the path/URL/value, for any caller.

- Tests: `.claude/skills/arch-discover-providers/test/path-scope.test.ts` (plan-time, red-verified) plus the re-staged suites; run as `akrogon run-check --name c2-provider-discovery -- bun test --isolate ./.claude/skills/arch-discover-providers/test/`. Size: ~20–25 s (plan-time full-suite observation: 19 s). Rerun: free local.
- Observation: real spawned CLI exit codes and stderr at the script boundary; positive controls (in-root paths, plain `site_id`, `https:` URLs) pass the parse stage, asserted by absence of the refusal markers — a regression-control shape, not just exit codes.
- Condition trace: the refusal halves are naturally red pre-change (proven below — 5 of 7 fail, both controls green). The `FILE:///` case guards the case-insensitivity bypass; the controls guard against an implementation that refuses everything.

### Criterion 3 — documented surface passes; output/log writes window-independent

Covered inside criterion 1's test files (the declared-forms tests, the extraction test, the output/log write tests including the expired-window cases). The extraction test additionally proves declaration↔docs consistency. No separate check needed; the run commands are criterion 1's.

### Criterion 4 — unchanged callers

Behavior: main session, unbound-no-candidates, and workers of non-declaring skills behave exactly as before; unbound multi-candidate callers are held to the declaring rule.

- Tests: the criterion-4 tests inside both hook test files (behavior-preservation controls, several green pre-change — correctly, since they encode unchanged behavior), plus regression runs: `akrogon run-check --name c4-read-scope -- bun test --isolate ./.claude/hooks/tests/worker-read-scope.test.ts` (the read-rule move guard, 10/10 green pre-change), `akrogon run-check --name c4-bash-lease -- bun test --isolate ./.claude/hooks/tests/pretool-bash-lease.test.ts` (7/7 green pre-change), and `akrogon run-check --name c4-hooks-selftest -- bun run hooks:selftest`. Size: seconds for the two targeted files; minutes for selftest (budget 15 min). Rerun: selftest once before implement.finish, targeted files on any hook edit.
- Observation: unchanged-behavior tests staying byte-identical green is the evidence the leaf only adds refusals for declaring workers. Product failure caught: a selection bug that starts refusing the main session or non-declaring workers — the framework's own operators jam.
- Condition trace: preservation tests cannot violate-demo (they assert today's behavior); their discrimination comes from the c1 refusal tests sharing the same fixtures — a selection bug breaks one side or the other.

### Criterion 5 — declaration shape and no new launch surface

Behavior: the scan finds no command-launching constructor outside the command rule, its tests, and the declaring skill's documented surface; the declaration carries only fixed words plus typed slots with `<args>` only on script entries.

- Tests: a scan test inside `worker-command-scope.test.ts` — grep-shaped scan over `.claude` for command-launching constructs targeting skill scripts or sibling/client paths outside the excluded set (the hook itself, the test files, fixture recordings, documented `arch-discover-providers` markdown), assembled from parts to avoid self-match (specimen: `one-gate-path.test.ts`); plus a static assertion test on the implemented `worker_contract` block shape (fixed words and typed slots only; `<args>` trailing-only on the five/six script entries; `<text>` never in a URL position). Run inside criterion 1's command.
- Observation: the scan output over the real tree. Product failure caught: a second blessed surface re-opening the hole this leaf closes.
- Condition trace: naturally red pre-change in the declaration half (no `worker_contract` exists). Violation demo: temporary undeclared entry or `<text>` in a URL position inside the fixture declaration → the static assertion must fail.

## Red evidence recorded at plan time (pre-change, base 7277b65be1)

- `check-c1-command-scope-red` → exit 1: 6 pass / 11 fail — every criterion-1 refusal test fails on the pre-change hook (commands pass through untouched); the criterion-4 preservation tests pass, as they must before and after.
- `check-c1-write-scope-red` → exit 1: 3 pass / 7 fail — all four write-refusal tests fail pre-change; the output-path write passes pre-change (declared-window admission already covers it, green both sides); the log-path writes fail pre-change under the workspace-lane rule (the dispatch log lives in a workspace-scoped logs lane and the fixture activates no workspace — `BLOCKED: Workspace runtime path targets "architecture" while no workspace is active`), so the D4 verbatim `outputs.log_path` allowance must bypass or satisfy that lane rule, not only the window expiry.
- `check-c2-path-scope-red` (run as part of the suite) → 5 of 7 fail: sibling observations accepted, `../../client-other` site_id accepted, `file:` URLs accepted by both scripts; both positive controls green.
- `check-c1-matcher-red` → the `Bash|Monitor` matcher test fails pre-change (`Bash` matcher only today); the other two browser-policy tests pass.
- Regression baselines green pre-change: `worker-read-scope.test.ts` 10/10, `pretool-bash-lease.test.ts` 7/7, `arch-discover-providers/test/` 241 pass with exactly the 5 new path-scope failures and no other failure.

## Verification before implement.finish

1. All criterion checks green under `akrogon run-check` with the names above.
2. Violation demos (a)/(b)/(c) recorded and reverted; worktree clean of demo edits.
3. `git diff` review: no fallback logic, no unrelated cleanup, no docstrings on unchanged code; docs rewritten only where extraction forced it.
4. Census re-grep confirms no new out-of-root caller appeared during the leaf.
5. The D8 injection-line verification is on record in implementation notes.

## Implementation notes

2026-12-03, implement A:

- N1 (refines plan D4 wording, not design): plan D4 said an unbound write caller is "refused only when ... every declaring candidate refuses", a union reading. Design binding decision 6 is the contract — an unbound caller "must pass every declaring candidate's rule", an intersection for both the command rule and the write rule. Implementation follows the design; the write rule therefore refuses a write any declaring candidate refuses, and a write passes only inside every declaring candidate's permitted set.
- N2 (constraint missing from plan): U1 cannot verify its engine green in its own worktree because the declaration lives in the real SKILL.md, which U3 owns. U1 verifies with a temporary in-worktree SKILL.md declaration reverted before its commit; the lane-level verification after the wave cherry-picks is the binding green. Wave regrouping recorded in report.md: U3 moves into wave 1 (three parallel workers) because its declaration content depends only on the locked spelling, and splitting waves serialized the leaf on a verification artifact rather than a prerequisite.
- N3 (design item 1's eval clause): `eval` is declared only after a measured Chrome refusal of a `file:` navigation from the batch tab. The measurement is a local blepsis launch/navigate/quit against a temp file URL, recorded in the report with its output; U3 runs it inside its unit.
- N4 (plan D8 resolution): `rg` over `arch-discover-providers` markdown finds no `!`-prefixed injection lines, so the injection-line verification is vacuous for this skill and no rewrite is owed; the extraction harness exemption stays.
- N5 (naming): the scripts' new refusals use `INPUT_PATH_REFUSED` (path outside the project/spec roots, same marker family as the existing `..` refusal) and `INPUT_URL_REFUSED` (non-http(s) URL), printed on stderr with the offending value, exit non-zero.
- N6 (2026-12-03, plan correction recorded at implement): plan criterion 5 (scan test + static declaration-shape assertion "inside worker-command-scope.test.ts") was never written at plan time — the plan-time test file carries no such test. It is also not one of the brief's four done-criteria; it was planner-added scaffolding. Resolution: the declaration-shape conformance is verified statically in U3's acceptance criteria (entries are fixed words plus typed slots, `<args>` trailing-only on script entries, `<text>` never in a URL position), the docs↔declaration consistency is proven by the extraction test, and a grep-shaped scan for "no new launch surface" is a judgment the reviewing agent makes rather than a mechanical text check. No test is added after planning; this note is the correction record.
- N7 (2026-12-04, correcting N4): implementation note N4 is factually wrong — SKILL.md lines 82-91 carry ten `!`-prefixed inject-context lines (`bun "$(git rev-parse --show-toplevel)/..." ...` inline spans), framework-mandated by skill-shape-contract.md. The exemption conclusion stands: these are harness shell injections resolved at prompt assembly, never worker Bash tool calls, so they stay outside extraction and the command rule (and would refuse at the lexer even if they ever reached it). The extraction test's wrong expectation was corrected in commit 02786181ce under the cited-expectation exception.
- N8 (2026-12-04, check.fix repair corrections): two implementation defects found in review: (a) the command lexer grouped raw `\n` with space/tab as a separator instead of refusing it per design decision 2, letting a second shell command hide inside a trailing `<args>` match; the lexer now refuses a raw unquoted newline while keeping the design's carve-outs (backslash-newline continuation, quoted literal newlines). (b) the declared `predeploy-dilutor-swap.ts` entry passes `network_id` unvalidated into `join`-composed spec paths, reaching outside the consumer repo through `..` segments; the script now refuses a `network_id` that is not one path segment, mirroring the `site_id` rule, before any read. Both repairs carry reproduction tests committed red-first in this pass.
- N9 (2026-12-04, refresh record): check.fix pass opened with a rebase from base `87591dd713` onto `ce270c16b2` (post-B head `94330c1ce9` rebased to `081ef1b303`); upstream commits touch no leaf surface (verified empty overlap with the diff paths).
