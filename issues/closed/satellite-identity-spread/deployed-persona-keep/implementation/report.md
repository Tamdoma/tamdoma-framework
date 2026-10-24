# Implementation report: deployed-persona-keep

Serial-solo run (single-unit wave). Base `6e35a47d87923b895ca84898d4b6f997bd4bab1c` → head `667b457d05a1ee355b8b6ea2561e56491259b1de`.

## Commits

- `10afa4bd3` test: five red criterion cases in `network-plan.test.ts` (T1–T5), rebased from `a17de7cbd` onto base `6e35a47d8` unchanged.
- `667b457d0` fix: kept-site persona staging in `network-plan.ts` + `SKILL.md` doc line.

## Changed files

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — D2(i) pre-scan after the handed-off loop (update-mode affected site with `currentSnapshot` covering `01-persona/persona.json`): `loadPersona` on the snapshot copy (`ArtifactLoadStop` rethrown named with the site), `business_name_override` divergence → `PLAN_KEPT_OVERRIDE_MISMATCH`, recorded `identity_id` → `reservedIdentityIds`. D3 in-loop kept branch: recorded doc + snapshot paths staged (log falls back to the live path when uncovered), no `generatePersona`, recorded-vs-preview cell → `PLAN_DRAW_MISMATCH`; `identityBlacklist` push guarded by pool membership so a pre-pool recorded id stays reserved without tripping `invalid_identity_blacklist`. `updateRun` hoisted to the pre-scan.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one sentence documenting the keep rule and the two new halts.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — planned tests only (planning commit; no test edits during implement).

## Refresh

- `git fetch origin` + `git rebase origin/main`: prior base `6e35a47d8`, new base `6e35a47d8` (already current); test commit rewritten `a17de7cbd` → `10afa4bd3`, no conflicts.

## Proofs

All wall times seconds (bun test runs ~0.3–11.5s each; verify ~2 min for the cheap stage).

| Criterion | Command | Ran on | Result |
|---|---|---|---|
| C1 | `akrogon run-check --name 'deployed-persona-keep-tests' -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t 'deployed snapshot keeps\|recorded cell disagrees\|never draws the kept\|business_name_override differs\|recorded persona does not parse\|trailing 1.1.0 peer'` | working tree = head content | 6/6 pass — `check deployed-persona-keep-tests: 0 implementation/check-deployed-persona-keep-tests-1792584896958-3652953.log` |
| C2 | same run (T2) | same | pass |
| C3 | same run (`trailing 1.1.0 peer` existing test) | same | pass |
| C4 | same run (T3, predicted-pick stamp) | same | pass — site-1 drew a non-kept id |
| C5a/C5b | same run (T4, T5) | same | pass |
| regression | `akrogon run-check --name 'deployed-persona-keep-file' -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | working tree = head content | 43/43 pass — `check deployed-persona-keep-file: 0 implementation/check-deployed-persona-keep-file-1792584911902-3661024.log` |
| all criteria on head | `akrogon verify` | committed head `667b457d0` | green — `verify leaf 667b457d05a1ee355b8b6ea2561e56491259b1de: green`; `verify cheap: 0 implementation/check-cheap-1792584952459-3685405.log` (runs `test:satellite-network-plan` incl. T1–T5 on a fresh checkout) |

Red-on-base evidence is recorded in `plan.md` (all five cases `PLAN_DRIFT`-class failures before the fix).

## Known limitations

- Criterion 5a is unreachable through an operator config edit: any `business_name_override` change reseeds every `siteSeed`, and the redraw dies on sitemap/pool drift before the persona guard. The guard covers a recorded name diverging from an unchanged configured override (edited snapshot/artifact) — recorded in plan.md D6 for review.
- A kept `identity_id` absent from the current pool stays reserved but is not pushed into `identity_blacklist` (non-pool ids halt `invalid_identity_blacklist`); it can be pushed for a later peer draw only if the pool regains it. A site whose snapshot predates the whole `01-persona` file draws fresh — covered by D1.
- `merge_checks` not run (reserved for merge per protocol).
