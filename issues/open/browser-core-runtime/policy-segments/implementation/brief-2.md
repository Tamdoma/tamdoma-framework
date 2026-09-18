# Brief 2: browser-default.md wording + stale teaching surface

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/policy-segments`

## 1. Goal

Implement plan decisions D8-D9: `browser-default.md` names the personal-browser exception as explicit operator request only and routes routine authenticated browsing to the dedicated profile; the runtime-enforcement paragraph reflects per-segment adapter path resolution and the foreign-path block; `write-network-link-plan/test/live.ts` stops teaching the blocked global-path form.

## 2. Acceptance criteria

1. `.claude/docs/browser-default.md:66-69` states the `chrome-cdp`/`claude-in-chrome` carve-out is for explicit operator requests only and that routine authenticated browsing uses the dedicated profile.
2. `.claude/docs/browser-default.md:119-128` (the runtime-enforcement boundary paragraph) reflects: Bash classification is per shell segment; a `node` segment is allowed only when its resolved script path is the checkout adapter `<checkout>/.claude/browser-core/scripts/browser-core.mjs`; foreign or unresolvable adapter paths are blocked.
3. No line added to `browser-default.md` matches `STATIC_RAW_BROWSER_CORE_PATTERN` (`node ... browser-core.mjs` on one line) outside negation/`allowed command` context — the unchanged static scan must stay at zero violations on the live repo.
4. `.claude/skills/write-network-link-plan/test/live.ts:9` builds the adapter path from the repo checkout (e.g. `git rev-parse --show-toplevel` or `path.join(repoRoot, '.claude', 'browser-core', 'scripts', 'browser-core.mjs')`), not `%USERPROFILE%\.claude\skills\...`.
5. `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` green (repo scan stays at zero violations).

## 3. Read-first list

- `.claude/docs/browser-default.md:55-130` — the two edit regions in context
- `.claude/hooks/infrastructure/default-browser-policy.ts` — `NEGATION_MARKERS`, `LINE_ONLY_CONTEXT_MARKERS`, `STATIC_RAW_BROWSER_CORE_PATTERN` usage via `classifyStaticBrowserText`
- `.claude/hooks/infrastructure/browser-policy.ts` — `STATIC_RAW_BROWSER_CORE_PATTERN` definition; new per-segment behavior (read the landed version)
- `.claude/hooks/tests/default-browser-policy.test.ts` — repo-scan test
- `.claude/skills/write-network-link-plan/test/live.ts` — whole file
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `browser-default.md:66-69`: tighten the user-tool bullet — explicit operator request only; routine authenticated browsing routes to the dedicated profile (owner leaf `dedicated-profile`).
- `browser-default.md:119-128`: update the Bash bullet to say per-segment classification, adapter allow by resolved path equality with the checkout adapter, foreign/unresolvable adapter path blocked. Phrase so no single line contains `node` followed by `browser-core.mjs` (e.g. "a `node` segment whose script path is not the checkout adapter").
- `live.ts:9`: replace the `%USERPROFILE%\.claude\skills\browser-core\scripts\browser-core.mjs` literal with the checkout adapter path; keep the rest of the file's spawn assertions unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch `classifyStaticBrowserText`, the scanner, or `scan-snapshot.json` — criterion 3 of the leaf pins the static scan unchanged.
- Do not rewrite `browser-default.md` beyond the two named regions — the leaf owns only :66-69 and :119-128.
- Do not change `live.ts` behavior beyond the adapter path — it is a live-gated test, not part of the hook suite.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B. Restating: scanner code, snapshot, doc regions outside the named lines, and live.ts logic are the exclusions; a mismatch return is the only path around them.

## 6. Ordered steps

1. Edit `browser-default.md:66-69` (criterion 1).
2. Edit `browser-default.md:119-128` (criteria 2, 3).
3. Edit `live.ts:9` (criterion 4).
4. Run `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` — green (criterion 5).

Advisory size: 2 files, under 10 turns.

## 7. Commands

- `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=9c1969b8776d930c42fa7f173f1c2308e68b07a0` (changed-tests command).
- `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` as the unit's targeted evidence.

## 8. Done-when, evidence and report

All five criteria met; pasted green output; `test_changed` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
