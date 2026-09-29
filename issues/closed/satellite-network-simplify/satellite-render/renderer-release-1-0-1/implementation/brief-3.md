# Brief-3: harness current-version triage + selection proof

## 1. Goal

Move harness references that mean "current" to 1.0.1 and prove fresh-build selection. Plan decisions: D5-move, D8 (explicit record-version assertions).

## 2. Numbered acceptance criteria

- C1: `test/render-fixture-run.ts`: `CURRENT` is `"1.0.1"`; the `--variant-fixture` file writes `renderer_version "1.0.1"` (its `_schema_version` stays `"1.0.0"`); the target-mismatch message asserts `0.9.0` vs `1.0.1`; the related comment names `1.0.1`.
- C2: `test/run-render-sites.test.ts`: upgrade `to_version`, intent-notes, record, and two-version `afterAssignment`/`recordVersion`/mismatch assertions that mean the current target read `1.0.1`; the `0.9.0`/`0.0.0` pins stay. The "renders all sites" test asserts every fresh site's `build-record.json` carries `renderer_version "1.0.1"`.
- C3: `test/render-page.test.ts` ctx `rendererVersion` is `'1.0.1'`.
- C4: Targeted runs pass: `render-page.test.ts` whole file, plus the `run-render-sites.test.ts` cases "renders all sites", "variant fixture", "upgrade intent", "upgrade migrates" via `-t` filters. Paste each result.
- C5: `git diff` on the three files shows only intended `1.0.1` literals plus the C2 assertion; no `_schema_version` or stay-list literal changed.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — `CURRENT` (~line 268), two-version flow, `--variant-fixture` write (~lines 400-425).
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — upgrade (~lines 265-290), upgrade-migrate (~lines 295-330), "renders all sites" per-site checks (~lines 130-170), `siteDir` helper.
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` — ctx at line 15.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff wins.
- Open the index only on a gap in this list.

## 4. Change list and needed interfaces

- `test/render-fixture-run.ts`: 4 small edits per C1 (`CURRENT`, comment, `includes("1.0.1")`, fixture `renderer_version`). `_schema_version` lines untouched.
- `test/run-render-sites.test.ts`: literal moves per C2 plus, inside "renders all sites" per-site loop, read `build-record.json` via existing `siteDir` + `readFileSync`/`JSON.parse` and `expect(record.renderer_version).toBe("1.0.1")`.
- `test/render-page.test.ts`: one ctx literal per C3.
- Chunks that must land first: brief-1 (running renderer is 1.0.1; a 1.0.0 fixture file would halt mismatch). Paths this unit owns: the three files. Shared test resource: none (own `-t` runs under `.temp/render-sites-tests`). Consumed output: frozen 1.0.1 + bumped constants from brief-1.

## 5. Do-not, reasons and exceptions

- Do not change `0.9.0`, `0.0.0`, or any `_schema_version` literal; they pin old/fixture versions by design. Exception: revised brief from B.
- Do not touch `record-expectations.ts` scenario versions, `variant-assignment.test.ts`, the enum inventory, or the new frozen test; units 1, 2, 4 own them. Exception: revised brief from B.
- Do not weaken assertions to chase green; a red run is evidence, report it. Exception: none.
- Do not call the paid Anthropic API (subscription only). Exception: none.
- Restated: scope and the current-vs-release triage are locked; the way past one is a mismatch return with evidence, and the only exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. `bun install` in the worktree, then read the three files' version literals. (Setup.)
2. Edit `render-fixture-run.ts` per C1. (File: fixture-run; criterion C1.)
3. Edit `run-render-sites.test.ts` per C2, including the fresh-record assertion. (File: run-render-sites; criterion C2.)
4. Edit `render-page.test.ts` ctx per C3. (File: render-page; criterion C3.)
5. Run `bun test` on `render-page.test.ts`, then each `-t` subset below; paste all results. (Criterion C4.)
6. Review `git diff` for C5, run the section-7 gate, `git add` only the three files (never `.temp/`), commit, return the commit ID with the section-8 report.

Advisory size: about 3 files, under 16 turns.

## 7. Commands

Changed-test gate (run before returning, with this exact base):

```bash
AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175 bun run hooks:parity && bun run contracts:verify
```

Targeted iteration (run in the worktree, one `-t` per command; do not run the whole `test:render-satellite` suite, sibling files land separately and B runs the full suite):

```bash
bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "renders all sites"
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "variant fixture"
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "upgrade intent"
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "upgrade migrates"
```

## 8. Done-when, evidence and report

Done when C1–C5 hold, the gate passes, and only the three files are committed. Paste each targeted run plus the gate result and a one-line-per-file diff summary.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Mismatch resolution (B, 2026-09-28, no worker rerun)

Worker returned commit e3068706 plus M1: section-7 filter `-t "variant fixture"` matched 0 tests; the case is named `fixture variant assignment is honored verbatim`. B accepts with correction `-t "fixture variant"`. No rerun: the worker already ran the corrected filter and it passed (1 pass), so the intended evidence is in hand.
