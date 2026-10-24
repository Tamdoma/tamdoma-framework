# Design: lock-staged-always

## Binding decisions, verbatim

### Lock shape (`issues/chart/update-lockfile/forks/lock-shape.md`)

A's pick under autopilot, 2026-10-21: O1, always finish the lock with the staged bun run.

- Every update that proceeds past `--check` preview and the same-release no-op exit and plans a lock result runs `buildStagedLock` over the merged `package.json` and the seed today's rules select (HEAD lock on the keep rule, incoming lock on the incoming and rebuild rules). The result is `unchanged` when its bytes equal HEAD's lock. The lock is never chosen without bun.
- Reason: consistency with the merged manifest no longer depends on a hand list of lock fields, so `trustedDependencies`, `peerDependenciesMeta` and any field bun records later are covered. It reuses the existing staging builder, generation before checkout, consumer `.npmrc`/`bunfig.toml` and `--ignore-scripts`. Cost: one staged bun pair per update that plans a lock.
- Binding points: frozen success is never the proof. The proof is the consumer CI oracle after the updater's commit (`bun install --lockfile-only` then `git diff --exit-code -- bun.lock`) on a stale release lock (keep rule), a consumer trust union (incoming rule), and a script-only control run with an empty cache and the fixture registry stopped (not re-pointed), whose lock stays byte-identical. Fixtures use the existing worker-thread registry.
- Rejected: O2 one projection of dependency maps plus trust names and O3 adding set-compared `trustedDependencies` and `peerDependenciesMeta` to `depFieldsOf`, both keep a hand list already shown incomplete; editing lock text directly, because bun owns the format; detect-and-refuse after the fact, because it turns the bug into an operator stop with the same manual fix; regenerating after checkout, because a failure leaves a partial update.
- Narrowed claims folded in: seed choice still uses the dependency comparison, so pin provenance is unchanged from today and only CI consistency stops depending on a field list. Offline behavior is proven for a complete seed lock only.

### Registry settings (`issues/chart/update-lockfile/forks/registry-env.md`)

A's pick under autopilot, 2026-10-21: O1, keep inheriting the updater's environment and on-disk project config in `buildStagedLock`, as today.

- Reason: the destination holds either way; the new saves happen only on updates that today ship a lock CI rejects; a shield would be a hand denylist, would drop `~/.npmrc` auth under a temp `HOME`, and adds a new configuration policy outside the reported failure.
- Rejected: a targeted shield (strip registry variables, temp `HOME`/`XDG_CONFIG_HOME`, HEAD-sourced project config), full isolation, a `--registry` flag, env-only or HOME-only stripping, inferring CI config.
- For this leaf: change nothing in how `buildStagedLock` or `runInstall` receive environment or config.

### Off route for this leaf

- Repairing a consumer whose lock is already stale on a same-release rerun: the no-op exit stays ahead of lock work.
- Pinning or installing a bun version in the updater: bun 1.4.2 accepted 1.4.3-built locks unchanged (chart proof P3).

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf:

- Each done-criterion is a bug fix or behavior proof at the real boundary: the real updater against temporary Git consumers through the existing fixture harness, judged by the consumer CI oracle. Criteria 1 and 2 show red before the change and green after; criteria 3 to 6 guard existing behavior the change could break and get one deliberate break each.
- No public registry in tests: the existing worker-thread registry (`test/root-registry.ts`) serves packages. No new machinery: the fixture harness, registry helper and `runRunnerWithGenesis` already exist.
- A test never hand-copies the expected lock; it runs `bun install --lockfile-only` on the committed result and compares bytes.
- No live run, no model call, no secrets.

## Leaf architecture

Owned surfaces:

- `.claude/skills/admin-factory-update/scripts/root-files.ts`: `planLock` and its result notes, so the keep and incoming rules mark the lock for staged finishing with their seed instead of emitting final bytes. The rebuild rule keeps its incoming seed.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: the staging lock build step after the no-op exit, which today runs `buildStagedLock` only for `lock-rebuilt` with the incoming lock as seed; it runs for every planned lock result with that result's seed, maps equal-to-HEAD bytes to `unchanged`, and keeps the commit-body line it writes for rebuilt locks accurate for the new cases.
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` and, when a trust fixture belongs beside the package-field cases, `.claude/skills/admin-factory-update/test/root-package-fields.fixtures.ts`.
- `.claude/skills/admin-factory-update/test/root-check.fixtures.ts`: the `--check` preview assertions for the `bun.lock` shared note, which the first Open below decides. (A,C)

Literal interfaces kept: `buildStagedLock` stays the only bun lock writer with its two runs (`--lockfile-only --ignore-scripts`, then `--lockfile-only --frozen-lockfile --ignore-scripts`); its lock parameter becomes the seed lock text the rule selected, HEAD's on the keep rule and the incoming lock otherwise. (A,C) `planSharedRoot` stays pure (no bun spawn). Bun spawns stay after the `--check` exit and the same-release no-op exit.

State the change alters and its consumers:

- The `--check` preview prints `shared: bun.lock <note>` from planner notes. Open for the plan: the preview note for a lock that will be finished by bun, so the preview stays honest without running bun.
- The no-op check (`sharedIdle`) requires every shared result `unchanged`. A keep-rule lock must stay `unchanged` at planning time when HEAD's lock already matches, or every same-release rerun stops being a no-op. Open for the plan: how the keep-rule result stays `unchanged` for the no-op check while still being finished by bun on updates that proceed.
- The engines.bun check in `planLock` runs before any lock result; unchanged.
- Existing fixture Case A in `root-lock.fixtures.ts` must use the taken offline setup: install the consumer dependencies while the fixture registry is available, retain the complete consistent HEAD lock and unchanged registry configuration, then stop that registry and run the update with an empty cache. Do not retain the dead-port `.npmrc` rewrite. The existing `needsInstall` behavior remains unchanged. (A,B)
- `sharedOps` in `runUpdateWithGenesis` is built from shared results whose kind is not `unchanged` and feeds `refuseWorktreeClashes`. Open for the plan: whether a lock result marked for staged finishing counts as a write for the dirty-worktree refusal before its final bytes are known, given that today a keep-rule lock never refuses on a dirty `bun.lock`. (A,C)
- The commit body line `Built bun.lock with bun <version>` is written today only for the rebuild rule. Open for the plan: whether the line follows the staged run happening or the staged bytes differing from HEAD's lock, so a script-only update whose lock stays byte-identical does not claim a rebuild. (A,C)

Exclusions: registry environment handling (registry-env fork), `runInstall` and `needsInstall` behavior, pin-provenance rules for seed choice (a rebuild seeded from the incoming lock may re-resolve a consumer-only dependency, as today), the release runner takeover, consumer repositories.
