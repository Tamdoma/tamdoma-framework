# Review A: body-link-host

- Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175`
- Reviewed head: `1ccedba14b1cd2d35ce9eed8b74a1f06e5711787` (2 commits over base, 7 files, +200/-9)
- Debate: `debate: no` — no positions-A/rebuttal-A artifacts expected or present.

## Verification evidence (rerun in worktree)

- `bun test ./.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts`: 2 pass 0 fail, 14 expects.
- `bun .claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`: exit 0.
- `bun run test:audit-satellite-network`: exit 0, 118 PASS 0 FAIL, including `client-link refused placement excused` and `client-link refusal wrong target still fails`.
- `bun run test:satellite-fixture-network`: exit 0 (CONTRACT_TEST, BOUNDARY_TEST, NEGATIVE_SUITE, POOLS_TEST, RENDERED_PAIRS all PASS).
- `AKROGON_BASE=dfaefb46b bun run hooks:parity`: 17 pass 0 fail. `bun run contracts:verify`: ok (pre-existing backlink warnings only). Both blocking `checks` pass.
- `bun run skills:typecheck`: exit 0. `bun run hooks:typecheck`: exit 0. `bun run skills:scan`: compliant=87 failures=0. `bun run sections:scan`: violations=0.
- `bun run lint`: exit 1 with 19 findings, all inside `.claude/hooks/infrastructure/` — zero findings in any of the 7 touched files. Report's pre-existing claim confirmed; AC4's `framework:verify` gate fails only there.

## Plan conformance

- D1/C1: `write-satellite-batch/SKILL.md` page-unit bullet gains the single-sentinel rule for `client_link.position === 'body'` and the never-hosts refusal fallback, referencing `per-site.md` step 3. No copies in `meta-batch-slot-N` (test guards it).
- D2/C3: `refusalTargets` keys on `page_slug` + `new URL(url).href`; `URL.canParse` filters unparsable refusal URLs; anchor/position/reason not in the key. Both sides land in the same normalized form (`plannedClientLink` also `new URL(...).href`).
- D3/C3: details now `{planned, present, missing, refused}`; `present` keeps its rendered-count meaning; pass iff `missing` empty. Run-13 shape becomes `planned 16, present 15, missing [], refused [saguaro-mechanical]` as designed.
- D4/C3: `existsSync` guard returns empty set; `requiredInputPaths` untouched. Present file trusted in finalize's schema-validated shape.
- D5/C2: rendered through the real `inject-context --render meta-batch-slot-1` path (renderSlot emits worker body + injected subroutines), sentinel literal built by concatenation, slot guard covers all 5 slots.
- D6/C4: `writeRefusals` writes the schema-shaped doc; four required cases exist (present-passes pre-existing, refused-and-missing passes, missing-no-refusal fails via existing one-missing, wrong-target fails with `refused: []`).
- D7/C5–C7: three doc edits are consistent with code behavior; sweep for other stale `CLIENT_LINK_PAYLOAD_MISSING`/`check-link-payload` doc claims found only the decommission abort.md, which is about deploy link restoration, unrelated.
- D8: diff touches exactly the 7 planned files; no weaver/finalize/format/live-replay changes; no env vars; no paid API.

## AREA.md

No `AREA.md` files in the diff. `.claude/skills/AREA.md` (the one area file covering the touched surface) names only existing paths; checked, all present.

## Doc pages describing changed behavior

- `write-satellite-batch/SKILL.md`: documents the sentinel rule, matches implemented intent.
- `check-link-payload.md`, `quickref.md`, audit `SKILL.md` catalog row: all updated to the refused-aware meaning; verified against `refusalTargets` semantics.

## Findings

### Nits

- N1 `batch-sentinel-instruction.test.ts` header comment says "AC2/AC3" but the tests cover AC1 (D5 lane); the audit tests cover AC2/AC3. Cosmetic mislabel only.
- N2 The new page-unit rule emits exactly one sentinel for `position === 'body'` across all modes including repair/review; on a repair unit for a page whose prior body link was already refused, it could re-add the sentinel against a recorded refusal. Refusal entries don't participate in audit unless the link is also missing, so the worst outcome is a stale refusal row, not a wrong verdict. Borderline; recorded as nit since the plan scoped the rule to "the injected subroutine's host spot" and repair conversion already governs sentinel placement there.

### Fixes

None.

## Verdict

`ready` — all acceptance criteria verified with independently run evidence; the only failing gate (`framework:verify` → `lint`) is pre-existing at base and confined to files this leaf does not touch.

## Merge evidence (slot A, phase=merge)

- Rebase target: `origin/main` at `041b07d3b196c95a95d59f6e9ab7233aed1a15d8` (renderer-release-1-0-1 merged since base `dfaefb46b`).
- Prior reviewed head: `1ccedba14b1cd2d35ce9eed8b74a1f06e5711787`; resolved head: `48b13d915`. Clean rebase, zero conflicts, no range-diff applicable.
- `AKROGON_BASE` refreshed post-rebase: `041b07d3b196c95a95d59f6e9ab7233aed1a15d8`.
- Checks on rebased head, worktree:
  - `bun run hooks:parity`: 17 pass 0 fail.
  - `bun run contracts:verify`: ok (pre-existing malformed-outputs warnings only).
  - `test` (parity + contracts): both pass above.
  - `test_changed` (AKROGON_BASE set, parity + contracts): pass.
  - `bun run hooks:selftest`: 1895 pass 0 fail, exit 0.
- No `advisory` checks configured.
