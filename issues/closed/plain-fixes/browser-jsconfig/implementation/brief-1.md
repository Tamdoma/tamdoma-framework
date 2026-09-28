# Brief-1: browser-jsconfig fix + test (single unit)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/browser-jsconfig-u1`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/plain-fixes/browser-jsconfig/plan.md` (binding; D1–D5 below are copied from it)

## 1. Goal

`.claude/browser-core/jsconfig.json` becomes valid JSON and a `browser-core:test` suite test parses the real file and fails on invalid JSON. Plan decisions: D1 (fix is one comma after `"moduleResolution": "node"`, line 5, no other key changes), D2 (new `tests/unit/jsconfig.test.mjs` reading the real file via `readFileSync` + `JSON.parse`, asserting parse success and `compilerOptions.moduleResolution === "node"`), D3 (no committed negative fixture; red proven against the old file), D4 (no package/script/dep changes), D5 (`bun -e 1` signal is output content, not exit code — it exits 0 even while printing the config error).

## 2. Numbered acceptance criteria

- **AC1:** `git diff` on `.claude/browser-core/jsconfig.json` shows only the added comma; no other key changes.
- **AC2:** `tests/unit/jsconfig.test.mjs` exists in the worktree, parses the real `../../jsconfig.json`, passes on the fixed file, and fails on the broken file (fail-first evidence pasted).
- **AC3:** `bun -e 1` run in `.claude/browser-core` exits 0 with output containing neither `Expected` nor `jsconfig.json`; `bun run browser-core:test` from repo root passes with the new test listed.
- **AC4:** The section-7 changed-test command passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/plain-fixes/browser-jsconfig/plan.md` (full contract)
- `<worktree>/.claude/browser-core/jsconfig.json` (broken line 5: missing comma after `"moduleResolution": "node"`)
- `<worktree>/.claude/browser-core/tests/unit/adapter.test.mjs` (pattern to copy: `node:test` + `assert/strict` + `fileURLToPath`/`dirname` path resolution)
- `<worktree>/.claude/browser-core/package.json` (`test` script is `node --test`, auto-discovers `tests/unit/*.test.mjs`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Edit: `.claude/browser-core/jsconfig.json` — add one `,` at end of line 5. Nothing else.
- Add: `.claude/browser-core/tests/unit/jsconfig.test.mjs` — ESM; `import { test } from 'node:test'`, `assert/strict`, `readFileSync` from `node:fs`, `resolve`/`dirname` from `node:path`, `fileURLToPath` from `node:url`; resolve `../../jsconfig.json` from the test file, `JSON.parse` the bytes, assert `compilerOptions` is an object with `moduleResolution === "node"`.
- Needed interfaces: stdlib only (`node:test`, `node:assert/strict`, `node:fs`, `node:path`, `node:url`, `JSON.parse`). No new helpers or deps.
- Chunks that must land first: none. Paths this unit owns: the two files above. Shared test resources: none.

## 5. Do-not, reasons and exceptions

- Do not change any other key, file, script, or dependency. Reason: the plan locks the diff to one comma plus one test; extra edits widen review scope. Exception: none.
- Do not add a committed broken-JSON fixture or negative-case string. Reason: D3 forbids it as a vanity test; red is proven against the real old file. Exception: none.
- Do not touch docs (`README.md`, `SKILL.md`, `AREA.md`) or `package.json` files. Reason: plan states no doc is affected and D4 locks scripts. Exception: none.
- Do not change plan scope or any interface; return a mismatch with evidence to the plan author instead. Reason: locked decisions belong to the plan. Exception: a revised brief from B authorizing that change.
- Restated: no extra edits (locked diff), no fixture (vanity test), no docs/scripts (unaffected surface), no scope changes without a revised brief — mismatches return with evidence.

## 6. Ordered steps

1. Read the plan and the broken `jsconfig.json` (AC1, AC2).
2. Write `tests/unit/jsconfig.test.mjs` per section 4; run `node --test tests/unit/jsconfig.test.mjs` from `.claude/browser-core` against the still-broken file and paste the failure (red, AC2). No `npm install` needed: the test uses stdlib only.
3. Add the comma per D1 (AC1); rerun the single test file, confirm green (AC2).
4. Run `bun -e 1` in `.claude/browser-core`; confirm exit 0 and output contains neither `Expected` nor `jsconfig.json` (AC3).
5. Run `bun run browser-core:test` from repo root; confirm pass with the new test listed (AC3).
6. Run `bun install` once at repo root if `node_modules` is absent, then the section-7 command (AC4).
7. Commit only the two owned files in the worker worktree; return the commit ID with the section-8 report.

Advisory size: about 2 files and under 8 turns (each file costs a read, an edit, and a test run). Work clearly beyond this returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Changed-test command (run from the worker worktree root, with this exact base):

```bash
AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625; export AKROGON_BASE; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted criterion checks (the meaningful tests from section 2; not the full suite):

```bash
cd .claude/browser-core && node --test tests/unit/jsconfig.test.mjs
cd .claude/browser-core && bun -e 1
bun run browser-core:test
```

Do not run the full framework suite; B runs it after the wave lands.

## 8. Done-when, evidence and report

Done when AC1–AC4 hold with pasted command results for: the red run (step 2), the green single-file run (step 3), `bun -e 1` output (step 4), `browser-core:test` (step 5), and the section-7 command (step 6). Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
