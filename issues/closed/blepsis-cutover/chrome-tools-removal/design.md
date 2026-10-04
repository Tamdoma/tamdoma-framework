# Design: chrome-tools-removal

## Binding decisions, verbatim

Copied from `issues/chart/browser-core-path/forks/`. Where a fork has a later Taken, Superseded or correction block, the later one binds for the answer it changes. fallback-gate "Taken (final)" replaces its round 1 Taken.

### browser-core-path/forks/adapter-source.md

#### Taken
Operator 2026-10-01, Q1 (verbatim): "1 - The thing is I want to make browser core, which by the way we have to rename, so you have to give me a better name, and we can do it here in this chart. I want to make it universally accessible because I will be rebuilding it as its own standalone repo, which I will open source. I want to build the best possible browser for agents. That's why I don't want it to be a part of the framework itself. And we can always do the simlinks in all folders so that all of the agents like Pi, Claude, and Codex use the same source."
- Reverses lock L1 (issues/closed/browser-core-runtime/in-repo-adapter/design.md:6-7,22). The browser tool leaves the framework and becomes a standalone open-source repo, renamed, and is linked into each agent's skills folder (Pi, Claude, Codex) from one source.
- Q2 and Q3 of round 1 are superseded. Discovery and cleanup move to the new forks.

### browser-core-path/forks/standalone.md

#### Operator answers 2026-10-01 (round 1)
Verbatim: "1 - it needs to be something greek. Look at akrogon and what it means. Something that fits for the browser. Short, easy to remember, the brand must not exist. Do more research | 2b | 3 - I don't understand, please explain. elid | 4a | 5a"
- Owner: `Tamdoma` org (2b). History: fresh single first commit (4a). License: MIT (5a).
- Name: open. Greek, in akrogon's spirit, fits a browser, short, memorable, brand must not exist.
- Who builds the first version: open, explanation requested.

#### Operator answers 2026-10-01 (round 2)
Verbatim: "1b | 3 - isn't the global version of the skill more new and better?"
- Name: `odoplo` (ὁδός way + πλοηγός pilot). Repo `Tamdoma/odoplo`, skill name `odoplo`.
- Q3 still open (question, not a choice). Check run: the global `cdp-core.mjs` is byte-identical to the repo at 88ffd25fe (2026-09-09). The repo has 9 later commits to `.claude/browser-core/scripts` (dd6670f2d port discovery through 15e2c8d16 wheel gesture), 4 more operations (launch, emulate_media, set_script_enabled, wheel) and the dedicated profile. The global `browser-core.mjs`, `render.mjs` and SKILL.md are from 2026-07-22. The repo copy is newer.

#### Operator answers 2026-10-01 (round 3)
Verbatim: "3a | let's rethink the name, I don't like it. Find something better, consult slot B as well. Soemthing that has more meaning."
- First version: agents copy the current framework version into the new repo, rename it, add an install command that links it into Claude, Codex and Pi. Operator approves creating the empty Tamdoma repo and registers it with akrogon first. The old global copies are deleted after.
- Name reopened. odoplo rejected. Wanted: Greek, more meaning, short, memorable, brand must not exist.
- Operator additions (verbatim, same day): "and is short and rememberable. It can still be greek." and "something that gives eyes to the agent. That theme"

#### Taken
Operator 2026-10-01 (verbatim): "blepsis is great, let's do it."
- Name `blepsis` (βλέψις, sight). Repo `Tamdoma/blepsis`, skill and command `blepsis`. MIT, fresh first commit.
- Agents build the first version from the current framework copy (not the older global copy). Operator prerequisites: approve creating the empty repo, register its checkout with akrogon.
- The standalone repo is its own destination: chart `blepsis-repo` (reshape-check F1, B).

### browser-core-path/forks/framework-link.md

#### Operator answers 2026-10-03 (round 1)
Verbatim: "1a | 2a - look up the entire framework for "browser-core" leftovers and for any claude in chrome calls or any "dev-browser" calls. They all need to be removed. | 3 - In case Blepsis isn't installed, allow it to use native claude in chrome browser, but prompt the operator (stopping prompt) to install Blepsis, or say that he will continue using the native claude in chrome | 4a | 5a |"
Correction, verbatim: "no, don't remove claude in crome, but blepsis should be strongly prefered."
Then: "consult with slot B about this as well". B final checks: slots/framework-link-final-check-B.md, slots/framework-link-final-check-2-B.md (F1-F6 applied below).

