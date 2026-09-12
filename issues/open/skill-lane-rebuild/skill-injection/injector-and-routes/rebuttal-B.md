# Rebuttal B — injector-and-routes

## Agreement

A and B converge on the core: injector resolves the route internally (A's O2), argv `[route-name]` is an override only, `import.meta.dir`-derived root, `libraries.required` flat fallback retained, missing listed file exits non-zero with path. No fork on the resolution chain itself.

## Concessions (B was wrong)

- **C1 — `routes:` authoring is this leaf's scope.** Design leaf architecture lists "the `routes:` field on every skill with subroutines" as an owned surface; exclusions name only flag/model/lane/allowed-tools/`context_loading` tables for the sweep. B's plan must include authoring `routes:` on the ~43 skills with `subroutines/`, mining the in-repo blueprint phase `subroutines:` lists as A describes.
- **C2 — Route naming convention.** A's deterministic rule (phase `scope` else `name`) is better than B's freeform authored names: blueprint-phase-split and this leaf converge without coordination. B's collision caveat stands as the amendment: when one skill serves two phases with the same scope but different subroutine lists, append a discriminator (`<scope>-<variant>`); the convention must be written into `skill-shape-contract.md` so blueprint-phase-split applies the same rule.
- **C3 — `replay-injection.sh` and the hooks test.** B omitted both; design owned-surfaces and brief criteria 5–6 mandate them. Adopt A's `.claude/hooks/tests/test-inject-context.ts` placement and the replay script's declared-vs-injected diff.
- **C4 — Handoff arg resolution inside the injector.** A's `resolveRepoPathWithOps` with an explicit context (script-derived `repositoryRoot`, `specRoot` honoring `TAMDOMA_TEST_SPEC_ROOT`) beats B's plain join: it handles marker-rooted `/.spec/...`, repo-relative, and absolute forms, and keeps tests able to redirect `.spec`. It is a pure function — no `detectRepoRoot` involved.

## Held (B was right)

- **H1 — Do not import `resolveBlueprint`/`paths.ts`.** Verified in code: `resolveBlueprint` returns `null` for a bare blueprint name when no workspace is active (`blueprint-resolution.ts`: no active workspace → global package only → null). Framework repo has no `.spec/orchestrator/state.md`, so `activeWorkspace()` is null here and bare names like `local-business-website` (which lives in `workspaces/website/`) fail to resolve. Worse, `paths.ts` delegates to `detectRepoRoot()`, which prefers `process.cwd()` over `__dirname` — importing it reintroduces the exact cwd hazard F11 recorded. B's filename scan under the script-derived root (`<root>/.claude/workspaces/*/blueprints/<name>.md`, qualified `pkg/name` supported, >1 unqualified match → non-zero ambiguity error) is correct and has zero dependencies.
- **H2 — Principles from skill-name prefix, not the `workspace:` field.** Verified: skill prefixes are admin(25), arch(7), cast(2), design(6), dev(10), meta(4), test(8), write(6); `_principles/` holds arch, cast, design, dev, intel, meta, test, write. The orchestrator's own table maps prefix → principles file and marks admin N/A. The `workspace:` field is free-text with split spellings (`dev`/`development`, `test`/`testing`) and values (seo, pitch) that have no principles file — a typo trap A itself had to patch with an error branch. Prefix derivation needs no map and cannot be misspelled. Amendment to B's R4: a prefix with no principles file (admin) injects no Principles section, matching the orchestrator's N/A — it does not error.
- **H3 — `cat` line keeps marker-rooted args.** `${ARGUMENTS#/}` joined to `git rev-parse --show-toplevel` handles both `/.spec/...` and `.spec/...` forms without touching invoke-contract. A's absolute-path alternative is an orchestrator-docs-skill-lane decision; record A's R2 there, not here.
- **H4 — Strict error semantics.** Explicit `route:` value that resolves to nothing, missing blueprint file, phase not found → non-zero naming the missing item. Only absent `route:` or `blueprint: null` falls to `default`. Hand-authored handoffs can typo a phase name; silent default would inject the wrong subroutine set and pass review. A's "no phase match → default" is the one place A goes soft where the design's "deterministic without fail" posture goes loud.

## Net plan deltas for synthesis

1. `routes:` authored on all ~43 subroutine skills in this leaf, names = scope-else-name with collision discriminator.
2. Injector: own-location root, `resolveRepoPathWithOps` for the handoff arg, filename-scan blueprint lookup, prefix-derived principles, strict errors.
3. `!` lines: `git rev-parse --show-toplevel` for script path; `cat` uses `${ARGUMENTS#/}`.
4. `replay-injection.sh` + `test-inject-context.ts` in scope.
5. Flag for orchestrator-docs-skill-lane: pin the `$ARGUMENTS` handoff path shape (A's R2).
