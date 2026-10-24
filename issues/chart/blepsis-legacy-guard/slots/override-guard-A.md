# Fork notes A, override-guard, 2026-10-19 (written before reading B)

Pick: 1a. Skip the legacy scan only when the resolved destination is not the default `~/.blepsis/runtime`. Reason: the legacy profile can only be adopted by the default runtime in normal use; a caller with its own dir never uses it, so blocking it protects nothing (#299). The default destination keeps the 2026-10-04 protection, and `.migrating` stays first for every destination. Cost: an operator who deliberately overrides to a custom dir intending to migrate there gets a fresh profile without a hint; the legacy profile stays untouched and `blepsis migrate` still works afterwards only if that dir is removed (`migrate-dest-exists`).

Rejected:
- 1b any override skips: an override equal to the default path is still the default runtime and would lose protection for no gain.
- 1c remove the scan: silently abandons a real legacy profile on the default runtime; contradicts the standing 4a lock without new evidence about the default path.
- 1d pre-create test dir: fixes one test; page-measure and every future fresh-override caller stay exposed (A,B map).

Evidence:
- better-than-training · blepsis `scripts/cdp-core.mjs` `assertRuntimeSettled`, `resolveRuntimeDir`, `resolveLegacyRuntimeDir` (bab86d5, read 2026-10-19).
- better-than-training · `scripts/migrate.mjs` `runMigrate`: dest = `resolveRuntimeDir()`, so an override can be a migrate destination; migrate does not call the scan except for `.migrating`.
- operator · #299 intake and the 2026-10-04 Q4 lock (its "4b override bypass" foreclosure is narrowed, not reversed, for the default path).
- model-knowledge · no outside practitioner source exists for this repo-internal guard; none searched.

Pitfalls and removal:
- Path comparison on unresolved strings (trailing slash, relative path) would misclassify: compare `resolveRuntimeDir(env)` with `resolveRuntimeDir({})`-equivalent default via `resolve()`; criterion covers an override spelled differently but equal to the default.
- HOME symlinks: compare resolved strings only; realpath of a not-yet-existing dir is not available. Stated limit.
- Docs drift: README and SKILL.md lines change in the same leaf.
- Test preload `tests/helpers/test-env.mjs` sets an existing override dir, which hides cases; tests use a not-yet-existing dir (as legacy-guard-residue did).

Proof: unit tests in `tests/unit/legacy-guard.test.mjs` (throwaway HOME): legacy profile + fresh custom override passes and creates only dest; legacy profile + override equal to default (spelled with trailing slash) still refuses; `.migrating` beside a custom override still refuses. One CLI-boundary case in `tests/integration/migrate.guard.test.mjs`: launch with fresh custom override and legacy profile reaches the launch lane, not `legacy-runtime-unmigrated`. Legacy contents unchanged in all cases.

Framework: no change. `spine.test.ts` keeps its per-run dir; it uses PATH blepsis, which is the blepsis root checkout.

Question the fork does not ask: none material.
