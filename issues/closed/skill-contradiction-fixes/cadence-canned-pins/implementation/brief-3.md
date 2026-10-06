# Brief 3: package script lines for the canned pin and replay fixture check

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-canned-pins-u3`

## 1. Goal

Plan decision D4: the canned staleness pin and the replay fixture check must be runnable via package scripts.

## 2. Acceptance criteria

1. `package.json` `scripts` gains exactly two lines:
   - `"test:cadence-canned": "bun .claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts"`
   - `"test:satellite-update-replay-fixtures": "bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts"`
   Both in the same style/region as the existing `"test:drip-cadence"` line (the `./` prefix on the test path is required — bare `bun test <path>` is a name filter that runs zero tests; see learnings).
2. `bun run test:satellite-update-replay-fixtures` exits 0 with 17 pass / 0 fail at base.
3. `bun run test:cadence-canned` will fail at base because `verify-canned-prompts.ts` is a sibling unit's file not yet on your worktree — do NOT run it and do NOT create the file. Its wiring is proven at the lane level after both commits land.

## 3. Read-first

- `package.json` scripts block around `"test:drip-cadence"` (~line 113) — match naming/ordering style.
- The implement-issue skill's `ponytail.md` — this is a 2-line diff; do not make it more.

## 4. Change list and needed interfaces

Owns: `package.json` only. Add the two script lines. Ordering among scripts: follow surrounding alphabetical/grouped convention near `test:drip-cadence`/`test:e2e:satellite-update-replay` — place `test:cadence-canned` near `test:drip-cadence` and `test:satellite-update-replay-fixtures` near the other satellite-update script (`test:e2e:satellite-update-replay` ~line 21) OR both adjacent to `test:drip-cadence` if that reads cleaner; either is acceptable, keep it tidy.

No ordering vs other units: disjoint path (only package.json).

## 5. Do-not

- Do not touch any other file. Return a mismatch instead.
- Do not add the scripts to `framework:verify:core` or any aggregate — not in the plan.
- Do not run `bun run test:cadence-canned` (its target file lives in another unit's worktree; it would error on missing file — that is expected and not a defect of your diff).
- Do not reorder or reformat unrelated script lines.
- Exceptions: a revised brief from A authorizing the change.

## 6. Ordered steps

1. Edit package.json, add the two lines.
2. Verify `bun run test:satellite-update-replay-fixtures` exits 0 (17 pass). Paste output.
3. Verify `bun -e "JSON.parse(require('fs').readFileSync('package.json','utf8'))"` parses cleanly.
4. Commit package.json alone, message like `test(cadence-canned): package scripts for canned pin and replay fixtures check`.

Advisory: 1 file, under 6 turns.

## 7. Commands

Changed-test command (run in the worktree):
`AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify`

Plus your step-2/3 evidence runs.

## 8. Done-when, evidence and report

Done when: both lines added, replay fixtures script proven green, JSON parses, commit made, report filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
