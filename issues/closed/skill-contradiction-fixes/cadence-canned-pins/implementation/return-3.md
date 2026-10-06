# Return 3: package script lines for the canned pin and replay fixture check

Commit: c98646b3b921316a50abda04524b3141ba180b43

## Changed files and reasons

- `package.json` — added two script lines adjacent to `test:drip-cadence` (per brief, both-adjacent option):
  - `"test:cadence-canned": "bun .claude/skills/write-satellite-publish-cadence/scripts/verify-canned-prompts.ts"`
  - `"test:satellite-update-replay-fixtures": "bun test ./.claude/workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts"` (`./` prefix kept so bun treats it as a file path, not a name filter)

## Tests run

- `bun run test:satellite-update-replay-fixtures` — exit 0, **17 pass / 0 fail**, 84 expect() calls, 1 file [31.00ms]
- `bun -e "JSON.parse(require('fs').readFileSync('package.json','utf8'))"` — parses cleanly
- `git --no-pager diff package.json` — confirmed 2-line addition only, no unrelated reordering

## Known limitations

- `bun run test:cadence-canned` was intentionally not run: its target `verify-canned-prompts.ts` lives in a sibling unit's worktree and is not on this worktree yet. Expected to error on missing file at base; wiring is proven at lane level after both commits land.

## Unverified criteria

- AC3 (`bun run test:cadence-canned` green) — per brief, not run and not verifiable from this unit; file is another unit's deliverable.
