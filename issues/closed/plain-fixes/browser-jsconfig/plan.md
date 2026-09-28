# Plan: browser-jsconfig

Direct synthesis (`debate: no`). Source: brief, design, live checkout. No positions or rebuttals exist.

## Decisions

- **D1 — Fix is one comma.** Add `,` after `"moduleResolution": "node"` (line 5 of `.claude/browser-core/jsconfig.json`). No other key changes. Matches the live file, which is missing exactly that comma.
- **D2 — New test file `tests/unit/jsconfig.test.mjs`.** Reads the real `../../jsconfig.json` relative to the test file with `readFileSync` + `JSON.parse`, asserts parsing succeeds and `compilerOptions` is an object with `moduleResolution === "node"`. Follows the `adapter.test.mjs` precedent (`node:test`, `assert/strict`, `fileURLToPath` + `dirname` path resolution). The shape assertion stops an empty `{}` from passing.
- **D3 — No committed negative fixture.** The negative case is proven during implementation by temporarily removing the comma and showing the new test fails, then restoring. A hardcoded broken-JSON string would be a vanity test; the standing design requires the test to parse the real file and fail on the old file.
- **D4 — No package or script changes.** `node --test` auto-discovers `tests/unit/*.test.mjs`, so the new file runs under the existing `bun run browser-core:test` entry with no new deps.
- **D5 — `bun -e 1` signal is output, not exit code.** Live check shows it exits 0 while printing `Expected "," but found "lib"` at `jsconfig.json:6:5`. Verification asserts the output contains no `jsconfig.json` error text, not just exit 0.

## Read-first paths

- `issues/open/plain-fixes/browser-jsconfig/{brief,design}.md`
- `.claude/browser-core/jsconfig.json` (broken line 5, live checkout)
- `.claude/browser-core/package.json` (`test` script: `node --test`)
- `.claude/browser-core/tests/unit/adapter.test.mjs` (test style precedent)
- `.claude/browser-core/README.md` (dev-home layout; jsconfig is dev-only)
- `package.json` (`browser-core:test` entry)
- `docs/reference-index.md`, `issues/config.yaml` (checks), `learnings/LESSONS.md`

## Needed interfaces

- `node:test` `test`, `node:assert/strict`, `node:fs` `readFileSync`, `JSON.parse` — all stdlib, already used in `tests/unit/`.
- No new helpers, scripts, or dependencies.

## Acceptance criteria

- **AC1 (criterion 1):** `jsconfig.json` diff is the single comma; `git diff` shows no other key changes.
- **AC2 (criterion 2):** New test in the `browser-core:test` suite parses the real `jsconfig.json` and fails when the comma is removed.
- **AC3 (criterion 3):** `bun -e 1` in `.claude/browser-core` exits 0 with no config error in output; `bun run browser-core:test` passes; the report records both outputs.
- **AC4 (criterion 4):** `bun run hooks:parity` and `bun run contracts:verify` (the configured `checks`) pass.

## Ordered checklist

1. Add the comma per D1 (AC1).
2. Add `tests/unit/jsconfig.test.mjs` per D2 (AC2).
3. Prove the negative per D3: remove the comma, run the new test file, confirm failure, restore (AC2).
4. `cd .claude/browser-core && bun -e 1`; confirm exit 0 and output has no `jsconfig.json` mention (AC3, per D5).
5. `bun run browser-core:test` from repo root; confirm pass (AC3).
6. `bun run hooks:parity && bun run contracts:verify` from repo root; confirm pass (AC4).
7. Record the criterion-3 outputs and the negative-case evidence in the leaf report.

No agent or human doc is affected: README/SKILL.md describe `jsconfig.json` only as IDE type-checking support, which is unchanged.

## Verification

- `cd .claude/browser-core && bun -e 1` → exit 0, output contains neither `Expected` nor `jsconfig.json`.
- `bun run browser-core:test` → exit 0, new `jsconfig` test listed as pass.
- Negative: with comma removed, `node --test tests/unit/jsconfig.test.mjs` (from `.claude/browser-core`) → non-zero exit.
- `bun run hooks:parity`, `bun run contracts:verify` → exit 0.
- `git diff --stat` touches only `.claude/browser-core/jsconfig.json` + the new test file.

Credentials: none named by the brief or design; no env check applies.

## Open limitation

The test guards JSON validity plus a minimal shape assertion, not semantic correctness of the compiler options. A wrong-but-valid option value (e.g. a bad `target`) still passes; that surface belongs to `tsc -p jsconfig.json`, which is not part of this leaf's suite.

## Dependencies

None. The design names no dependencies and the fix touches only browser-core dev-home files.
