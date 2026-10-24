# Review A — core-lanes

Base `23fc28a6a`, reviewed head `98c545d54`. Verdict: **ready**.

## Diff scope

`package.json` (core +2 members, rest-b replaced, rest-c added), `verify-aliases.test.ts` (+3 planned tests), `playback-lane.test.ts` (lane list derived from core). Matches plan.md D1–D9 exactly; no out-of-scope edits.

## Evidence

- Independent recomputation: rest-b(20) + rest-c(24) union = base rest-b minus meta, 44 members, zero duplicates, zero extras; core 10 → 12 members (exactly rest-c + meta).
- `check verify-aliases: 0` — `implementation/check-verify-aliases-1792424558132-1914253.log` (20 pass).
- `check playback-lane: 0` — `implementation/check-playback-lane-1792424557988-1914255.log`; deliberate-break red recorded in plan.md.
- `check promotion-map: 0`, `check merge-wiring: 0`, `check root-state-guard: 0` — logs under `implementation/`.
- `check verify-after: 0` — `implementation/check-verify-after-1792424873222-1915485.log`: `verify-stage framework:verify:core wall_time=222.3s exit_code=0` vs base 417.8s at `23fc28a` (capture-share merge log). −47%, criterion 4 met; per-member times recorded in report.md.
- `akrogon verify`: `verify leaf 98c545d54…: green` — `check-cheap-1792424914873-2542650.log`.
- `Test-Change:` trailers present on `7dc26f5b0` for both changed old test files.
- Doc surfaces: no `*.md` names lane membership; `AREA.md` references `framework:verify:core` only — no documented behavior changed.

## Notes (not findings)

- Meta ran 160s → 215s and rest-a 206s → 222s under wider parallelism: load contention, exit 0, no verdict change — consistent with the design's no-ceiling decision.
- Plan deviation: `test:cf-pages-deploy` briefly in both lanes, caught before commit; final rest-b ~116s vs rest-c ~129s predicted, both far under rest-a — criterion 2's balance requirement met.

## Findings

None.
