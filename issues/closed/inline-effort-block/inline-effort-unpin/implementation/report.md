# Implementation report: inline-effort-unpin

Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`. Head: `c637c9ca53bc4fada863c9316223b282b7e4f08a`. Three wave commits (U1, U2, U3), no leftover edits, lane clean.

## Changed files and reasons

- `.claude/workflow/scripts/contracts-verify.ts` (U1) — D2: new `<rel>: effort pinned without context: fork` finding; `model pinned without effort` gated to `context: fork`. D3: `forked` flag on skill records, `missing-effort` / `effort-mismatch` / `non-medium-without-basis` fire only for forked skills; 4 names removed from `EFFORT_ORACLE` and `OPERATOR_2026_09_23`. `SCRIPT_LANE_SKILLS` untouched.
- 8 script-lane SKILL.md (U1) — D1: `effort:` line deleted only; `model`, `lane: script`, rest unchanged.
- `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md`, `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` (U1, revised brief) — same one-line `effort:` delete. The frontmatter walker scans every SKILL.md except `_template`, so the locked D2 rule flagged their stale `effort: low` pins (never-dispatched reference docs). Deleting keeps D2 universal; exempting `_shared` would contradict D2 and weaken the Q2 rule. See plan Implementation notes; recorded for review.
- `.claude/hooks/tests/contracts-verify.test.ts` (U2) — D4: `skillFile` emits `context:` defaulting to `fork` (rest-arg so explicit `undefined` omits the line; zero T30-T44 body changes); new T45 (inline + effort rejected) and T46 (inline model without effort exits 0).
- `.claude/hooks/tests/skill-effort-pins.test.ts` (U3) — D5: 4 names out of `EXPECTED_LOW`; `effort` is `string | null` with `pinField` returning null only for missing effort (model still throws); live test asserts 86 total, `{ high: 6, low: 6, medium: 66 }`, exact 8-name unpinned set.

No doc edits (D6): no agent/human doc states an effort for the 8 skills.

## Commands run with pasted results

U1 red (new verifier, frontmatter still pinned) — exit 1, 10 findings:

```text
- .claude/skills/_shared/libraries/digital-pr-angles/SKILL.md: effort pinned without context: fork
- .claude/skills/_shared/libraries/humanizer-contract/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-apply-framework-update/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-factory-update/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-project-init/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-project-status/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-schema-sync/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-select-blueprint/SKILL.md: effort pinned without context: fork
- .claude/skills/admin-select-extensions/SKILL.md: effort pinned without context: fork
- .claude/skills/dev-build-redirects/SKILL.md: effort pinned without context: fork
```

U2 fail-first (updated test file copied into scratch worktree at base): 45 pass, 2 fail — T45 base exits 0, T46 base reports `model pinned without effort` + `missing-effort`. Scratch removed. At lane HEAD: 47 pass, 0 fail.

U3 fail-first (same scratch technique): base fails `live pins match the design table` (`admin-schema-sync: effort low, expected medium`); 3 pass, 1 fail. Scratch removed. At lane HEAD: 4 pass, 0 fail.

B final verification at head `c637c9ca5`:

- `bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/skill-effort-pins.test.ts` — 51 pass, 0 fail.
- `bun run hooks:parity` — 17 pass, 0 fail. `bun run contracts:verify` — `contracts: ok` (only pre-existing `outputs_written` warnings).
- `bun run hooks:verify` — exit 0 (typecheck, selftest, parity, context-loading, mojibake, image-prop-wiring all pass).
- AC1 grep: all 8 skills print `0` for `^effort:`; nested 2 also `0`. Forked-keeps-effort loop: every `context: fork` SKILL.md still has `effort:` (exit 0).
- AC4 grep: the 4 names appear in `contracts-verify.ts` only at :260-264 (`SCRIPT_LANE_SKILLS`); oracle tables clean.
- Lane changed tests after each cherry-pick: exit 0 each time. `git diff --stat` base..head: 13 files, no `issues/` paths.

## Known limitations

- A manual `Skill` dispatch of an unpinned script-lane skill now hits the guard's `effort-pin-missing` block. Live path unaffected (script-lane never dispatches via `Skill`); guard-side handling belongs to effort-failure-heal. (Plan open limitation, unchanged.)
- `impeccable-design-contract/SKILL.md` contains an `effort:` line under a second frontmatter block the parser never reads; left untouched (parser reads the first block only, verified by the 10-finding red run).

## Unverified criteria

None. AC1-AC5 all verified above.
