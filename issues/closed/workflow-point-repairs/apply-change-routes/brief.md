# Brief: apply-change-routes

## What
Every focused edit uses an explicit `apply-change` route:
- it already exists in dev-build-astro (`SKILL.md:291-292`)
- it is added to design-create-compositions and write-content

The mixed `targeted` bundles retire in three skills: compositions (`SKILL.md:88-90`), dev-build-astro (`:293-296`) and write-content (`:203`).

Each repair subroutine (`missing-fields`, `failing-checks`, `missing-slots`, `missing-sections`, `violations`) is reached through its own explicit route or its typed batch repair kind:
- design-compose-batch `SKILL.md:19-24`
- dev-extract-batch `:20`
- dev-assemble-batch `:27`
- write-batch `:36-37`

The parent injects full context. Every caller migrates, including `delegation.md:31,40`. The union validator is unchanged.

Outcome: a one-file composition prop edit needs only its own inputs.

This leaf produces the final route set with no `targeted` route. split-phase-gates/gate-route-binding binds its gate list to that set.

## Why
#155 side finding: the compositions `targeted` route selects both `apply-change` and `missing-slots`. The validator correctly unions their required inputs, so a one-file prop edit has to supply content, IA, design-system and spec paths it never reads. A focused edit should have its own route, and the mixed bundle that causes the excess inputs should go away.

## Done-criteria
1. A design-create-compositions `apply-change` handoff carrying only the composition dir and the change passes handoff validation and applies a one-file prop edit. The same edit through the old `targeted` route name is refused as an unknown route. The test fails first on the input set.
2. Every repair kind that `targeted` used to reach still resolves to an explicit route or a typed batch repair kind and passes handoff validation with its own inputs. A repair handoff with a required read absent is refused, naming the read.
3. No `targeted` route remains in the compositions, dev-build-astro or write-content route maps. No caller, including `delegation.md`, names it (`git grep` across `.claude/`). `bun run contracts:verify` and `bun run hooks:parity` exit 0.
4. One real design-create-compositions `apply-change` run on a fixture composition changes only the named prop in one file. It uses `launchSkillSession` with `skipPermissions: false` in the trusted consumer `.temp/proof-34b/consumer` rebuilt from the leaf commit, with the worker child on Sonnet 5.5, the launch mode proven in the 2.1.292 launcher proof (verifier-boundaries chart) (B). The report records the model, date, capture command and diff.
5. One real write-content `apply-change` run on a fixture content file, with the same launch mode, changes only the named passage and its handoff carries only the `apply-change` route's own inputs (B). The report records the model, date, capture command and diff.
6. The recordings from criteria 4 and 5 replay in the leaf's own blocking tests: each recorded handoff passes validation and each recorded diff touches only its named target (B).
