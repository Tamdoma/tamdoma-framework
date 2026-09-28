# Review B: body-link-host (check.review)

Blind review. Peer review not read. No debate artifacts exist (`debate: no`), as expected.

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Reviewed head: `1ccedba14b1cd2d35ce9eed8b74a1f06e5711787` (2 commits, 7 files, worktree clean)
- No `AREA.md` in the diff, so no area-path audit applies.
- No file under `issues/` on the branch.

## Coverage

- C1/D1: Page-unit bullet carries the body-position rule with all required elements (exactly one sentinel at the host spot, refusal when the kind never hosts, per-site reference). Slots untouched, handoff untouched.
- C2/D5: new test renders via `inject-context --render meta-batch-slot-1`, asserts rule key phrases plus a `## Subroutine:` section, and guards all five slot SKILLs with a concatenated literal.
- C3/D2-D4: `refusalTargets` keys `page_slug + normalized href` with `URL.canParse` guard and `existsSync` missing-file guard; `allMissing` split preserves the existing sort for both arrays; details `{planned, present, missing, refused}` with rendered-count `present`; throws only on unexcused `missing`. `requiredInputPaths` untouched.
- C4/D6: `writeRefusals` helper, refused-passes case with exact details (`planned 2, present 1, missing [], refused [nested]`), wrong-target-fails case reusing the failure helper, `refused: []` in existing exact assertions, both cases registered.
- C5-C7/D7: subroutine Inputs plus excuse step, quickref row, SKILL catalog row all updated.
- D8: diff holds only the 7 planned files; no weaver, finalize, assembly, prep, live-replay, slot, or preflight change; no new env vars.

## Docs and stale claims

Grep for `CLIENT_LINK_PAYLOAD_MISSING` in all `.md` under `.claude/` and `docs/` finds no claim outside the three updated audit docs. The parent quickref batch-lane paragraph describes worker duties at a level the new rule does not contradict. No unchanged doc page carries a stale claim about the changed behavior.

## Tests vs criteria

AC1-AC3 each have a real-script test (rendered injection, exact-details audit assertions); no mocks of the unit under test; exact-string assertions cover only fixed references that run literally. Red-then-green evidence is pasted in the report and both suites re-ran green at the reviewed head (below).

## Verification evidence (rerun by B at reviewed head)

- `bun test ./batch-sentinel-instruction.test.ts`: 2 pass, 0 fail, 14 expects.
- `bun run test:audit-satellite-network`: exit 0; all 10 client-link lines PASS including the 2 new cases.
- `bun run lint`: exit 1 with findings only in `.claude/hooks/infrastructure/...`; zero findings in any of the 7 touched files. Combined with the report's base reproduction (exit 1 at `dfaefb46b`), the Done-4 `framework:verify` miss is pre-existing and out of scope, read per the red-baseline lesson as no new errors in touched files.

## Findings

No fixes. No nits.

## Verdict

`ready`
