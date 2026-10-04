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
