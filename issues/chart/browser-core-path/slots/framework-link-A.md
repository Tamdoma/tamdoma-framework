# framework-link: slot A (framework 14cd7b667, blepsis 90e325e, 2026-10-03)

## Evidence
- Every framework caller spawns the CLI. None imports browser-core modules (`git grep` for import/require of browser-core: no hits). Spawn sites: `.claude/hooks/infrastructure/browser-default-chain.ts:5`, `.claude/skills/_shared/libraries/page-measure.mjs:16`, `admin-satellite-network-decommission/scripts/teardown-core.ts:256`, `test-audit-satellite-network/scripts/audit-core.ts:1088`, `.claude/workflow/scripts/run-satellite-live-replay.ts:951`, `run-satellite-update-replay.ts:836`, four data-led-pr-campaign scripts with a `--browser-core` path flag (e.g. `journalist-pitch-draft.mjs:382`).
- blepsis ships one entry `blepsis` (`package.json` bin). `blepsis install` links `~/.local/bin/blepsis` and the `blepsis` skill into four skill roots (blepsis `SKILL.md` Usage). `~/.local/bin` is first on this machine's PATH. Not installed yet: `command -v blepsis` empty, `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` still present.
- Hook: only `node <checkout>/.claude/browser-core/scripts/browser-core.mjs` is allowed (`browser-policy.ts:603-624`). Any other `browser-core/` or `browser-core.mjs` token is `raw-browser-core` (`:116`, `:620`). Skill name `browser-core` is allowed (`:108`, `:680`). Block message replacement `connectors/browser-automation or browser_packs:` (`:5`). A `blepsis` command word matches no rule today and classifies unrelated.
- blepsis has two versions: `blepsis --version` prints `0.1.0` (package.json), `--self-check` reports `0.4.0-phase-d` (`cdp-core.mjs:39`). `--self-check` lists `commands` and probes Chrome for both engines. Unknown op exits with `unknown command: <cmd>` plus usage (`blepsis.mjs:450`).
- Reference load: 108 tracked files mention browser-core outside `issues/` and `learnings/`. 280 mentions outside `.claude/browser-core` itself. `.claude/browser-core` holds 46 tracked files. `package.json:19-22` has `browser-core:test`, `browser-core:test-render` and two satellite replay e2e scripts pointing into it. `framework:verify` does not run `browser-core:test`.
- Consumers: the updater removes an installed path that is absent from incoming and present in HEAD (`run-factory-update.ts:341-347`), flagging local edits. Ignored leftovers (`node_modules/`, `test-results/`, `playwright-report/`, `.gitignore:40-42`) are not tracked and stay on disk.

## Round

This round settles how the framework reaches blepsis now that it exists. It is the first open fork because profile-rules and indirection both depend on the spelling the hook allows.

### 1 · How should framework code and agents call blepsis?

Today everything runs `node <checkout>/.claude/browser-core/scripts/browser-core.mjs <op>`. Every caller already spawns a CLI, so changing the call is a string swap, not a rewrite.

Research: better-than-training · blepsis `SKILL.md` and `package.json` bin, framework spawn sites listed above, read 2026-10-03 · blepsis installs one PATH command and every framework caller is a spawn · made the bare command the default.

- **1a (recommended)** Call the bare command `blepsis <op>` everywhere: connector, skills, scripts, tests. One spelling, no path math, and `blepsis install` already puts it on PATH.
- **1b** Call a fixed file, e.g. `node ~/.agents/skills/blepsis/scripts/blepsis.mjs <op>`. Survives a missing PATH entry but repeats a path the tool owns in 100+ files.

Pitfalls: a spawned script inherits PATH from the harness. A harness that starts without `~/.local/bin` fails with ENOENT. The four PR scripts' `--browser-core <path>` flag would become a command override or disappear.

### 2 · What should browser-path-policy allow and name?

The hook is the only enforcement. Its block message today names a connector path, not a command.

Research: better-than-training · `browser-policy.ts:5,108,116,603-624,680` · the allow rule is a single path compare, so the switch is one rule plus the message · shaped 2b's cost.

- **2a (recommended)** Allow segments whose command word is `blepsis`. Block every direct script run of browser-core or blepsis (`node …/browser-core.mjs`, `node …/blepsis.mjs`) and the `browser-core` skill name. The block message names `blepsis <command>` and `blepsis install`. One sanctioned spelling, so enforcement no longer depends on how the command is typed.
- **2b** Also allow `node <path>/blepsis.mjs` from the clone or skill roots. More ways in, and the path compare problem from #110 comes back for each root.

Pitfalls: `blepsis` does not match `BROWSER_TOKEN_PATTERN` (`:105`), so the Skill tool allowance must name it explicitly or it stays unrelated, which is allowed anyway. Classifier fixtures (`classifier-cases.json`) that use `bun run browser-core:test` change with 4.

### 3 · Should the framework check that blepsis is present and new enough before using it?

Missing blepsis gives `command not found`. An old blepsis missing an op gives `unknown command: <op>`. Both fail loudly at the first call.

Research: better-than-training · blepsis `blepsis.mjs:429,450`, `cdp-core.mjs:39`, run 2026-10-03 · `--version` says 0.1.0 while self-check says 0.4.0-phase-d, so any version pin is unreliable until blepsis fixes it · removed a version-pin option as a recommendation.

- **3a (recommended)** No separate check. The first call fails loudly, and the connector and hook message tell the agent to run `blepsis install`. Fewest moving parts.
- **3b** The connector runs `blepsis --self-check` once per session and requires each op the framework uses in its `commands` list. Catches an old install before work starts, costs a Chrome probe per session and a framework-held op list that drifts.
- **3c** The framework pins a minimum blepsis version. Needs blepsis to report one version first (a blepsis seed).

Pitfalls: with 3a, an agent hitting `command not found` may reach for another browser path. The hook blocks those, so the failure stays visible. The two-version mismatch is a blepsis defect either way and should be seeded there.

### 4 · How does `.claude/browser-core` leave the framework and consumers?

46 tracked files plus 280 mentions in 108 files. The two satellite replay specs are framework tests (carry F3).

Research: better-than-training · `run-factory-update.ts:341-347`, `package.json:19-22`, `.gitignore:40-42` · the updater already removes paths deleted upstream, so consumers need no migration code · made one cut the default.

- **4a (recommended)** One leaf deletes `.claude/browser-core`, moves the two satellite replay specs and their helper into the framework, drops `browser-core:test*` scripts and `.gitignore:40-42`, and rewrites every reference to `blepsis`. Consumers lose the folder on their next `admin-factory-update`. The release note says to run `blepsis install` first.
- **4b** Two steps: allow `blepsis` beside the old path now, delete the folder in a later release. Safer for a consumer machine without blepsis, at the cost of two allowed paths and a second leaf.

Pitfalls: a consumer that updates before installing blepsis loses browser work until it installs. Ignored leftovers (`node_modules/`) stay in consumer checkouts after the updater removes tracked files. The operator cutover (`blepsis install`, remove old global copies) must happen on this machine before the leaf's tests can run blepsis.

Reply `1a 2a 3a 4a`, or a numbered free-text answer.

Challenge check
A practitioner could push 3b: a lot of framework work is unattended, and failing at the first browser call is late. Against that, a self-check needs Chrome and a maintained op list. 4a assumes every consumer machine is the operator's. Fog G2 (other machines with the old install) is still open.
