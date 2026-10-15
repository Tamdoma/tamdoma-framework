# Brief U2: run-diff coverage baseline

Worktree: /home/ivan/.akrogon/worktrees/framework/coverage-page-inventory-u2
Leaf: coverage-page-inventory. Plan decision D7.

## 1. Goal

`run-diff.ts` gains the coverage migration baseline: a prior pack whose `coverage_findings` entries predate the inventory rule (all entries lack a `crawl_date` string) makes the run a coverage baseline — `RunDiff.coverage_baseline: { reason }` set, every `service_page_coverage` row reports `prior_state: "unavailable"`, `changed: false`. Proven by the spine test `a prior pack without crawl_date marks the run the coverage baseline` (already committed, currently red).

## 2. Acceptance criteria

- Prior `findings.json.coverage_findings` is an array whose entries all lack `crawl_date` (empty array included) -> `coverage_baseline` emitted with a reason string, all prior_state `unavailable`, `changed` false; `baseline` stays false; other dimensions diff normally.
- Prior entries with `crawl_date` diff as today.
- Existing spine diff tests stay green (`bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — the only currently-failing test is the two new leaf cases; your fix makes the coverage-baseline one green, the other stays red until U4 lands).
- `libraries/run-diff-contract.md` documents the new field and its check ordering.

## 3. Read-first

- `scripts/lib/run-diff.ts` — `readPriorPack`, `PriorPack` arms, `coverageStates`, `diffCoverage`, `RunDiff`, `runDiff` composition.
- `libraries/run-diff-contract.md` — service_page_coverage line ~106, baseline sections ~138-148, hard-fail list ~160.
- `.claude/hooks/tests/backlink-audit-spine.test.ts` around lines 934-965 — the pinned assertion.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

Owns:
- `.claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts`
- `.claude/skills/test-audit-backlink-portfolio/libraries/run-diff-contract.md`

Changes:
- `PriorInputs` (or the `ready` arm's shape) gains a flag, e.g. `coverageBaseline: boolean`, computed inside `readPriorPack` after the existing `coverage_findings` array validation: `true` when `coverage_findings` is an array whose every entry lacks a `crawl_date` string (entries are objects; check `typeof entry.crawl_date === "string"`; empty array -> true). Entry validity (`coverage_status` enum) still enforced by `coverageStates` as today — run both checks.
- `runDiff()` gains `coverage_baseline?: { reason: string }` on the returned `RunDiff` when `prior.coverageBaseline` is true: `reason` = a stable string (e.g. `"prior coverage_findings predate inventory crawl_date"`), and `service_page_coverage` rows report `prior_state: "unavailable"`, `changed: false` for every signature on the union (current state reported verbatim). Do not construct a fake prior map — keep the real parsed states internally but render prior_state unavailable per row.
- `RunDiff` interface gains `coverage_baseline?: { reason: string }`.
- `run-diff-contract.md`: document `coverage_baseline?: { reason }` in the shape table, a paragraph: when every prior `coverage_findings` entry lacks `crawl_date`, the run is a coverage baseline — prior states render `unavailable`, `changed` never true; and a hard-fail ordering note (the check runs after prior schema-version validation, inside the ready arm; it never replaces `baseline`/`migration_baseline`).

## 5. Do-not

- Do not touch `service-page-coverage.ts`, the entry, or any test file.
- Do not change `migration_baseline` behavior or `baseline` sentinel.
- Do not soften `coverageStates` refusals; missing `coverage_findings` key still refuses `INVALID_PRIOR_ARTIFACT`.
- A planned test staying red after correct code is a mismatch return, not a test edit.

## 6. Ordered steps (~2 files, ~8 turns)

1. Read the pinned spine test block (lines ~934-965) and the existing coverage diff tests.
2. Edit `run-diff.ts` (PriorInputs flag, readPriorPack check, RunDiff field, runDiff emission, prior_state rendering).
3. Edit `run-diff-contract.md`.
4. `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` — expect 37 pass, 1 fail (only "coverage stage runs for real on the recorded pack and replayed unclear marks" stays red; it needs U4).
5. Typecheck: `bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --types bun .claude/skills/test-audit-backlink-portfolio/scripts/lib/run-diff.ts`.
6. Commit `feat(backlink): ...`.

## 7. Commands

- `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts`
- `bun install --frozen-lockfile --backend=copyfile` first if `node_modules` is absent.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
