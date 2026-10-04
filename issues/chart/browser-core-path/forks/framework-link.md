# Framework link to the standalone tool

## Question
Q1: How does the framework call the standalone tool (fixed path or command), what does the hook allow, how does the framework check the tool is present and compatible, and how are `.claude/browser-core` and its 111 references removed from the framework and consumers?

### Carries
- adapter-source Taken (operator 2026-10-01).
- Old L1 foreclosed "global copy with capability verification". That foreclosure is reversed with L1.
- Connector `.claude/skills/_shared/subroutines/connectors/browser-automation.md:93-101` pins the checkout path today.
- The framework updater removes files deleted upstream only within its ownership rules (run-factory-update.ts).
- (B, reshape-check F3) The two satellite replay specs under `.claude/browser-core/tests/e2e/` are framework tests (`satellite-live-replay.spec.mjs:18` imports `skills/_shared/libraries/static-http.mjs`, root `package.json:21-22` runs them). They move into the framework, not into the standalone repo.

## Findings (round 1, 2026-10-03, framework 14cd7b667, blepsis 90e325e)
- Full returns: slots/framework-link-A.md, slots/framework-link-B.md, merged slots/framework-link-merged.md, rebuttal slots/framework-link-rebuttal-B.md.
- (A,B) Every framework caller spawns the CLI. None imports browser-core modules. blepsis is one PATH command linked by `blepsis install`.
- (A,B) Policy allows only the checkout node script (`browser-policy.ts:603-624`). `blepsis` classifies unrelated today.
- (A,B) The updater removes tracked paths deleted upstream (`run-factory-update.ts:341-349`). 106-108 files reference browser-core.
- (A) blepsis is not installed on this machine yet. The old `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` remain.
- Disagreement: A recommends no presence check. B recommends `blepsis --self-check` before each browser workflow.

## Operator answers 2026-10-03 (round 1)
Verbatim: "1a | 2a - look up the entire framework for "browser-core" leftovers and for any claude in chrome calls or any "dev-browser" calls. They all need to be removed. | 3 - In case Blepsis isn't installed, allow it to use native claude in chrome browser, but prompt the operator (stopping prompt) to install Blepsis, or say that he will continue using the native claude in chrome | 4a | 5a |"
Correction, verbatim: "no, don't remove claude in crome, but blepsis should be strongly prefered."
Then: "consult with slot B about this as well". B final checks: slots/framework-link-final-check-B.md, slots/framework-link-final-check-2-B.md (F1-F6 applied below).

## Taken
- 1a: `blepsis <op>` on PATH is the framework browser call everywhere. Reason: one spelling, and every caller already spawns a CLI. Foreclosed: fixed file path.
- 2a: the hook allows the `blepsis` command word and skill and names `blepsis <op>` and `blepsis install` in its messages. Direct script runs of browser-core or blepsis stay blocked. Other existing allowances (Playwright install, framework E2E scripts, `browser-policy.ts:82-85`) are unchanged. claude-in-chrome stays (correction). Foreclosed: direct node script paths.
- 2 sweep: remove every framework browser-core leftover and every dev-browser use (0 framework references today, and the skill is already blocked by `browser-policy.ts:105,684`). claude-in-chrome stays. The sweep boundary and chrome-cdp go to [fallback-gate](fallback-gate.md).
- 3: blepsis strongly preferred. Without blepsis, claude-in-chrome only after a stopping prompt: install blepsis or continue with claude-in-chrome. The mechanism goes to [fallback-gate](fallback-gate.md). Foreclosed: A's no-check and B's self-check as written.
- 4a: delete upstream. The updater removes installed-owned tracked paths absent from the incoming release (`run-factory-update.ts:266-283,342-349`). It has no baseline in markerless mode (`:306-310`) and stops on local edits unless overwrite is chosen (`:840-842`). Consumer-only and untracked remnants are outside automatic removal and need operator review. No new remnant report (B F6).
- 5a: one release switches every reference, and the satellite replay specs move into the framework. Foreclosed: forwarding wrapper.
- Live 2026-10-03 18:03: blepsis installed (`~/.local/bin/blepsis`, skill links). The old `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` are still present (cutover step 1 done, removals pending).

## Superseded 2026-10-04
- 3 is replaced by fallback-gate Taken (final): no stopping prompt, the framework ignores claude-in-chrome, agents without blepsis use their harness default.
- 2a messages use the fallback-gate G2 install message (clone, then `./blepsis install`) wherever `blepsis` does not resolve. `blepsis install` alone applies only when blepsis already resolves.

## Proof 2026-10-04: blepsis CLI calls the leaf makes
- Identity: operator's local user. No keys. `blepsis` resolves to `~/.local/bin/blepsis` → `/home/ivan/Work/infra/blepsis/blepsis` (clone 90e325e). `--version` prints 0.1.0. `--self-check` reports 0.4.0-phase-d, `adapter: unified`.
- `blepsis list_tabs`: exit 0, one line of tab JSON on stdout, `cdp.list` event on stderr. Read-only.
- `echo <html> | blepsis render_html - --output <scratch>/probe.png --width 200 --height 100`: exit 0, 569-byte PNG, 672 ms, result JSON on stdout. File deleted (checked absent).
- `blepsis --self-check`: exit 0.
- `blepsis nosuchop`: prints "unknown command: nosuchop".
- Limits: list_tabs attached to the browser already running. No navigate or snapshot was run. The legacy `~/.tamdoma/browser-core/runtime` still exists next to `~/.blepsis/runtime`, and these calls ran without `blepsis migrate`. That does not prove a fresh machine works.

