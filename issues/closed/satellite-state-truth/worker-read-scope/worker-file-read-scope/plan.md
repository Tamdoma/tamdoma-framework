# Plan: worker-file-read-scope

Closed by: brief done-criteria 1-3 and design Q3, including the 2026-11-23 correction.
Run shape: serial-solo (every wave holds exactly one unit; implement-issue's rule has A implement the plan itself, no workers).

## Decisions

- D1: Bound means `agent_id` and `session_id` present in the hook payload and at least one running skill dispatch under the moved `runningDispatches`; otherwise the call is unbound and reads as today. Refusal stays outside `readHookStdinJson`'s catch so unparseable stdin still allows. (design, locked)
- D2: `runningDispatches(sessionId, agentId)` moves unchanged from `pretool-agent.ts` to a new shared module `.claude/hooks/infrastructure/running-dispatches.ts`; both hooks import it dynamically inside `main`. `pretool-agent.ts` keeps its refusal logic; only the function home changes. (design open question: module name and import form resolved here)
- D3: Bound allowed set, checked in order after `~/` expansion: (a) `<dirname(transcript_path)>/<session_id>/` lexical descendants; (b) the scratch session folder = parent of `scratchpad_dir` when its basename is `scratchpad`, else `scratchpad_dir` itself; (c) `/.spec/...` and `.spec/...` spellings mapped through `joinSpecOrRepo` to `rootSpecDir()` (honoring `TAMDOMA_TEST_SPEC_ROOT` outside the root); (d) `repoRoot()` and `rootSpecDir()` and lexical descendants of `<repoRoot>/.claude` and `<repoRoot>/node_modules` even when symlinked (checked lexically, before realpath); (e) other paths inside `repoRoot()` or `rootSpecDir()` canonicalized by `realpath` of the nearest existing ancestor plus the missing tail, refused when the result escapes both roots; (f) anything else refused naming the raw target. (design, locked; order chosen so session folders need no existence check)
- D4: Target selection: Read `file_path` (also `path` fallback as today); Grep `path` else payload `cwd`; Glob `path` else `cwd` plus a `pattern` candidate when the pattern is absolute, `~`-leading, or has any `..` segment, resolved `path.join(base, pattern)` where base is `path` or `cwd`. (design open question: Glob pattern resolution resolved here)
- D5: An absent `scratchpad_dir` on Read/Grep/Glob payloads means no scratch allowance: reads under the scratch folder are refused unless they land inside the transcript session folder. Rationale: the write gate treats absent scratchpadDir as "no scratch rule", the payload field is unverified on these tools, and a bound worker's scratch outside its session folder is a want-only convenience, not a stated result. The criterion-2 scratch case passes `scratchpad_dir` explicitly.
- D6 (open question, design B): a non-skill Agent subagent beside a running worker (`agent_id` matches no dispatch record) is bound through `runningDispatches`' unclaimed-dispatch fallback, so its out-of-scope file calls are refused; a subagent whose dispatch died without completing stays bound while the dispatch record lacks `completed_at`, matching how the agent-launch hook still judges it. Named for review.
- D7: Lookup failure in `runningDispatches` from a bound caller refuses with `agent-lookup-failed`, mirroring `pretool-agent.ts`'s fail-closed catch; the scope check does not sit behind the `readHookStdinJson` catch. (design)
- D8: `pretool-grep.ts` is deleted; the `Read` PreToolUse matcher in `.claude/settings.json` becomes `Read|Grep|Glob`; `hook-runtime-overhead.test.ts` keeps its no-grep assertion and gains a matcher assertion covering Read, Grep, Glob on the pretool-read entry. (design, locked)
- D9: Scope check runs first for a bound caller, before the empty-path exit; unbound callers keep the existing order (`toolName !== 'Read'` exits early). `businessReadDecision`/`resolveBusinessRealPath` stay Read-only and run after the scope check. (design, locked)
- D10: Refusal = `exitBlock` rule `file-read-scope`, code `file-read-scope-outside`, message naming the raw target path; no `onFailure` flag added (host < 2.1.295 semantics unchanged; hook exits 2 on refusal).

Notes: no conflicts found between brief and design. No credentials (`env_names: []`, no `Missing:` lines). One new test file owns criterion tests; `hook-runtime-overhead.test.ts` gains one case.

## Implementation notes

- 2026-11-24 (check.fix, review-B F1): containment comparison must be case-sensitive byte-for-byte after separator normalization — lowercasing lets a case-variant sibling directory read as inside `repoRoot()` on a case-sensitive filesystem. Refines D3's canonical-escape check.

## Read-first paths

- `.claude/hooks/pretool/pretool-read.ts` — hook being extended (existing `/.spec/` mapping, business gate, deliverable gate).
- `.claude/hooks/pretool/pretool-agent.ts` — `runningDispatches` source and its bound/unbound docstring.
- `.claude/hooks/validation/business-write-gate.ts` — `toAbsolute`/`joinSpecOrRepo` spec mapping, `resolveBusinessRealPath` stays Read-only.
- `.claude/hooks/infrastructure/paths.ts` + `.claude/skills/_shared/libraries/repo-paths/index.ts` — `repoRoot()`, `rootSpecDir()`, `normalizeRepoRelative`, `TAMDOMA_TEST_SPEC_ROOT`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`resolveDispatchByAgent`, `deriveAgentTranscriptPath`) and `.claude/hooks/infrastructure/skill-registry.ts` (`isInlineSkill`) — moved function's dependencies.
- `.claude/hooks/index.ts:325` — `scratchpad_dir` read from raw payload.
- `.claude/hooks/tests/pretool-agent.test.ts` — dispatch seeding + spawned-hook pattern; `.claude/hooks/tests/harness/run-hook.ts` — `runCliHook`.
- `.claude/settings.json` PreToolUse Read entry — matcher change.
- `.claude/hooks/AREA.md` — hook test commands; `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` (use `./` prefix).