#### Taken
- 1a: `blepsis <op>` on PATH is the framework browser call everywhere. Reason: one spelling, and every caller already spawns a CLI. Foreclosed: fixed file path.
- 2a: the hook allows the `blepsis` command word and skill and names `blepsis <op>` and `blepsis install` in its messages. Direct script runs of browser-core or blepsis stay blocked. Other existing allowances (Playwright install, framework E2E scripts, `browser-policy.ts:82-85`) are unchanged. claude-in-chrome stays (correction). Foreclosed: direct node script paths.
- 2 sweep: remove every framework browser-core leftover and every dev-browser use (0 framework references today, and the skill is already blocked by `browser-policy.ts:105,684`). claude-in-chrome stays. The sweep boundary and chrome-cdp go to [fallback-gate](fallback-gate.md).
- 3: blepsis strongly preferred. Without blepsis, claude-in-chrome only after a stopping prompt: install blepsis or continue with claude-in-chrome. The mechanism goes to [fallback-gate](fallback-gate.md). Foreclosed: A's no-check and B's self-check as written.
- 4a: delete upstream. The updater removes installed-owned tracked paths absent from the incoming release (`run-factory-update.ts:266-283,342-349`). It has no baseline in markerless mode (`:306-310`) and stops on local edits unless overwrite is chosen (`:840-842`). Consumer-only and untracked remnants are outside automatic removal and need operator review. No new remnant report (B F6).
- 5a: one release switches every reference, and the satellite replay specs move into the framework. Foreclosed: forwarding wrapper.
- Live 2026-10-03 18:03: blepsis installed (`~/.local/bin/blepsis`, skill links). The old `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` are still present (cutover step 1 done, removals pending).

#### Superseded 2026-10-04
- 3 is replaced by fallback-gate Taken (final): no stopping prompt, the framework ignores claude-in-chrome, agents without blepsis use their harness default.
- 2a messages use the fallback-gate G2 install message (clone, then `./blepsis install`) wherever `blepsis` does not resolve. `blepsis install` alone applies only when blepsis already resolves.

#### Proof 2026-10-04: blepsis CLI calls the leaf makes
- Identity: operator's local user. No keys. `blepsis` resolves to `~/.local/bin/blepsis` → `/home/ivan/Work/infra/blepsis/blepsis` (clone 90e325e). `--version` prints 0.1.0. `--self-check` reports 0.4.0-phase-d, `adapter: unified`.
- `blepsis list_tabs`: exit 0, one line of tab JSON on stdout, `cdp.list` event on stderr. Read-only.
- `echo <html> | blepsis render_html - --output <scratch>/probe.png --width 200 --height 100`: exit 0, 569-byte PNG, 672 ms, result JSON on stdout. File deleted (checked absent).
- `blepsis --self-check`: exit 0.
- `blepsis nosuchop`: prints "unknown command: nosuchop".
- Limits: list_tabs attached to the browser already running. No navigate or snapshot was run. The legacy `~/.tamdoma/browser-core/runtime` still exists next to `~/.blepsis/runtime`, and these calls ran without `blepsis migrate`. That does not prove a fresh machine works.

#### Operator cutover 2026-10-04 (human-only prerequisite, owner: operator)
- Removed `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` (checked absent).
- `blepsis migrate` first refused with `migrate-dest-exists` because `~/.blepsis/runtime` already existed. The operator moved it to `~/.blepsis/runtime.unused`, then `blepsis migrate` moved the legacy profile and render dirs into `~/.blepsis/runtime`.
- `blepsis list_tabs` exit 0 on the migrated runtime. `blepsis navigate <tab> https://www.linkedin.com/feed/` succeeded but landed on the LinkedIn login page.
- Operator: "i don't care about the carryovers, we'll start from 0". Login carryover is not a requirement.
- Leftovers, the operator's call: `~/.blepsis/runtime.unused`, plus `browser-pin.json`, `DevToolsActivePort` and `pages.json` in `~/.tamdoma/browser-core/runtime`.

### browser-core-path/forks/fallback-gate.md

#### Operator answers 2026-10-04 (round 1)
Verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7a | 8a |"

