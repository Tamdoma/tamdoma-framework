# Map C: update-lockfile

## Root cause

The updater already has a 3-rule lock policy (keep HEAD lock / take incoming lock / staging rebuild). Both no-staging rules compare only the 4 dependency groups via `depFieldsOf` (`root-files.ts:567`, used at `:612-622`). The approved design lists 5 fields including `trustedDependencies` (`issues/closed/update-ownership/root-files/plan.md:25`, `design.md:113`). The code dropped it. So a trusted-only merged `package.json` change reads as "deps unchanged": rule 1 keeps the consumer's stale lock when the framework lock did not change between releases, and rule 2 takes incoming lock bytes when the merged trusted list is a union the incoming lock lacks. That is #316 exactly (operator tier: `INTAKE.md:41-59`, read 2026-10-21).

## Forks

### F1: What counts as lock-affecting in the rule 1/2 comparison

- O1: Restore the design list. Add `trustedDependencies` to the comparison in `depFieldsOf`, compared as a set (sorted or deduped), not array order. Pick: this one. Smallest change, one function, `--check` preview fixed for free because the same planner drives it. Cost: the field list stays hand-maintained, so the next lock-mirrored field repeats this bug (see F2).
- O2: Compare the whole merged `package.json` against HEAD and incoming. Removes the list, but script-only releases then always staging-build, which needs a reachable registry and breaks the dead-registry lock-kept case encoded in `root-lock.fixtures.ts` Case A. Scripts change most releases, so most updates would gain a network dependency and re-resolution risk. Reject.
- O3: Keep the rules, add a final staging verification (run `bun install --lockfile-only` on merged pkg + chosen lock, compare bytes). Removes the whole missed-field class, but adds a bun run to the currently network-free lock-kept path and may break offline updates (unproven whether it stays offline with a complete lock and cold cache, Q3). Reject for this leaf, revisit only if F2 grows.

Set comparison is not optional inside O1: bun ignores trusted order and writes its own lock order (probe P3 below). Order-sensitive deepEqual would make framework's own manifest (`package.json` bun,ffmpeg,ffprobe vs `bun.lock:42` ffmpeg,ffprobe,bun) and the union merge at `root-files.ts:462` trigger spurious rebuilds, losing the offline lock-kept path.

### F2: Other lock-mirrored fields beyond the design list

- `peerDependenciesMeta` (optional peers) writes `optionalPeers` into the lock workspace section (probe P4). It is in neither the design list nor any merge logic (`planPackage` only copies it when incoming-only). Options: include it in the comparison now (cheap, same function), or leave it as a known gap. Pick: include it. Same bug shape, one more key, no new mechanism. Break risk: a consumer-only `peerDependenciesMeta` change between releases could newly force rebuild, which is correct behavior.
- Refused fields need nothing: merged manifests with `workspaces`, `patchedDependencies`, `overrides`, `resolutions` already exit 1 (`root-files.ts:29` REFUSED_PKG_FIELDS), so their lock effects cannot reach planLock.
- Proven non-factors (probe P2, P4): `scripts`, `name`, `engines`, `packageManager`, `dependenciesMeta` produced no lock diff under bun 1.4.3. Do not add them.

### F3: Self-heal for already-broken consumers

A consumer already in the #316 state (HEAD lock stale vs HEAD pkg) whose next release changes no lock field still hits rule 1 and keeps the stale lock. Options: fix forward only (next lock-field change or the manual workaround in `INTAKE.md:59` heals it), or detect HEAD pkg/lock inconsistency and rebuild (needs parsing the JSONC lock or a staging run on the keep path, F1-O3 cost). Pick: fix forward only. The destination covers updates that change `package.json`, and the one known consumer already applied the workaround. Flag to operator as the one scope question worth a conscious no.

### F4: Bun version that rebuilds vs bun version that judges

Staging rebuilds run the consumer's local bun (only `engines.bun` range-checked, `root-files.ts:592-597`). Consumer CI judges with bun 1.4.2 (`.github/workflows/release-branch.yml:22-28`, same step framework ships). A lock built by a different bun could still diff in CI. Options: accept the skew (commit body already records the building version, `run-factory-update.ts` lockRebuilt body), or refuse rebuilds unless bun matches a pin (blocks updates, new policy). Pick: accept. Probe P1: bun 1.4.3 regen of today's framework lock is byte-identical, so the skew is not biting now. Cost: residual risk returns whenever bun changes lock format.

### F5: Where the regression proof lives

- O1: New cases in `root-lock.fixtures.ts` using the existing local registry harness. Pick: this. Cases needed: (a) trusted-only incoming change with framework lock unchanged across releases and a consumer extra dep (the rule 1 trap), (b) consumer extra trusted name with deps equal to incoming (the rule 2 trap), (c) trusted order-only difference stays lock-kept with a dead registry (locks in set semantics, mirrors Case A).
- O2: Unit-test `planSharedRoot` only. Cheaper but never proves bun writes what the plan assumes. Reject as the sole proof.