## Interfaces

- `infrastructure/running-dispatches.ts`: `export async function runningDispatches(sessionId: string, agentId: string): Promise<SkillDispatch[]>` (moved verbatim).
- `pretool-read.ts` gains scope helpers (no exported API): `expandHome`, `resolveScopeTarget`, `lexicallyUnder`, `canonicalizeInRoot`, `scratchSessionDir`, `scopeDecision(toolName, toolInput, cwd, sessionId, transcriptPath, scratchpadDir)`.

## Files and waves

Serial-solo, one wave, one unit. Owned paths:

- `.claude/hooks/pretool/pretool-read.ts` (scope check + multi-tool inputs)
- `.claude/hooks/infrastructure/running-dispatches.ts` (new shared module)
- `.claude/hooks/pretool/pretool-agent.ts` (import moved function)
- `.claude/hooks/pretool/pretool-grep.ts` (delete)
- `.claude/settings.json` (Read matcher → `Read|Grep|Glob`)
- `.claude/hooks/README.md` (line 37 comment: `pretool-read.ts` now covers Read/Grep/Glob scope)
- `.claude/hooks/tests/worker-read-scope.test.ts` (new; test commit)
- `.claude/hooks/tests/hook-runtime-overhead.test.ts` (matcher assertion; test commit)