#### Taken
- 1a: blepsis installed and claude-in-chrome called → the hook forces a Claude Code approval prompt (`ask`) once per session, with the reason that blepsis is installed and preferred. Foreclosed: B's warning-only 1b.
- 2a: no PATH check in the Bash hook. The connector says stop and ask the operator when `blepsis` does not resolve as a command (not on any exit 127). A claude-in-chrome call goes through the gate. Scripts that spawn blepsis fail loudly and never switch engines. A blepsis that resolves but fails is not "not installed".
- 3a: the stopping prompt is the hook `ask` with the reason "blepsis not installed: deny and run `blepsis install`, or allow claude-in-chrome". Under bypassPermissions the hook denies (no claude-in-chrome there), read from `permission_mode` in hook input. Foreclosed: B's chat-reply gate 3b.
- 4a: approval lasts for the session, subagents included. The marker is written only after a call the gate itself prompted for (PostToolUse, keyed by `session_id`), kept separate from any other state. variant-builder-no-browser still wins.
- 5a: unattended seats, Codex and Pi without blepsis stop and report `blepsis install`.
- 6a: remove browser-core from runtime, instructions, docs, schemas, filenames and scripts. Keep obsolete-path rejection fixtures and `issues/`/`learnings/` history.
- 7a: drop the framework's chrome-cdp allowance and instructions. The user's skill stays installed.
- 8a: the native fallback covers interactive browsing only. Scripted blepsis consumers stay blocked until blepsis is installed, and acceptance criteria are not lowered.
- Required proof before handoff (3a, 1a): a real call in Manual or auto mode showing that a PreToolUse hook `ask` on `mcp__claude-in-chrome__*` prompts the operator and that the approved call then runs, plus a bypassPermissions run showing the deny. Recorded with harness version, date and limits.

#### Proof 2026-10-04: hook `ask` on claude-in-chrome
- Setup: throwaway git folder in the session scratchpad. Project `.claude/settings.json` with PreToolUse and PostToolUse hooks on matcher `mcp__claude-in-chrome__.*`, timeout 8. PreToolUse script logs stdin and returns `permissionDecision: "ask"` with a `permissionDecisionReason`, or `deny` when `permission_mode` is `bypassPermissions`. PostToolUse script logs stdin.
- Identity: operator's own Claude Code login (Claude Max), herdr pane split from A's pane. No keys.
- Runs, each calling `mcp__claude-in-chrome__tabs_context_mcp`:
  1. `claude --chrome --permission-mode auto`, v2.1.287. Hook input had `permission_mode: "auto"`. A prompt appeared: "Claude in Chrome wants to read your browser tabs / 1. Allow / 2. Deny (esc)". Allowed. The tool ran (it returned "Browser extension is not connected"). PostToolUse fired with `hook_event_name: PostToolUse` and the same `session_id`.
  2. Control, same session, hook returning nothing: no prompt, the tool ran directly. So the prompt in run 1 came from the hook.
  3. Same session, hook returning `ask` plus top-level `systemMessage`: same generic prompt. Denied with Esc. Result "Interrupted · What should Claude do instead?". PostToolUse did not fire.
  4. `--permission-mode default` (manual), v2.1.289 after auto-update: same generic prompt.
  5. `--dangerously-skip-permissions`: hook input had `permission_mode: "bypassPermissions"`. The hook's deny blocked the call, and the agent received "PreToolUse:mcp__claude-in-chrome__tabs_context_mcp hook error: GATE_PROBE deny in bypass".
- Result: `ask` forces a real prompt in auto and manual mode, an approved call runs and fires PostToolUse, a denied call does not, and the bypass deny works and its reason reaches the agent.
- Finding: the prompt does not show the hook's reason text or `systemMessage` in either mode. The operator sees only the generic Claude in Chrome dialog. The reason appears only in the session transcript log. So 1a/3a as worded ("reason offers deny and run `blepsis install`, or allow") does not reach the operator.
- Cleanup: probe sessions exited, pane closed, scratch folder and its `~/.claude/projects` logs deleted (checked absent).
- Limits: the Chrome extension was not connected, so the runs prove the gate, not a real browsing call. Not tested: `ask` under bypassPermissions (3a denies there), dontAsk, subagent calls, or whether later releases show the reason.

#### Operator answers 2026-10-04 (round 2)
Verbatim: "1a | 2a"
Superseded the same day by the correction below. 2a stands: Fog G2 moves to Off route.

