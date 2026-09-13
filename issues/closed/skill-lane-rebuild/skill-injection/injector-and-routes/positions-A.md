# Position A: injector-and-routes

## Recommendation

Port the consumer `inject-context.ts` as the base, with three adaptations and one design decision that needs rebuttal:

1. **Route input**: replace `handoff.subroutines` with the skill's frontmatter `routes:` map. The route name resolves inside the script: `argv[3]` when present, otherwise derived from the handoff (`blueprint` + `phase` → blueprint phase record's `route` key → absent means `default`; `blueprint: null` or no phase match means `default`). The `!` line stays `bun <script> <skill> "$ARGUMENTS"` — one argument, matching the invoke-contract's "argument is the handoff path".
2. **Principles map**: rebuild `principlesByWorkspace` from this repo's live values. Observed: `admin`(16), `arch`(1), `architecture`(6), `cast`(1), `design`(4), `dev`(1), `development`(10), `meta`(4), `pitch`(1), `seo`(3), `test`(2), `testing`(6), `writing`(5). `_principles/` holds arch, cast, design, dev, intel, meta, test, write. Map the long spellings to short files; `admin`, `pitch`, `seo` have no principles file — inject no Principles section for them. A workspace value not in the map at all exits non-zero (typo trap, same posture as the missing-file rule).
3. **Path resolution**: keep `import.meta.dir`-derived root (F11/A21: cwd and `CLAUDE_PROJECT_DIR` are both unreliable in `!` expansion). Resolve the handoff arg through the marker-rooted rules already in `_shared/libraries/repo-paths` (`resolveRepoPathField`-equivalent logic: leading-slash `.spec`/`.claude`/`.temp` join to root, `.spec` honors `TAMDOMA_TEST_SPEC_ROOT`, other leading-slash paths stay native). Do not import `hooks/infrastructure/paths.ts` for this — it caches `CLAUDE_PROJECT_DIR` first, which is the exact failure F11 recorded. Reimplement the ~15 lines of marker logic or import only `resolveRepoPathWithOps` with an explicit context built on the script's own root.
4. **`libraries.required` fallback**: keep the consumer behavior — flat `libraries.required[].path` when `context_loading` is absent. It is dead code after skill-frontmatter-sweep lands but harmless and already written; the sweep ordering is not guaranteed.

## The route-delivery fork (for rebuttal)

The brief says the `!` line passes "the route name" and the interface is `inject-context.ts <skill> <handoff> [route-name]`. Two readings:

- **O1 — route in the Skill argument**: orchestrator invokes `Skill(skill, "<handoff-path> <route-name>")`. Injector stays dumb (argv only). But the `cat` line then needs `${ARGUMENTS%% *}` splitting, invoke-contract's "argument is the handoff path" changes, and every dispatch surface must pass two words.
- **O2 — injector resolves the route (recommended)**: `!` line passes only `$ARGUMENTS`. Injector reads `handoff.blueprint`/`handoff.phase`, resolves the blueprint file via `blueprint-resolution.ts` (already imported by skills scripts — precedent exists: `admin-apply-framework-update`, `dev-lens-connector` etc. import `hooks/infrastructure`), reads the phase's `route` key. `argv[3]` remains as an explicit override for tests, replay, and direct-mode handoffs. Tension: brief's "absent means `default`" reads stricter than "absent means derive". I read the interface's `[route-name]` as the override path and derivation as the primary path, because nothing else can supply the name — the `!` line is static text and the handoff carries no route field (11b foreclosed).

If B argues O1, the deciding evidence is the invoke-contract argument shape and whether `replay-injection.sh <handoff>` can reproduce a route that was passed at invocation time — it cannot, unless it re-derives from blueprint+phase anyway, which means the resolver exists regardless and O1's only win is moving the call site.

## Concrete changes

