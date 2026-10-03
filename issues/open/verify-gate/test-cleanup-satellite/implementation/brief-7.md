# Brief 7 — U7: package.json wiring for kept verdicts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u7`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree first. You own `package.json` for this leaf; no other unit touches it.

## 1. Goal

Wire every `keep` verdict that has no runnable script (plan D5, D6) so criterion 1 holds: every area script this group owns exits 0 when run alone. The verdict fragments at `<leaf>/implementation/verdicts-u1.md` … `verdicts-u6.md` are the authoritative list — read them all.

## 2. Acceptance criteria

1. New scripts (names from the fragments):
   - `test:satellite-network`: `bun test ./.claude/workspaces/seo/satellite-network/test/` (dir sweep covers the 11 unwired `.test.ts` + the 3 wired ledger files + `run-fixture-network.test.ts`; the per-file ledger scripts stay as-is)
   - `test:satellite-network-plan`: `bun test ./.claude/skills/arch-plan-satellite-network/test/`
   - `test:satellite-anatomy`: `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/`
   - `test:provider-discovery`: `bun test ./.claude/skills/arch-discover-providers/test/`
   - `test:entity-identity`: `bun test ./.claude/skills/arch-define-entity/test/` (dir sweep, not solo files — editorial-identity-e2e is order-sensitive)
   - `test:satellite-content`: `bun test ./.claude/skills/write-satellite-content/test/`
   - `test:drip-cadence`: `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`
   - `test:network-link-plan`: `bun .claude/skills/write-network-link-plan/test/fixture.ts`
2. Extended commands:
   - `test:audit-satellite-network`: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts && bun test ./.claude/skills/test-audit-satellite-network/test/`
   - `test:satellite-network-decommission`: `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts && bun test ./.claude/skills/admin-satellite-network-decommission/test/`
3. `framework:verify:core` chain: append the new steps in the existing satellite cluster (after `test:satellite-shutdown-proof`, before nothing else needed — keep alphabetical-ish grouping with the current satellite block): `test:satellite-network && bun run test:satellite-network-plan && bun run test:satellite-anatomy && bun run test:provider-discovery && bun run test:entity-identity && bun run test:satellite-content && bun run test:drip-cadence && bun run test:network-link-plan && bun run test:satellite-network-decommission`.
4. Each new/changed script exits 0 when run alone (the anatomy suite contains a ~4 min e2e — time it).
5. `bun test` invocations keep the `./` path prefix (lesson 2026-09-13: bare paths are name filters that run zero tests green).
6. `write-network-link-plan/test/live.ts` gets no wiring (operator-run). No other `package.json` edits (no dedup, no reordering of unrelated scripts).

## 3. Read-first

- `package.json` scripts block (the satellite cluster: `test:satellite-*` entries + the `framework:verify:core` line)
- All six fragments: `<leaf>/implementation/verdicts-u1.md` through `verdicts-u6.md` — cross-check your script list covers every `keep` row naming a script
- akrogon `skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Scope (owns): `package.json` only.

Interface: `framework:verify:core` is one `&&`-joined `bun run <name>` chain inside `framework:verify`'s root-state guard; new segments follow the existing `&& bun run <name>` form.

## 5. Do-not, reasons and exceptions

- Do not remove or reorder existing scripts or chain segments — sibling cleanup leaves own other segments; only append this group's.
- Do not wire `write-network-link-plan/test/live.ts` (Chrome + WebSearch quota, operator-run), `test:audit-satellite-network:integration` (real Lighthouse, manual), or the Playwright `test:e2e:*` specs.
- Do not add a `verify:fast`/area alias — `verify-aliases` leaf owns composition.
- Conflicts: return a mismatch with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read all six fragments; build the definitive script table; check each name against the list above.
2. Add scripts near the existing `test:satellite-*` block; extend the two commands; extend the `framework:verify:core` chain.
3. `bun install` already done → run each new/extended script solo, paste exit codes (record times).
4. Sanity-check the full chain text: `node -e "console.log(require('./package.json').scripts['framework:verify:core'])"` shows all new segments once each.
5. Fill report lines; commit `package.json` alone.

Size: 1 file; under ~25 turns (test run time dominates).

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All new/extended scripts exit 0 solo; chain updated once per step; commit `package.json`; return commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