#### Operator correction 2026-10-04 (during the typed-phrase probe)
Verbatim: "claude in chrome is an mcp, I think it needs to be enabled?" then "Just ignore the claude in chrome completely then. The default mode should be blepsis, and encourage the installation of it. https://github.com/Tamdoma/blepsis. Otherwise, let it use whatever else is the default"
- Probe stopped. Pane closed, scratch folder and its `~/.claude/projects` logs deleted (checked absent). Partial result before stopping: the agent relayed the deny reason and waited, and typing `use chrome` unlocked the call in the same session. Not needed any more.
- Proposed shape: slots/fallback-gate-final-shape-2.md. B check: slots/fallback-gate-final-check-2-B.md. A accepts B's three points: G3 applies to any interactive harness with a default tool. G4 makes `claude-in-chrome` unrelated in the skill classifier instead of blocked. G5 cannot stay enforced for native tools once the matcher goes. That last point is open for the operator (round 3).

#### Operator answers 2026-10-04 (round 3)
Verbatim: "Look up how to install blepsis. Because I think you need to do "./blepsis install" first?. | 1b"
- Install lookup (blepsis 90e325e, README.md:7-13, package.json): the first install runs from a clone with `./blepsis install`. After that, `blepsis install` re-runs it. Needs Node 22+ and a Chrome-family browser. No runtime npm dependencies (only devDependencies).

#### Taken (final, 2026-10-04, replaces round 1 1a/3a/4a and round 2 1a)
- G1: blepsis is the default. Every framework instruction, connector step and spawned caller uses `blepsis <op>`.
- G2: install message, used wherever `blepsis` does not resolve (connector, hook block messages, `browser-default.md`): "Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser)."
- G3: without blepsis, an interactive agent in any harness uses whatever browser tool that harness provides by default. The framework adds no stop, prompt, gate or marker.
- G4: the framework ignores claude-in-chrome completely. Remove the `mcp__claude-in-chrome__.*` matcher (`.claude/settings.json:132-137`), `pretool-web-surface.ts` and its checksum and syntax-test entries (`hook-syntax.test.ts:45,172`), `PERSONAL_BROWSER_MCP_TOOL_PATTERN` and `classifyBrowserToolName` (`browser-policy.ts:107,689-693`) and their call in `browser-path-policy.ts:5,16-17`, and the `browser-default.md` text and tests. The skill name `claude-in-chrome` classifies as unrelated, not blocked (`browser-policy.ts:675-686`).
- G5 (1b): `variant-builder-no-browser` drops its claude-in-chrome branch (`variant-builder-no-browser.ts:5,26-29`) and keeps blocking Bash. Its tests that call the web-surface hook (`variant-builder-no-browser.test.ts:21,167`) change with it.
- G6: scripted consumers (`page-measure.mjs`, `teardown-core.ts`, render ops, replay specs) have no fallback. They fail loudly with the G2 message (8a).
- G7: seats and harnesses without a default browser tool report the G2 message.
- G8: unchanged 6a (keep rejection fixtures and history), 7a (drop the chrome-cdp allowance). Raw engine blocks (playwright, puppeteer, dev-browser) stay.
- Proofs: no gate proof is needed. The leaf names no install call it runs, only the G2 message. `blepsis list_tabs` and `render_html` proofs are under framework-link.

### browser-core-path/forks/profile-rules.md

#### Operator answer 2026-10-04 (round 1)
Verbatim: "1a - keep in mind, I will be updating blepsis, and rewriting it to make it extremely fast for agents. I'll create my own custom profile and email that the agents will use all the time."
B final check: slots/profile-rules-final-check-B.md (F7-F10 applied).

#### Taken
- 1a: no framework profile guard. blepsis owns profile binding and its errors. The framework sets profile and runtime overrides only for automation or scratch dirs. Personal-tab work goes through the claude-in-chrome gate (fallback-gate). `browser-default.md` L3 text is rewritten to name the gate. Foreclosed: blocking override env vars (1b), a personal dir through blepsis (1c).
- Added contract (operator note: blepsis will be rewritten): the leaf design carries an inventory of every blepsis surface the framework consumes, so the rewrite can keep it or change both repos together:
  - commands and flags used by framework callers;
  - env vars, current → intended names (`BROWSER_CORE_RUNTIME_DIR`, `BROWSER_CORE_QUIET` in `page-measure.mjs:253-256` → `BLEPSIS_RUNTIME_DIR`, `BLEPSIS_QUIET`; `CDP_PROFILE_DIR` in `dev-build-emdash/test/route-fidelity.test.ts:100-101`);
  - parsed outputs: `open_tab` target text and `eval` JSON stdout (`page-measure.mjs:347-350,373-375`), `eval` literal `true` (`teardown-core.ts:720-721`);
  - exit statuses and the stderr error envelope (`code`, `retryable`) (`verify-script-execution.js:98-105,359-363,378-382`, `browser-automation.md:145-150`);
  - `--self-check` exit status consumers (`write-network-link-plan/test/live.ts:10-12`, `browser-default.md:151`, `getting-started.md:81`), with no JSON compatibility gate (foreclosed in framework-link).
