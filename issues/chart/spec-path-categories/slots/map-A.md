# spec-path-categories map, Slot A

Evidence on main 92b9f3131.

## Facts
- `decideSpecPath` (`.claude/hooks/validation/validate-spec-path.ts:609-655`) blocks any matched pattern whose extracted category is not in `getKnownAgents()`. The list comes from orchestrator.md skill prefixes plus a hardcoded set (:104-136), so it can only contain the eight prefix categories plus orchestrator and user.
- Workspaces write categories outside that set: `seo` (backlink and technical skills, seo blueprints), `audit` (strategy workspace, 49 references). Reproduced blocked.
- `.spec/shared/deliverables/<category>/...` matches the root pattern `.spec/[category]/deliverables/...` (:276) with category `shared`, so every shared deliverable write by an agent is blocked (seo, design, voice).
- Unmatched paths are allowed with an advisory (:640-655), so the unknown-category block is stricter than the no-match default: a known shape with an unknown category is worse off than a random path.
- `scanLiveWriteLaneReachability` (`validate-write-lane-reachability.ts:132`, test `write-lane-reachability.test.ts:252`, in blocking selftest) catches declared `produces` paths the hook rejects, but the backlink skill declares no `produces`, and blueprint/subroutine prose paths are not scanned.

## Forks
1. Category rule. a) Add `seo`, `audit` to the list. Fast, drift recurs with the next workspace. b) Derive allowed categories from declarations (workspace manifests and skill `produces`). One source, but needs every writer declared. c) Accept any well-formed kebab-case category in a known shape, keep the typo suggestion as advisory. Removes the class; loses a hard block on typos like `desing`. Recommend c, because the unmatched-path default already allows arbitrary paths, so the block protects nothing the advisory doesn't.
2. Shared layout. Add an explicit `.spec/shared/deliverables/<category>/<skill>/<name>` pattern ahead of the root pattern, or keep `shared` as a reserved name. Recommend the explicit pattern, plus `shared` reserved so it is never read as a category.
3. Drift guard. Extend the reachability scan to prose-declared paths (blueprints, subroutines) or require the backlink skill to declare `produces`. Recommend: only if 1b; with 1c the guard is unnecessary for categories.

## Pitfalls
- Two hardcoded copies of the list (:121, :131) already drift-prone; any fix keeping a list must keep one copy.
- Client repos patched the list locally; framework update overwrites. The fix must ship in the framework.
- Script writes (promotion as a script) bypass the hook, so a green script test proves nothing about agent writes; proof must call `decideSpecPath`/the real hook entry.

## Fog
- Whether any protected-core rule relies on the unknown-category block (e.g., `orchestrator`, `user`).
