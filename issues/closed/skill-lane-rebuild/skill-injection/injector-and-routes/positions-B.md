# Position B — injector-and-routes

## Recommendation

Port the consumer `inject-context.ts` into `.claude/skills/_shared/scripts/inject-context.ts` and rewire it from `handoff.subroutines` to named routes declared in skill frontmatter. Route resolution order: argv `[route-name]` override → handoff `blueprint`+`phase`(+`scope`) → blueprint phase record `route:` field → `default`. No `handoff.subroutines` fallback; the design drops that field and `default` covers the gap until blueprint-phase-split lands.

## Concrete changes

1. **Route declaration.** Add a `routes:` map to skill frontmatter: route name → list of subroutine files (paths relative to the skill dir). Declared in `.claude/schemas/skill.schema.yaml`, documented in `.claude/skills/_template/SKILL.md`, enforced by the skill-shape contract check.
   - Names are authored per skill, not derived from blueprint scope. test-verify alone needs ~7 distinct lists and `render` collides across blueprints, so scope-derived names cannot work.
   - `default` is required for every skill with a `subroutines/` folder (brief mandate). Where a `whole-skill-*` subroutine exists it is the default. Otherwise `default` is an authored best-fit list matching what the SKILL.md local-planning block tells the worker to read; empty is allowed only where the SKILL.md explicitly local-plans at runtime.
   - Hook check: every route name resolves to existing files; `subroutines/` present ⇒ `default` present; every blueprint `route:` value names a declared route (pairs with `phase-route-unknown` in handoff-contract-slim).

2. **Injector port** (`.claude/skills/_shared/scripts/inject-context.ts`, new dir):
   - Repo root from own location: `import.meta.dir` up 4 (`scripts → _shared → skills → .claude → root`). Never cwd, never `CLAUDE_PROJECT_DIR` (F11: unset in script env; expansion cwd ≠ repo root).
   - Args: `<skill-name> [route-name]`. Reads the skill's frontmatter `routes:` map, resolves the route per the chain above, prints the file list. Any listed file missing → exit non-zero with the path in the message (brief requirement).
   - Blueprint lookup: scan `.claude/workspaces/*/blueprints/<blueprint>.md` by filename from the handoff's `blueprint` field. Do not call `resolveBlueprint`/`activeWorkspace()` — that path prefers `.spec/orchestrator/state.md`, which consumer repos may not have, and adds a hooks-infrastructure dependency for a filename match. Parse the phase record's `route:` field with the same frontmatter parser the script already uses.
   - Phase match uses name+scope, same rule as `validate-handoff-schema.ts`.
   - Principles file: derive from skill-name prefix per the mapping in `.claude/workflow/orchestrator.md` (prefix before first `-` → `_principles/principles-<prefix>.md`). Drop the hardcoded workspace→principles map; skill `workspace:` values are inconsistent (`development` vs short names) and the prefix is authoritative.
   - Keep the `libraries.required` flat fallback for the ~48 skills without `context_loading` tables; the sweep leaf adds tables later.
   - Missing/unknown route name, missing blueprint file, or phase not found → exit non-zero naming what was not found. No silent default-to-`default` when an explicit `route:` value is unresolvable; only absent `route:` falls through to `default`.

3. **`!` lines in SKILL.md** (two lines, per design):
   - `!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill-name> "$ARGUMENTS"` — `git rev-parse` locates the script because expansion cwd ≠ repo root and it works inside worktrees; the script's own root logic does not depend on it.
   - `!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"` for the handoff — handoff args are `/.spec/...` repo-absolute, so strip the leading slash and join to root.

4. **Contract/template edits.** `skill.schema.yaml` gains optional `routes:` (map of name → file list); skill-shape-contract gains the route-existence and `default`-mandate checks; `_template/SKILL.md` documents the field and the two `!` lines.

## Risks

- **R1 — stale `default` lists.** A hook can verify listed files exist but not that the list is complete; new subroutines won't appear in `default` until someone adds them. Accept: SKILL.md local-planning text stays the source of truth for what a worker reads, and the check prevents broken references, not stale coverage.
- **R2 — ordering vs blueprint-phase-split.** Until that leaf lands, no blueprint has `route:` fields, so every dispatch resolves to `default`. That is the intended behavior, but it means `default` quality gates the whole lane flip. The frontmatter sweep that authors `routes:` must land with or before this leaf's consumers go live.
- **R3 — `git rev-parse` in `!` lines.** Adds a git dependency to skill invocation. Fine inside repos (the only place skills run); fails loudly outside, which is correct.
- **R4 — prefix→principles mapping.** Skills whose prefix has no `_principles/` file fail injection. The orchestrator table covers all eight current prefixes; the hook check should verify the derived file exists per skill.

## Simpler alternative

Drop blueprint resolution entirely: have the handoff writer resolve `route:` at dispatch time and carry the route name in the handoff JSON. Fewer moving parts in the injector (argv or `default` only). Rejected because handoff-contract-slim owns the handoff shape and deliberately slimmed it; re-adding a resolved-route field couples the handoff to blueprint internals the slim just removed. Keeping resolution in the injector keeps the handoff dumb.

## Acceptance evidence

- `bun .claude/skills/_shared/scripts/inject-context.ts <skill> <route>` from any cwd prints the route's file list; a deleted listed file exits non-zero naming the path.
- A fixture blueprint phase with `route: X` resolves to route X via a fixture handoff; a phase with no `route:` resolves to `default`.
- `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:selftest` pass.

## Read first

- Consumer script: `/home/ivan/Work/personal/Net Reach Consulting/D & R Maintenance & Office Cleaning/.claude/skills/_shared/scripts/inject-context.ts`
- `.claude/hooks/infrastructure/blueprint-resolution.ts` (phase-record shape; do not reuse `resolveBlueprint`, see above)
- `.claude/hooks/infrastructure/paths.ts`, `.claude/hooks/repo-paths/index.ts`
- `.claude/hooks/validation/validate-handoff-schema.ts` (name+scope phase matching; `phase-route-unknown` lives in the sibling leaf)
- `.claude/schemas/skill.schema.yaml`, `.claude/skills/_template/SKILL.md`
- `.claude/workflow/orchestrator.md` lines 44–51 (prefix→principles map)
- `issues/open/skill-lane-rebuild/skill-injection/decisions/route-source.md`
- `issues/chart/skill-lane-rebuild/INTAKE.md` F11, A21
- Sibling briefs: `blueprint-phase-split` (owns `route:` conversion), `handoff-contract-slim` (owns validator), `skill-frontmatter-sweep` (authors `routes:`)