- page-measure's direct Chrome use (scratch profile, `DevToolsActivePort`, Chrome HTTP endpoints, `page-measure.mjs:277-295,323-341`) is a Chrome contract with a framework-owned scratch lifecycle, named in the design. It is not rewritten here.
- The framework reads no blepsis runtime files (`browser-pin.json`, `pages.json`). Docs may name their location for diagnosis only.
- The agent profile and email are operator and blepsis setup, off route. The framework assumes nothing about which account is logged in.

#### Superseded 2026-10-04
- 1a's personal-tab clause is replaced by fallback-gate Taken (final): the framework has no personal-tab route and ignores claude-in-chrome. `browser-default.md` drops the L3 personal-profile path instead of naming a gate. The rest of 1a and the CLI-surface inventory stand.

### browser-core-path/forks/indirection.md

#### Operator answer 2026-10-04
Verbatim: "1a"

#### Taken
- 1a: unresolved shell calls (`node "$B"`, `$runner …`) stay unclassified, and the limit is documented in `browser-default.md`. Literal bare `blepsis` is the only approved form, matched on the exact executable token, not a basename (`browser-policy.ts:561-571`). Visible direct script runs of blepsis or browser-core are blocked under node and bun, with per-segment block precedence (`:657-672`). Data (echo, heredoc) is not execution. Supersedes D11's reason. Foreclosed: blocking unresolvable node/bun tokens.

Excluded here and owned by blepsis-link: the blepsis allow and block rules, the install message, the connector, spawned callers, the `.claude/browser-core` deletion, replay spec moves, env renames, the surface inventory and indirection. This leaf uses the install message only by reference in `browser-default.md` if its rewritten paragraph needs it.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- The boundary is the hook classifier and `settings.json` registration. `bun run hooks:selftest` carries:
  - the unrelated case for `claude-in-chrome`;
  - the blocked case for `chrome-cdp`;
  - the variant-worker Bash block.
- Deleted tests are judged as a batch. Any test for a removed behavior goes with its reason. A test still guarding Bash blocking for variant workers stays.
- Agent-owned. No human prerequisite.

## Leaf architecture

Owned surfaces:
- `.claude/settings.json:132-137`, the `mcp__claude-in-chrome__.*` matcher.
- `.claude/hooks/pretool/pretool-web-surface.ts` and its test, checksum and `hook-syntax.test.ts:45,172` entries.
- `.claude/hooks/infrastructure/browser-policy.ts`:
  - delete `USER_BROWSER_SKILLS` :106 and `PERSONAL_BROWSER_MCP_TOOL_PATTERN` :107;
  - delete `classifyBrowserToolName` :689-693 and the `personal-browser-mcp` kind;
  - in the skill classifier :675-686, `claude-in-chrome` returns unrelated and `chrome-cdp` falls through to blocked.
- `.claude/hooks/infrastructure/enforcement/rules/browser-path-policy.ts:5,16-17`, the import and call.
- `.claude/hooks/infrastructure/enforcement/rules/variant-builder-no-browser.ts:5,26-29`, which keeps Bash only, and `variant-builder-no-browser.test.ts:21,167`.
- Fixtures `classifier-cases.json` and `hook-cases.json`, plus `browser-path-policy.test.ts` and `browser-policy.test.ts`, for the claude-in-chrome and chrome-cdp cases only.
- `.claude/docs/browser-default.md` :59, :67-68, :120, :134-136 and any other personal-profile or user-browser-skill lines. These are replaced by one line: without blepsis, interactive agents use their harness's default browser tool, and the framework does not name or gate it.

Exclusions:
- no new hook, prompt, marker or UserPromptSubmit handler;
- no change to the user's installed skills;
- no blepsis rules;
- no edits under `issues/` or `learnings/`.

Dependencies: none. Runs in parallel with blepsis-link.

Credentials: none.
