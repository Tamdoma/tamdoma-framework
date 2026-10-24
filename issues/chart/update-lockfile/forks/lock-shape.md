# Lock shape: how the updater guarantees a consistent bun.lock

## Question

Q1. How does `admin-factory-update` guarantee that the `bun.lock` it writes is the one `bun install --lockfile-only` would produce for the merged `package.json`?

### Carries

- Intake: Tamdoma/tamdoma-framework#316, consumer CI step `bun install --lockfile-only` then `git diff --exit-code -- bun.lock`, bun 1.4.2.
- Live surface: `.claude/skills/admin-factory-update/scripts/root-files.ts` functions `planLock`, `depFieldsOf`, `planPackage`, `buildStagedLock`; `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` lock-rebuilt staging step; `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts`.

## Findings

Full notes: [map-A](../slots/map-A.md), [map-B](../slots/map-B.md), [map-C](../slots/map-C.md), [merged](../slots/map-merged.md), rebuttals [B](../slots/map-rebuttal-B.md), [C](../slots/map-rebuttal-C.md).

- Root cause (A,B,C): `planLock` picks `lock-kept` or `lock-incoming` by comparing only the four dependency maps. `trustedDependencies` (merged as a name list since 5fa2589fe, inside release 02d7fcb8) and `peerDependenciesMeta` (C) reach `bun.lock` but not the comparison. Tier better-than-training, inspected code 2026-10-21. B reproduced both traps through the real updater on scratch Git consumers with the local worker registry: stale release lock on `lock-kept`, consumer trust union on `lock-incoming`; both exit 0 on frozen and fail the CI diff.
- Frozen is not proof (A,B,C): `bun install --lockfile-only --frozen-lockfile` exits 0 on `trustedDependencies` drift; plain `--lockfile-only` rewrites it. bun 1.4.3, 2026-10-21.
- Offline (A, 2026-10-21): framework `package.json` plus `bun.lock` with the trust block removed, registry at a dead port, empty `BUN_INSTALL_CACHE_DIR`: `bun install --lockfile-only --ignore-scripts` exits 0 and restores the block with no fetch. One configuration only (B R1). C D3: with a complete seed and only non-lock changes bun reports no changes and writes nothing, dead registry or not.
- Version skew (A, 2026-10-21): bun 1.4.2 leaves both the framework lock and a 1.4.3-rebuilt lock byte-identical.
- B R2: "always" needs an explicit boundary: `--check` preview and the same-release no-op exit stay ahead of generation.
- C D1: seed choice still uses the dependency comparison, so the claim is narrower: CI consistency no longer depends on a field list, pin provenance still does (unchanged from today).
- C D2: registry settings outside committed config leak into any save; split into [registry-env](registry-env.md).
- Proofs (external operation `bun install --lockfile-only --ignore-scripts`, and `bun install --lockfile-only --frozen-lockfile --ignore-scripts` as `buildStagedLock` runs them):
  - P1, A, 2026-10-21, bun 1.4.3, identity: operator's local user on this host, no credential used. Command: in a scratch copy of framework `package.json` plus `bun.lock` with the `trustedDependencies` block removed, `bun install --lockfile-only --ignore-scripts`. Result: exit 0, 732 packages, no fetch, output byte-identical to the repo `bun.lock`. Cleanup: scratch dir removed, checked. Limits: one manifest; public registry reads only.
  - P2, A, 2026-10-21, bun 1.4.3. Same command with registry at dead port `http://127.0.0.1:9/` and an empty `BUN_INSTALL_CACHE_DIR`. Result: exit 0, trust block restored, no fetch; tarball URLs changed only because the probe changed the registry. Cleanup: removed. Limits: complete seed lock only (B R1).
  - P3, A, 2026-10-21, bun 1.4.2 from a scratch project (`bun add bun@1.4.2 --trust`). `bun install --lockfile-only` on the 1.4.3 framework lock and on a 1.4.3-rebuilt lock: both byte-identical. Cleanup: scratch project removed. Limits: this lock only.
  - P4, B, 2026-10-21, bun 1.4.3, real updater (`runRunnerWithGenesis`) on scratch Git consumers with the local worker registry: both staged runs and the consumer CI oracle executed; stale-release and consumer-union traps reproduced, script-only control clean. Cleanup: scratch dirs deleted. Limits: local registry packages only.

## Taken

A's pick under autopilot, 2026-10-21: O1, always finish the lock with the staged bun run.

- Every update that proceeds past `--check` preview and the same-release no-op exit and plans a lock result runs `buildStagedLock` over the merged `package.json` and the seed today's rules select (HEAD lock on the keep rule, incoming lock on the incoming and rebuild rules). The result is `unchanged` when its bytes equal HEAD's lock. The lock is never chosen without bun.
- Reason: consistency with the merged manifest no longer depends on a hand list of lock fields, so `trustedDependencies`, `peerDependenciesMeta` and any field bun records later are covered. It reuses the existing staging builder, generation before checkout, consumer `.npmrc`/`bunfig.toml` and `--ignore-scripts`. Cost: one staged bun pair per update that plans a lock.
- Binding points: frozen success is never the proof. The proof is the consumer CI oracle after the updater's commit (`bun install --lockfile-only` then `git diff --exit-code -- bun.lock`) on a stale release lock (keep rule), a consumer trust union (incoming rule), and a script-only control run with an empty cache and the fixture registry stopped (not re-pointed), whose lock stays byte-identical. Fixtures use the existing worker-thread registry.
- Rejected: O2 one projection of dependency maps plus trust names (B) and O3 adding set-compared `trustedDependencies` and `peerDependenciesMeta` to `depFieldsOf` (C), both keep a hand list that C's own `peerDependenciesMeta` finding shows already incomplete; editing lock text directly (B), because bun owns the format; detect-and-refuse after the fact, because it turns the bug into an operator stop with the same manual fix; regenerating after checkout (B), because a failure leaves a partial update.
- Standing dissent: none on the pick. B's R1 and C's D1/D3 narrowed the claims and are folded in above.
