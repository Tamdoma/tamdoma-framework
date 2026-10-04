# Profile rules after the move

## Question
Q1: Do the dedicated-profile default (L4) and personal profile only on explicit request (L3) become the standalone tool's own behavior, or stay framework policy enforced by the hook?

### Carries
- L4 issues/closed/browser-core-runtime/dedicated-profile/design.md:6,9-10. L3 issues/closed/browser-core-runtime/policy-segments/design.md:10.
- Seed #110 urgency: agent wanted "live Chrome profile via CDP" for research.
- (B, reshape-check F2) Today L4 lives in the runtime (dedicated profile, foreign port file rejected at `.claude/browser-core/scripts/cdp-core.mjs:333`) and L3 in framework authorization (`mcp__claude-in-chrome__*` stays WARN). Keeping that split after extraction is an option. The operator answer reverses only L1.

## Findings (2026-10-04)
- Full returns: slots/profile-rules-A.md, -B.md, -merged.md, slots/profile-indirection-rebuttal-B.md.
- (A,B) Locks settle ownership. L4 lives in blepsis (`cdp-core.mjs:283,367-381,468-487`). L3 is claude-in-chrome behind the fallback-gate prompt.
- (A,B) Chrome 136+ ignores remote debugging on the default personal data dir (Will Harris, developer.chrome.com/blog/remote-debugging-port, 2025-03-17).
- (B) blepsis trusts `CDP_PROFILE_DIR`. It checks the port file, not whose data the dir holds. Isolated measurement runs use their own profile (`page-measure.mjs:253-295`).
- Rebuttal applied: 1b split into 1b (block overrides, A) and 1c (personal dir through blepsis, B). "Duplicates guarantees" dropped as a reason.

## Operator answer 2026-10-04 (round 1)
Verbatim: "1a - keep in mind, I will be updating blepsis, and rewriting it to make it extremely fast for agents. I'll create my own custom profile and email that the agents will use all the time."
B final check: slots/profile-rules-final-check-B.md (F7-F10 applied).

## Taken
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

## Superseded 2026-10-04
- 1a's personal-tab clause is replaced by fallback-gate Taken (final): the framework has no personal-tab route and ignores claude-in-chrome. `browser-default.md` drops the L3 personal-profile path instead of naming a gate. The rest of 1a and the CLI-surface inventory stand.
