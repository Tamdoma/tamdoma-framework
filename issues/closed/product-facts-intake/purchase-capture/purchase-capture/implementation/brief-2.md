# Worker brief 2: reviewHandoff signature + replay exports (U2)

## 1. Goal

Small interface changes the ecommerce case consumes (plan D9): parameterize `reviewHandoff` on a `LaneConfig` and export what the ecommerce driver and tests import.

Worktree: `/home/ivan/.akrogon/worktrees/framework/purchase-capture-u2` (paths relative). Commit only your owned files.

## 2. Numbered acceptance criteria

1. `capture-review.ts` exports `interface LaneConfig` and `const LANE_CONFIG` (add `export` to the existing declarations, no shape change).
2. `reviewHandoff` signature becomes `reviewHandoff(lane: LaneConfig, consumer: string, laneName: ReviewLane, handoffRel: string): JsonObject`; its body reads `lane` from the parameter instead of `LANE_CONFIG[laneName]`. Keep everything else identical.
3. Both existing call sites updated: inside `runLane` (`capture-review.ts`) pass `LANE_CONFIG[laneName]`; in `capture-local.ts` `review()` pass `LANE_CONFIG['website']` (import `LANE_CONFIG` too).
4. `replay.ts` gains:
   ```ts
   export const ecommerceRoot: string = path.join(import.meta.dir, 'ecommerce');
   export const ecommerceCaseDir = (caseName: string): string => path.join(ecommerceRoot, caseName);
   ```
5. Typecheck clean; no other file changed.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts` — `LaneConfig`, `LANE_CONFIG`, `reviewHandoff`, `runLane` call site.
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts` — `review()` calls `reviewHandoff(root, 'website', reviewRel)`; update to the new signature.
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` — export block to extend.
- `skill-file: /home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `capture-review.ts`, `capture-local.ts`, `replay.ts` (all under `.claude/hooks/tests/fixtures/client-voice-spine/`; replay.ts sits one level up beside `scripts/`).

- `capture-review.ts`: `export interface LaneConfig` (already declared — add `export`); `export const LANE_CONFIG`; `reviewHandoff(lane, consumer, laneName, handoffRel)`; `runLane` call → `reviewHandoff(LANE_CONFIG[laneName], root, laneName, reviewRel)`.
- `capture-local.ts`: import `LANE_CONFIG` alongside `reviewHandoff`/`pinLabel`; `review()` → `reviewHandoff(LANE_CONFIG['website'], root, 'website', reviewRel)`.
- `replay.ts`: the two exports above next to `websiteRoot`/`websiteCaseDir`.

## 5. Do-not, reasons and exceptions

- Do NOT rename fields, reorder outputs, or touch any other function — sibling and existing consumers depend on shapes. Exception: none.
- Do NOT run live sessions, capture drivers, or tests that spawn `claude`. Exception: typecheck and `bun test` on files that need no recordings if you want a smoke run — optional.
- Do NOT touch the fixture tree or `capture-website.ts` — sibling units own them.
- Reasons: this unit exists only to expose interfaces; the exception to any exclusion is a revised brief from A.

## 6. Ordered steps

1. `capture-review.ts` edits (criteria 1-3 first call site).
2. `capture-local.ts` call-site edit (criterion 3).
3. `replay.ts` exports (criterion 4).
4. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then `bun run hooks:typecheck`.
5. Commit your owned files.

Advisory size: 3 files, under ~12 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (worktree has no node_modules)
- `bun run hooks:typecheck`
- `bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts` — regression smoke on the edited drivers' imports (no claude, no recordings needed).

## 8. Done-when, evidence and report

- Typecheck clean, capture-failure-layouts green, commit id returned.
- Report with the four fill-in lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
