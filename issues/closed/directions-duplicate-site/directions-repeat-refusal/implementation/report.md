# Implementation report: directions-repeat-refusal

Serial-solo run (plan: one unit per wave). No workers, no sub-briefs, no grants, no count lines — the leaf launches no paid or live operation.

## Base and head

- Base (AKROGON_BASE, after refresh — `origin/main` unchanged): `7f6b9be9a44e5cb0757e94de0d4749c81520c86e`
- Committed head: `cafcde718c` (`fix(directions): refuse a repeated site row in the coverage block`), on test commit `c2a4ea00b3`

## Changed files and reasons

- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — coverage block of `validateHomepageDirections` (D1–D3): `directionIds` is filled by walking `entries`; a `site_id` already seen pushes `site <id> is listed more than once; delete the extra row so one complete row remains`, once per extra row, only when `configIds.has(entry.site_id)`. Collected with the other violations, no early return.
- `.claude/skills/design-satellite-homepage/verification-gates.json` — `homepage-directions-valid.description` (D4): existing clauses kept; adds the repeat clause with the prevented outcomes (row order picking a site's plan, two rows mixed into one returned entry, an unused row bending the spread counts) and the accepted variation (any row order with one complete row per site).
- `.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts`, `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` — committed at plan.synthesis (`c2a4ea00b3`), unchanged this pass.

Unchanged by design: `design-prep.ts` (consumers reused as is), `network-plan.md` (rule 1 and Repair mode already cover the repair), array shape, CLI, gate wiring.

## Dispatch inputs after the change (L6)

- The gate CLI refuses a stored file listing a configured site twice, exit 1, printing `<directions path>: site <id> is listed more than once; delete the extra row so one complete row remains` once per extra row.
- `design-prep` routes the same violation through the existing plan-only handoff: `inputs.directions_violations` and the plan spec's `violations` carry the identical bare line. The network-plan worker in Repair mode cuts the named site's rows to one by judgment.
- This report states what dispatch and prep now receive. It does not claim a model repairs a repeat in one attempt, and it does not claim no client run was ever affected.

## Proofs (all run on `cafcde718c`, each through `akrogon run-check`; logs in `implementation/`)

| Criterion | Command | Result |
|---|---|---|
| C1 | `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "refuses two otherwise valid rows"` | `check c1-repeat-cli: 0 check-c1-repeat-cli-1794585550659-2384316.log` — pass |
| C2 | `bun test --isolate ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts -t "a stored file listing a site twice"` | `check c2-repeat-prep: 0 check-c2-repeat-prep-1794585551235-2384318.log` — pass |
| C3 | `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "passes in any row order"` | `check c3-row-order: 0 check-c3-row-order-1794585550959-2384550.log` — pass |
| C3 chain clause | `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` | `check chain-spine: 0 check-chain-spine-1794585555333-2384875.log` — 9 pass |
| C4 | `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "lists a repeat and a missing site"` | `check c4-repeat-missing: 0 check-c4-repeat-missing-1794585550805-2384461.log` — pass |
| CC1 scope guard | `bun test ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts -t "keeps only its unknown-site line"` | `check scope-unconfigured: 0 check-scope-unconfigured-1794585551106-2384639.log` — pass |
| Skill sweep | `bun test --isolate ./.claude/skills/design-satellite-homepage/test/` | `check sweep-skill-tests: 0 check-sweep-skill-tests-1794585578767-2384873.log` — 133 pass, 0 fail |
| Configured checks | `akrogon verify` (fresh checkout, runs `cheap`) | `verify leaf cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7: green` |

Every proof runs in seconds; no command is sized minutes, hours or unknown, so no wall-time record is required. Red-first evidence and the three discarded demonstration edits (adjacency, order, early return, scope) are recorded in `plan.md` under Red evidence with their run-check logs.

## Refreshes

- Implement open: `git fetch origin` — `origin/main` unchanged at `7f6b9be9a4`; branch already on it, no rebase needed. No refresh moved the branch.

## Known limitations / unverified criteria

- Per `plan.md` open limitation: three-or-more-rows line count is unfixed by any test (one line per extra row is the mechanism, not pinned).
- The repeated row must itself be complete to produce a clean single violation in C1's fixture; an incomplete repeat produces the repeat line plus the incomplete row's own violations — intentional, since the fixer still sees every problem in one refusal.
- No doc changes: no agent doc or human doc names the violation list (plan checklist).
- No `merge_checks` added; merge turn runs them under `akrogon verify --attempt`.
