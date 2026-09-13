# Rebuttal A: injector-and-routes

## Agreement

B and I converge on the core architecture: the injector resolves the route internally, the `!` line passes only `$ARGUMENTS`, `argv[3]` is an override, and `default` covers absent `route:`. The O1/O2 fork from my position is settled — B independently landed on O2, and the replay argument seals it: `replay-injection.sh <handoff>` must derive the route from blueprint+phase anyway, so the resolver exists regardless.

## Concessions (B is right)

1. **`!` line mechanics — `git rev-parse`.** My "orchestrator passes absolute paths" answer required an invoke-contract change in a sibling leaf. B's `$(git rev-parse --show-toplevel)` works from any cwd, works inside worktrees, needs no contract change, and fails loudly outside a repo — the only place skills run is inside repos. Adopt: `!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" <skill> "$ARGUMENTS"` and `!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`.

2. **Route names are authored, not scope-derived.** My "name routes after phase scope/name" breaks on collision: `render` and `execution` scopes recur across blueprints with different subroutine lists, and test-verify alone needs ~7 lists. Route names describe the work; blueprint phases name them. The contract documents the field, not a naming formula.

3. **`default` is an authored best-fit list, not the full catalog.** My "default = all subroutines" would inject the whole catalog and defeat injection. B's rule stands: `whole-skill-*` subroutine where one exists, else the list the SKILL.md local-planning block already tells workers to read.

4. **Prefix→principles over workspace→principles.** Verified against `orchestrator.md` lines 44–51: the table maps all 8 prefixes including `admin` → N/A. Prefix is authoritative and consistent; `workspace:` values are split (`development` vs `dev`, `testing` vs `test`, plus `pitch`/`seo`/`admin` with no file). Prefix derivation drops the hardcoded map entirely and handles `admin` correctly — no principles file, no section. Keep one guard: prefix with no `_principles/` file → no section, not an error (admin is legitimate, not a typo).

## Standing on one fork

**Blueprint lookup: reuse `readBlueprint`, not a filename scan.** B proposes scanning `.claude/workspaces/*/blueprints/<name>.md` to avoid the `activeWorkspace` dependency. That scan misses `.claude/extensions/*/blueprints/` (extension packages exist — `fixture-extension-proof` ships one) and silently picks wrong on cross-package name conflicts, which `resolveBlueprint` detects and returns null on. The worry behind B's scan — `activeWorkspace` reading `.spec/orchestrator/state.md` — is already handled: `resolveBlueprint` falls back to global, then to a unique cross-package match when no workspace is active. The import chain is `readBlueprint` → `paths.ts` → `frontmatter-utils`, all read-only, and `detectRepoRoot`'s `__dirname` walk-up lands on the same repo root the script already computes. Skills scripts importing `hooks/infrastructure` is established precedent (10+ scripts do it). The injector should call `readBlueprint(handoff.blueprint)`, parse the phase list itself (name + optional scope match, mirroring `validate-handoff-schema`), and read the phase's `route` key. If the import proves heavy in implementation, the fallback is a scan that also covers `.claude/extensions/*/blueprints/` and errors on multiple matches — not silent first-match.

## Corrections to B

- **Scope error in B's R2**: "the frontmatter sweep that authors `routes:`" — wrong leaf. This leaf's brief criterion 3 and the design's owned surfaces assign `routes:` on every skill with subroutines to *this* leaf. The sweep authors `context_loading` tables only. The plan must schedule the ~40-skill `routes:` authoring here.
- **`skill.schema.yaml`**: B declares `routes:` there. Checked `validate-yaml-frontmatter.ts`: it validates declared fields and required fields but does not reject undeclared fields, so `routes:` won't fail validation without a schema entry. Adding the field declaration is still correct (documentation + future checks) and cheap — keep it, but it is not load-bearing for validation to pass.
- **Phase matching**: handoff carries `phase` (name) and the sibling design lists `scope` on the phase record, not necessarily the handoff. Match on `name`, and on `scope` when the handoff carries it; a name-only match that hits multiple phases is an error, not a coin flip.

## No other real forks

Replay script shape, test placement (`hooks:selftest` chain, temp-project-root harness), missing-file error, `libraries.required` fallback, and the two-`!`-line block are aligned or uncontested.