## Questions

- Q1: Does `genRegistryManifest` in `root-registry.ts` produce locks differing only in the trusted block for a trusted-only manifest pair? The F5 fixtures depend on it. Leaf must run it before writing assertions.
- Q2: Which rule actually fired in #316's consumer commit? Rule 1 is inferred (framework lock unchanged between those two releases). Not directly verifiable from this repo. The fix covers both rules, so this does not block, but the fixture should encode rule 1 as primary.
- Q3: Does `bun install --lockfile-only` with a complete lock and cold cache ever hit the network? Only matters if F1-O3 is ever revived.
- Q4: Are there consumers whose root `package.json` has no lock at all plus a trusted list? planLock returns no lock result when both locks are absent (`root-files.ts:600-610`), which stays correct.

## Pitfalls

- R1: Fixture asserts `--frozen-lockfile` passes and calls it proof. Frozen does not catch a missing trusted block (probe P5). Remover: done-criterion in every new case is the consumer CI oracle itself, `bun install --lockfile-only` then byte-compare/`git diff --exit-code -- bun.lock`, in addition to any frozen check. This also applies to `buildStagedLock`'s second frozen run (`root-files.ts:735`) and `runInstall` (`run-factory-update.ts:652`), neither of which can catch this class today.
- R2: Spurious rebuilds from trusted order (see F1). Remover: set-normalize in the comparison plus F5 case (c).
- R3: Fix lands but the old installed updater runs it. Already removed by existing design: the release runner re-executes from the incoming tree when its scripts differ (`runReleaseRunner`, `run-factory-update.ts`), and `root-files.ts` ships in that directory. No two-step update needed. Leaf should not add migration text.
- R4: Incoming lock assumed consistent with incoming pkg for rule 2 byte adoption. Already guarded upstream: framework's own `release-branch.yml:24-28` refuses to publish a stale lock. No new framework-side guard needed.
- R5: `skills:typecheck` and `test:factory-update` are the gates that cover this code (`package.json` scripts). Remover: leaf done-criteria name both, plus the new fixture cases by their printed ok-lines.
- R6: Trusted deps added by an update do not run install scripts during the update (`runInstall` uses `--ignore-scripts`). Existing behavior, unchanged by this fix. Note only, so nobody promises the consumer's trusted binaries work immediately post-update.

## External operations to prove before handoff

- E1: `bun install --lockfile-only --ignore-scripts` on the fixture pair from Q1 (trusted-only change), showing the lock diff is the trusted block only. Proven by me on framework's own pkg/lock (P2), leaf re-proves inside the fixture harness.
- E2: The CI oracle at bun 1.4.2 exactly. Not run here: local bun is 1.4.3 and `node_modules/.bin/bun` also reports 1.4.3. Leaf evidence will be 1.4.3 unless a 1.4.2 binary is installed. Acceptable per F4, but the leaf report must state the version used.

## Fog

- Future bun versions may mirror new `package.json` fields into `bun.lock` (catalog-style fields are the obvious candidate class). No repo source enumerates bun's field list; I searched the repo for `lockfile-only` and the closed design and found only the 5-field list, so any claim past F2 is model knowledge. The hand-maintained list in F1-O1 accepts this fog knowingly. The only fog-remover is F1-O3, rejected on offline grounds.
- Whether any other consumer besides archival-aesthetics carries the release-branch lockfile step, and is silently broken now, is unknown from this repo.

## Evidence

- Operator tier: `issues/chart/update-lockfile/INTAKE.md:5,41-59` (destination, CI step, 5-line trusted diff workaround), read 2026-10-21.
- Practitioner tier: `issues/closed/update-ownership/root-files/plan.md:25` and `design.md:113` (5-field design), `.claude/skills/admin-factory-update/scripts/root-files.ts:567,582-630,722-735`, `run-factory-update.ts:651-652,953-973`, `.github/workflows/release-branch.yml:22-28`, `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` Cases A-C, `test/root-package-fields.fixtures.ts:205-226` (trusted merge A9e, no lock present, which is why the gap survived), all read 2026-10-21.
- Better-than-training tier (live probes in fresh /tmp dirs, bun 1.4.3, framework `package.json`+`bun.lock` copies, dirs deleted after, 2026-10-21): P1 no-op regen byte-identical. P2 removing `trustedDependencies` plus replacing all `scripts` changed the lock by exactly the 5-line trusted block. P3 reversing trusted order changed nothing. P4 adding `peerDependencies`+`peerDependenciesMeta` added `peerDependencies` and `optionalPeers` lock lines, while `packageManager` and `dependenciesMeta` in the same run added none. P5 deleting the trusted block from the lock only: `--lockfile-only --frozen-lockfile` and frozen dry-run install both exited 0.
- Model-knowledge tier: only the Fog item on future bun fields, after the repo searches named there found nothing stronger.
