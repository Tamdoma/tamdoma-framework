# Implementation report: satellite-upgrade-recovery

Serial-solo run (plan D7: every wave holds one unit). No workers, no sub-briefs.

## Base and head

- Base (`AKROGON_BASE`): `bce7309df1aff2ff5d0820e3bb148f1d16939a59`
- Head: `361100c5ccaa550e469ca065c44f92a7557edd89`
- Refreshes: one at pass start (`origin/main` already at base, no-op); one after commits (no-op).

## Changed files

| Commit | Path | Reason |
|---|---|---|
| `b093a1cfc` | `test/variant-assignment.test.ts` | Planned tests: per-source migration+rerun, target-table drop, unlisted guard |
| `b093a1cfc` | `test/render-fixture-run.ts` | Planned lanes `--upgrade-recovery`, `--upgrade-recovery-halts` |
| `b093a1cfc` | `test/run-render-sites.test.ts` | Planned tests driving the two lanes |
| `b093a1cfc` | `test/favicon-e2e.test.ts` | Plan D6: four plan-halt tests compare trees minus ledger |
| `089592b52` | `test/render-fixture-run.ts` | Corrected wrong fixture input: site-3 shared `hero-lede\|single` with site-1 on MID — two protected holders fired the duplicate-pair halt before site-4's RVU leg (`Test-Change:` trailer cites the real halt) |
| `361100c5c` | `scripts/variant-assignment.ts` | D1: step-1 upgrade-listed built target plans `to_version` unconditionally; matches-neither halt deleted; doc comment updated |
| `361100c5c` | `scripts/render-sites.ts` | D2–D4: `recordPrepassFailure` helper; `planFavicons` wrapped; prepass catch appends + rethrows on non-deferred halts |

## Criterion proofs

| Criterion | Command (run on head) | Result | Log |
|---|---|---|---|
| 1, 2, 3 (unit legs) | `akrogon run-check --name va-unit-recovery -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "migrates to the target version\|upgrade target table\|outside the upgrade list"` | 3 pass / 0 fail on `361100c5c` (red on base: `check va-unit-recovery: 1` `...-1792741535300-1795304.log`) | `check va-unit-recovery: 0 .../check-va-unit-recovery-1792741854772-2060141.log` |
| 1, 2, 3 (e2e) | `akrogon run-check --name e2e-upgrade-recovery -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "upgrade recovery\|prepass and planFavicons"` | 2 pass / 0 fail on `361100c5c` (red on base: `check e2e-upgrade-recovery: 1` `...-1792741542863-1804804.log`) | `check e2e-upgrade-recovery: 0 .../check-e2e-upgrade-recovery-1792741863103-2065448.log` |

Halts-lane leg outcomes on head (from the child result): `planFavicons` → `FAVICON_REASSIGN_NOT_TARGET`, 1 entry, `site_id: "site-4"`; `moduleDrop` → `VARIANT_ASSIGNMENT_INVALID` naming `hero-lede`, 1 entry, `site_id: null`; `profileUnknown` → `VARIANT_PROFILE_UNKNOWN` naming `prof-ghost`, 1 entry, `site_id: null`; `unlisted` → `VARIANT_ASSIGNMENT_INVALID`, 1 entry; `devSource` → `VARIANT_ASSIGNMENT_INVALID`, 0 entries; `deferredRvu` → `RENDERER_VERSION_UNAVAILABLE`, 0 entries. Every failed entry's `error` field carries `<code>: <message>`.

## Supporting checks

| Command | Result | Log |
|---|---|---|
| `bun run hooks:typecheck` | 0 | (no output; not kept — printed check, exempt) |
| `akrogon run-check --name va-full -- bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` | 36 pass / 0 fail | `check va-full: 0 .../check-va-full-1792741698718-1978201.log` |
| `akrogon run-check --name profile-assignment -- bun test ./.claude/skills/dev-render-satellite/test/profile-assignment.test.ts` | 10 pass / 0 fail | `check profile-assignment: 0 .../check-profile-assignment-1792741698747-1978203.log` |
| `akrogon run-check --name run-render-sites-full -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` | 18 pass / 0 fail | `check run-render-sites-full: 0 .../check-run-render-sites-full-1792741784576-2001292.log` |
| `akrogon run-check --name favicon-e2e-full -- bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` | 14 pass / 0 fail | `check favicon-e2e-full: 0 .../check-favicon-e2e-full-1792741799442-2010728.log` |
| `akrogon run-check --name photo-gate -- bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts` | 17 pass / 0 fail | `check photo-gate: 0 .../check-photo-gate-1792741810188-2016627.log` |
| `akrogon verify` on `361100c5c` | green (`verify cheap: 0 .../check-cheap-1792741905554-2076869.log`) | — |

## Wall time (minute-sized commands)

- `run-render-sites-full`: ~17 s test time, ~2.5 min wall (includes child runs against cached seed)
- `favicon-e2e-full`: ~12.5 s test time, ~2 min wall
- `photo-gate`: ~5 s test time, ~1 min wall
- `e2e-upgrade-recovery` reruns: ~4 s test time, ~1 min wall
- `akrogon verify` (cheap stages): ~4 min wall

## Known limitations

- `site_id` on prepass `VariantAssignmentHalt` entries is `null`: the halt carries no site field; only `RenderNetworkHalt` halts (planFavicons) name a site. Per locked design ("the halt's site when it carries one, else null").
- `contact-page-e2e.test.ts` uses the runner but exercises no changed path; not rerun individually — `akrogon verify` covered typecheck/contract checks and `test:render-satellite` ran in the core stage.
- Unverified: none. All three done-criteria green on head.

## Docs

No agent or human doc affected (plan): `dev-render-satellite/SKILL.md` already states failures write failed ledger entries.