1. `.claude/skills/_shared/scripts/inject-context.ts` — port + adaptations above. Sections in order: Principles, Quick reference, Contracts, `Library: <path>` (deduped), `Subroutine: <partition>/<name>` per route entry. Missing listed file → `throw` with the path (F19). Skills without `routes:` and without subroutines dir: print no subroutine sections, libraries from `context_loading.always` + `targets.full` or the `required` fallback. Skill with a subroutines dir but no `routes:` → non-zero error naming the skill (contract violation, caught at authoring time by the frontmatter check in criterion 3's documentation + the sweep's script check).
2. `routes:` frontmatter on the ~40 skills with `subroutines/` dirs. `default` required everywhere; named routes mirror the distinct `subroutines:` lists found in `.claude/workspaces/*/blueprints/*.md` and `.claude/extensions/*/extension.yaml` (132 phase declarations to mine). Route names follow the phase `scope` where present, else phase `name` — this is the naming convention to state in the contract doc.
3. Injected block in every SKILL.md (69 skills minus `_shared`/`_principles`, plus `_template`): handoff `cat` line + one injector `!` line. The `cat` line needs a resolvable path: recommend the orchestrator passes an absolute handoff path (`cat "$ARGUMENTS"` just works; pretool-skill resolves absolute paths already). Marker-rooted `/.spec/...` in `$ARGUMENTS` cannot be catted from an unknown cwd — flag for the orchestrator-docs leaf to pin the argument shape.
4. `routes:` documented in `_template/SKILL.md` frontmatter comments and `skill-shape-contract.md` (new section: map of route name → ordered `partition/name` list, `default` required when `subroutines/` exists, named by blueprint phase `route` key).
5. `.claude/skills/_shared/scripts/replay-injection.sh <handoff>` — bash: extract `!` lines from the skill's SKILL.md, substitute `$ARGUMENTS`, run them, list the `## ` section headers as "injected"; compute "declared" from frontmatter (principles + kit + route's subroutines + mapped libraries); diff the two lists.
6. Test `.claude/hooks/tests/test-inject-context.ts` wired into `hooks:selftest` chain: fixture skill + handoff under a temp project root asserting section order/content, missing-file exit non-zero with path in message, and live `dev-build-astro` route `default` printing only `always` + route-mapped libraries (not the 13-entry full set).

## Risks

- **R1**: Blueprint resolution inside the injector adds a hooks-infrastructure dependency to a skills script. Mitigated by precedent imports; contained because resolution is read-only and the validator (`phase-route-unknown`) gates bad routes before dispatch.
- **R2**: `cat "$ARGUMENTS"` fails if the orchestrator passes marker-rooted paths and expansion cwd is not root. Needs the invoke-contract to pin absolute path, or the cat line gains a resolver — decision belongs to orchestrator-docs-skill-lane; record in leaf log.
- **R3**: Named-route authoring for 40 skills is bulk work; wrong names surface later as `phase-route-unknown` in consumer repos. Mitigate by mining the 132 in-repo phase declarations and naming routes after `scope`/`name` verbatim.
- **R4**: `routes:` entries referencing `_shared` subroutines — routes list only the skill's own `subroutines/`; shared docs load via `context_loading` libraries or the SKILL.md body. Verify no blueprint phase lists a `_shared` path (spot-check during authoring).
- **R5**: `js-yaml` is a root dependency; the script runs via `bun` from repo root — fine, but the script must not assume `node_modules` resolution from a foreign cwd. Bun resolves from the script's location, so this holds.

## Simpler alternative

O1 (route as second `$ARGUMENTS` word) removes blueprint resolution from the injector entirely — the script becomes a pure frontmatter+file printer. Cost: invocation contract changes, `cat` line needs word-splitting, and replay still needs a resolver to know which route a past handoff ran. Net: moves complexity rather than removing it.

An even simpler rejected option: derive route = `handoff.phase` directly. Fails because phase names (`development-component-build`) and route names (`component-build` via scope) differ, and direct-mode handoffs have `phase: null`.

## Acceptance evidence

- `bun .claude/skills/_shared/scripts/inject-context.ts dev-build-astro <fixture-handoff>` prints Principles/Quick reference/Library/Subroutine sections; exit 0.
- Same call with a handoff listing a missing subroutine → non-zero, path in stderr.
- `dev-build-astro` route `default` → only `astro-syntax-quickref` (always) + default-route mapped libraries, not `targets.full`'s 12 others.
- `grep -c '^!`' on every SKILL.md = 2 (cat + injector); `_template` included.
- `replay-injection.sh <handoff>` prints declared vs injected lists that match.
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify` → 0.

## Read-first list

- `.claude/skills/_shared/scripts/inject-context.ts` (consumer original at `~/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/_shared/scripts/inject-context.ts`)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (marker-rooted resolution)
- `.claude/hooks/infrastructure/blueprint-resolution.ts` + `paths.ts` (`resolveBlueprint`, `activeWorkspace`)
- `.claude/workflow/orchestrator/handoff-schema.md` (envelope fields)
- `.claude/workflow/skill-shape-contract.md` (where `routes:` doc lands)
- `.claude/skills/_template/SKILL.md` (frontmatter + injected block placement)
- `.claude/skills/dev-build-astro/SKILL.md` (richest `context_loading` example)
- `.claude/hooks/tests/test-blueprint-call-refs.ts` + `harness/test-harness.ts` (test pattern, temp project root)
- `.claude/workspaces/*/blueprints/*.md` (132 phase `subroutines:` lists → named routes)
- `issues/history/learnings-2026-09-08/forked-skill/write-batch.SKILL.md` (reference `!` shape)