Docs checklist: `.claude/hooks/README.md` line 37 one line. `AREA.md` needs no line (it describes directories, not this hook's tool set). No other agent or human doc names `pretool-read`'s matcher or `pretool-grep` (only `hook-runtime-overhead.test.ts`).

## Criterion proofs

All test commands run via `akrogon run-check --name <label> -- <cmd>` from the worktree root. Size: seconds each. Rerun trigger: any edit to the owned paths or `settings.json`; no model-facing inputs, no paid calls.

### Criterion 1 — bound refusals naming the path

Test: `.claude/hooks/tests/worker-read-scope.test.ts`.
Command: `akrogon run-check --name c1-scope-refuse -- bun test --isolate ./.claude/hooks/tests/worker-read-scope.test.ts`
Real boundary: spawned `pretool-read.ts` against seeded `.hook-state.json` + `git init`ed temp root; refuses are exit 2 lines naming the target.

Cases (all red before the change; recorded below):

- C1a Read of sibling repo path → red today: code allows.
- C1b Grep `path` = sibling → red today: hook exits before Grep is handled.
- C1c Glob `path` = sibling → red today.
- C1d Read of another session's folder under the fake-home projects dir → red.
- C1e Read through in-root symlink to sibling → red.
- C1f Glob `pattern` `<sub>/../../<siblingName>/**` with `path` = root subdir → red.
- C1g Grep/Glob with no `path` and payload `cwd` outside root → red.
- C1h `~`-expanded sibling read (HOME overridden) → red.
- C1i non-skill `agent_id` bound through the unclaimed dispatch → red (proves D6 side one).

### Criterion 2 — bound allows

Same file/command (`c1-scope-refuse` covers both; file runs once). Cases green today, becoming the allow contract:

- C2a Read of project root file; C2b `/.spec/...` path (spec root inside root); C2c `/.spec/...` with `TAMDOMA_TEST_SPEC_ROOT` pointing outside root; C2d Read under symlinked `.claude` and `node_modules`; C2e Read of own `tool-results/` file and own scratch file (`scratchpad_dir` sent, basename `scratchpad`).

### Criterion 3 — unbound reads as before

Same file/command. Cases:

- C3a missing `agent_id`, bound session → allowed (main session under running dispatch).
- C3b `agent_id` present, no `session_id` → allowed.
- C3c `agent_id`+`session_id` present, no running dispatch → allowed.
- C3d unparseable stdin `'42'` → allowed.
- Regression: `business-read-guard.test.ts`, `client-voice-spine.test.ts`, `write-lane-reachability.test.ts` stay green (existing commands, run as regression set).

### Wiring (criterion 1 carrier)

Test: `hook-runtime-overhead.test.ts` new case "pretool-read is registered for Read, Grep and Glob": exactly one PreToolUse entry runs `pretool-read.ts`, matcher covers `Read`, `Grep`, `Glob`; plus existing no-`pretool-grep` assertion stays.
Command: `akrogon run-check --name c1-wiring -- bun test --isolate ./.claude/hooks/tests/hook-runtime-overhead.test.ts`. Red before: matcher is `Read` only.

### Regression / selftest

- `akrogon run-check --name c3-regress -- sh -c 'bun test --isolate ./.claude/hooks/tests/business-read-guard.test.ts && bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts && bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts'` (seconds; client-voice-spine runs inside `framework:verify:cheap`, cheap check).
- `checks.cheap` unchanged (leaf's configured check; runs `hooks:typecheck` family via `framework:verify:cheap`).

## Condition checks (decisions vs stated conditions)

- D3(d) "allowed even when symlinked": C2d is the case; planning-time red proof = temp edit making `.claude`/`node_modules` take the canonicalize path → C2d fails. Recorded below, then discarded.
- D2/D9 "scope check before empty-path exit" and "not behind the parse catch": C3d keeps `'42'` allowing (guard: a temp edit exiting block on unparseable input makes it exit 2). Temp edit recorded, discarded.
- D1 unbound conditions: C3a-C3c hold on current code; temp edit "unbound ⇒ block" makes them fail; recorded, discarded.
- D5 absent `scratchpad_dir`: covered by the scratch case sending it; absence path has no reachable violation under current code beyond the scope default (decision records behavior; no separate red case — the value never reaches a consumer).
- Freshness/retry conditions: none stated in the criteria.

## Planning-time red evidence

- `check c1-scope-refuse: 1 .../check-c1-scope-refuse-1795477984862-3920598.log`: criterion-1 refused cases all exit 0 (allowed) against the current hook — sibling Read/Grep/Glob, other-session folder, in-root symlink, `..` glob pattern, outside cwd, `~` sibling, unclaimed-dispatch subagent; criterion-2 and criterion-3 cases pass. This is the intended red for C1.
- `check c1-wiring: 1 .../check-c1-wiring-1795477988462-3942438.log`: `matcher "Read" covers Grep` fails — intended red for the settings change.
- `check cond-bound-block: 1 .../check-cond-bound-block-1795478001881-3964576.log` (temp edit: bound caller blocks): every allow case, including the D3(d) symlinked `.claude`/`node_modules` cases, exits 2 — proves the allow set is tested, not just asserted. Discarded.
- `check cond-unbound-block: 1 .../check-cond-unbound-block-1795478009822-3982785.log` (temp edit: unbound caller blocks): C3a-C3c exit 2 — proves the unbound-unchanged cases catch the violation. Discarded.
- `check cond-parse-block: 2 .../check-cond-parse-block-1795478013399-3992979.log` (temp edit: `exitBlock` on unparseable stdin): `'42'` exits 2 — proves the unparseable-allows case catches a blocked parse path. Discarded.
- `check c3-regress: 0 .../check-c3-regress-1795478020985-4009632.log`: business-read-guard, write-lane-reachability, pretool-agent green pre-change (regression baseline).

## Implementation notes

- 2026-11-24 — Q3 requires the client-voice regression. The configured cheap check omits it. After the configured setup, run `akrogon run-check --name review-b-client-voice-spine -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts` for that replay; slot B's kept run is linked in `review-B.md`.
