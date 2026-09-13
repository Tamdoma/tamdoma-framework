# Sub-brief 2: policy assertion + docs

## 1. Goal

Pin the raw-launch block in the browser-policy test and document `launch` in both doc surfaces (plan D8–D9). Leaf acceptance criteria 5–6.

## 2. Acceptance criteria

1. `.claude/hooks/tests/browser-policy.test.ts` contains a test asserting `classifyBrowserCommand('google-chrome-stable --remote-debugging-port=9222')` returns `status: 'blocked'` and `violationKind: 'chrome-debug-launch'`.
2. `bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts` green (run from worktree root; `./` prefix required — bun treats a bare path as a name filter).
3. `browser-core/SKILL.md`: `launch` row in the control table (first row), "29 operations" → 30, prerequisites mention `launch`, env knobs list `CDP_BROWSER_BINARY` and `CDP_PROFILE_DIR`, error surface lists `BrowserNotInstalledError`, operator-state paragraph names `runtime/browser-profile`.
4. `connectors/browser-automation.md`: `launch` row in the control table, prerequisites rewritten to use `launch` (no manual Chrome start), env table gains `CDP_BROWSER_BINARY` + `CDP_PROFILE_DIR`, error-code table gains `browser_not_installed` (false) and `browser_launch_failed` (true), the "does not auto-spawn Chrome" note corrected, frontmatter `version: "3.0.0"` → `"3.1.0"`.
5. Both docs name the six Linux binaries: `google-chrome-stable`, `google-chrome`, `chromium`, `chromium-browser`, `brave-browser`, `microsoft-edge`.

## 3. Read-first list

- `issues/open/browser-cdp-setup/browser-core-launch/plan.md` (D8–D9 binding)
- `.claude/hooks/tests/browser-policy.test.ts` — test style
- `.claude/hooks/infrastructure/browser-policy.ts` — `CHROME_EXECUTABLE_NAME` already covers `google-chrome-stable`; verify by reading, do not edit
- `.claude/browser-core/SKILL.md` — table format, env knobs section, error surface section
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md` — table format, prerequisites, env table, error-code table, Notes section
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- `.claude/hooks/tests/browser-policy.test.ts`: append one `test('raw google-chrome-stable debug launch stays blocked', ...)` asserting the decision above. Inline command string, not a fixture entry.
- `.claude/browser-core/SKILL.md`: edits per criterion 3. `launch` signature is empty; summary: launch a Chrome-family browser with `--remote-debugging-port=0` on `127.0.0.1`, fixed profile, writes the runtime port file.
- `.claude/skills/_shared/subroutines/connectors/browser-automation.md`: edits per criterion 4.

## 5. Do-not, reasons and exceptions

- No edit to `browser-policy.ts` or `fixtures/browser-policy/*` — criterion 5 of the leaf forbids it; the test file is the only allowed surface.
- No new fixture entries — same reason.
- No doc claims beyond the shipped behavior — `launch` takes no arguments; config is `CDP_BROWSER_BINARY`/`CDP_PROFILE_DIR` env only.
- Do not renumber or reword unrelated doc sections — minimal diff.
- Mismatch → return a mismatch report with evidence; exception is a revised brief from B.

## 6. Ordered steps

1. Add the inline test to `browser-policy.test.ts`; run `bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts` from worktree root → green.
2. Edit `browser-core/SKILL.md` per criterion 3.
3. Edit `connectors/browser-automation.md` per criterion 4.
4. Grep-verify both docs contain `launch`, `CDP_BROWSER_BINARY`, `CDP_PROFILE_DIR`, and all six binary names.

Advisory size: 3 files, under 15 turns.

## 7. Commands

Changed-tests: `bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts` (from worktree root)
Configured gate: `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria 1–5 green with pasted outputs and grep evidence.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
