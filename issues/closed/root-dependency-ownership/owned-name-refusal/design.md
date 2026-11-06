# Design: owned-name-refusal

## Binding decisions, verbatim

From issues/chart/root-dependency-ownership/forks/dependency-owner.md, Taken:

A's pick under full autopilot, 2026-11-05, not operator words.

- 1a. The framework keeps ownership of every dependency name the release declares, as Q39 decided. Both refusals for a consumer value on a framework name (markerless "consumer value never shipped" and marker-backed "newly claimed consumer name") become one reason that names the key, says the release owns that name at the root, and gives the two routes: move the site's own dependencies into the site folder's `package.json`, or set the root value to the release value. Exit 1 and `--overwrite` not applying stay unchanged. Decided by signpost 4a (nothing new passes) and by the operator's Q39. Reason: the refusal is correct, and the defect is that it gives no cause or route. Rejected 1b (runs framework scripts on another sharp, widens what passes, reverses Q39). Rejected 1c (new manifests and lock work for one legacy layout, removing nothing). Accepted cost: a consumer with a root site must move it or move to the release versions.

Correction 2026-11-05 after leaf drafting, A's, restating 1a with no new mechanism: the same two refusals also cover `scripts.<name>` keys (`collectKeys` adds scripts names to the same loop). The one reason text names the key and the release's ownership of it at the root; for a `dep.` key the routes are moving the site's dependencies into the site folder's own `package.json` or setting the release value, and for a `scripts.` key they are renaming the consumer script or setting the release value.

## Leaf architecture

Owned surfaces:
- `.claude/skills/admin-factory-update/scripts/root-files.ts` (`planPackage`: the two `refuse` calls for a consumer value on a framework name share one reason text);
- `.claude/skills/admin-factory-update/test/` fixtures where the proof cases land (markerless and marker-backed overlap on a dependency name).

Consumers of the changed state: `run-factory-update.ts` prints refusals as `refusal: <path> <reason>` (exit 1 lines); nothing parses the reason text.

Exclusions: the Q39 ownership rule and every merge decision; `DEP_GROUPS`; the release `package.json`; `SKILL.md` (the printed refusal carries the route); client repositories.