## Operator cutover 2026-10-04 (human-only prerequisite, owner: operator)
- Removed `~/.claude/skills/browser-core` and `~/.codex/skills/browser-core` (checked absent).
- `blepsis migrate` first refused with `migrate-dest-exists` because `~/.blepsis/runtime` already existed. The operator moved it to `~/.blepsis/runtime.unused`, then `blepsis migrate` moved the legacy profile and render dirs into `~/.blepsis/runtime`.
- `blepsis list_tabs` exit 0 on the migrated runtime. `blepsis navigate <tab> https://www.linkedin.com/feed/` succeeded but landed on the LinkedIn login page.
- Operator: "i don't care about the carryovers, we'll start from 0". Login carryover is not a requirement.
- Leftovers, the operator's call: `~/.blepsis/runtime.unused`, plus `browser-pin.json`, `DevToolsActivePort` and `pages.json` in `~/.tamdoma/browser-core/runtime`.

## Proof 2026-10-04 (after migrate): CDP ops on the dedicated browser
- Identity and target as above, runtime `~/.blepsis/runtime` after `blepsis migrate`. Tab `41A96ADE` (the operator's tab).
- `blepsis eval 41A96ADE 'document.title'`: exit 0, printed the page title. `blepsis snapshot 41A96ADE`: exit 0, ARIA tree on stdout.
- `blepsis navigate 41A96ADE https://example.com`: exit 0, "Navigated to https://example.com".
- `blepsis navigate <tab> data:…` and `about:blank`: exit 1, stderr envelope `{"name":"ActionFailedError","code":"action_failed","retryable":false,…}` with "Only http/https URLs allowed". Callers that navigate to non-http URLs must use `open_tab` or render ops instead.
- Cleanup: none needed. The tab was left on example.com.
- Limits: no `open_tab`, `click`, `type` or `screenshot` call. One tab, one machine.

## Proof 2026-10-04: every blepsis op in an isolated runtime (B F16)
- Invocation record: [slots/proof-blepsis-ops-2026-10-04.md](../slots/proof-blepsis-ops-2026-10-04.md).
- Identity: operator's local user, no keys. blepsis clone 90e325e, Google Chrome 154.0.8037.57, Linux.
- Grant: local only. Target was a disposable static site (`python3 -m http.server 8765` on 127.0.0.1 serving two scratch pages) and a scratch runtime `BLEPSIS_RUNTIME_DIR=/tmp/bp.znfZ BLEPSIS_QUIET=1`, so blepsis launched its own Chrome on `/tmp/bp.znfZ/browser-profile`. The operator's browser and `~/.blepsis/runtime` were not touched.
- Exit 0 with the expected output: `launch`, `--self-check`, `list_tabs`, `--port <n> list_tabs`, `open_tab` ("Opened new tab: <8hex>  <url>"), `navigate`, `set_viewport`, `eval` (strings and JSON), `snapshot`, `html`, `network`, `click` (button, summary, input), `click_xy`, `type` (value read back "hello"), `press_key Tab`, `scroll`, `wheel`, `select_option`, `wait_for_selector`, `upload_file <t> '#file' up.txt` (cwd-relative path, files.length 1), `screenshot`, `emulate_media` (set and clear), `set_script_enabled` (false and true), `set_geolocation`, `set_locale`, `set_timezone`, `reload`, `extract_text_style_evidence <url> --color-scheme light` (JSON with `records`), `render_pdf <url> --output` (PDF), `render_html <file> --output --width --height` (PNG), `capture_creative <file> --output --format jpeg` (JPEG), `stop <t>`.
- Failed, blepsis defects:
  - `set_user_agent` and `emulate_device` exit 1, `action_failed`, "userAgentMetadata.platformVersion required". Chrome on Linux reports `platformVersion: ""` and blepsis's baseline capture rejects the empty string (`scripts/cdp-core.mjs:1032-1036,1176-1194`). No framework executable caller uses either op. Only instructions name them.
  - `back` exit 1, `event_timeout`, retryable. The page did go back (`location.pathname` was `/`), but no `Page.loadEventFired` arrived. No framework executable caller uses it.
  - `stop` with no target exits 1 with ENOENT for each stale socket once the daemons are gone.
- Arg rules learned: `upload_file` needs a workspace-relative path. `render_pdf` and `capture_creative` need `--output` (exit 2 without it). The framework caller `press-release-deliverables.mjs:407-409` passes `--output`.
- Isolation hazards: a runtime dir that does not exist yet is refused with `legacy-runtime-unmigrated` while legacy files remain in `~/.tamdoma/browser-core/runtime`. A long runtime path breaks the Unix socket (~107 chars, `daemon_start_failed`/EINVAL).
- Cleanup: killed the scratch Chrome and the http server, deleted `/tmp/bp.znfZ` and the scratch site. Checked: no matching process, both paths absent.
- Earlier tab `41A96ADE` is the operator's own tab in their own browser, not a created fixture. It was left on https://example.com. Nothing to delete.
- Limits: one machine, Linux only, a local static site. It does not prove behaviour on real sites, macOS, or a machine without the legacy runtime.
