# Slug rule

## Question

Q1. Which code gets the accent-folding slug rule: every `slugify` copy through one shared function, or only the paths that must reproduce sitemap page slugs?

Q2. What happens to an existing network whose drawn slugs differ from what the new rule draws, and how does a drawn sitemap that drifts from the fit preview get caught before predeploy?

### Carries

- Operator lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work." No paid model runs. This leaf has no model stage.
- Operator 2026-10-26: "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."
- Map: `../slots/map-merged.md` K1, K2. Rebuttal: `../slots/map-rebuttal-B.md` R1.

## Findings

Autopilot round 1, written by A and answered by A.

### 1 · Which code should use the new slug rule?

The sitemap turns names into web addresses. Today "Arōe Health" becomes `ar-e-health` because any non-ASCII letter turns into a dash (`generate-sitemap.ts` `slugify`). The same city-to-slug code is copied in `pool-paths.ts` `geoKey`, which generate-sitemap already imports. Two more copies (`update-units.ts`, `prepare-briefs.ts`) build internal dilutor-choice unit ids from ids, not names, and domain purchase has its own variant.

Research: better-than-training · Unicode UAX #15 (https://www.unicode.org/reports/tr15/, read 2026-10-26) · NFKD splits é, ō, ñ, ü into a base letter plus a mark, but ø, ß, ł do not split · scope limited to decomposable letters. better-than-training · inspected files above on main 9a1a71726 · only generate-sitemap and geoKey turn names into page or site keys · narrowed the option to those two.

- **1a (A pick)** One exported function in `pool-paths.ts` (NFKD, strip marks, then today's ASCII rule), used by generate-sitemap and geoKey. The unit-id copies and the domain variant stay as they are, since they turn ids or domain parts into keys under their own contracts. Wins: one rule for every name that becomes a page or site key, smallest diff.
- **1b** Every copy imports one function. Removes three more copies but changes unit-id and domain code that has no reported failure. (A map; B rejected.)

Pitfalls avoided: two copies drifting apart is removed by deleting the copy in generate-sitemap. Letters that do not decompose (ø, ß, ł) still become a dash; that is the cost of 1a and 1b alike, stated in the leaf.

### 2 · What about networks already drawn with the old rule?

Fit is a frozen judgment bound to a hash of the preview pages. Predeploy hashes the pages on disk. If they differ, predeploy halts `PLAN_FIT_STALE`, while `dilutor-fit.ts --check` still says OK because it only looks at the preview. After this change, an existing network with an accented name has disk `ar-e-health` and preview `aroe-health`.

Research: better-than-training · `dilutor-fit.ts` `runCheck`, `predeploy-dilutor-swap.ts` fit binding, `network-plan.ts` fit check, `dilutor-contract.ts` `fitInput` (main 9a1a71726) · check and predeploy hash different page sources · added the check-side fix to every option. Local consumer networks: none with a non-ASCII page title; the one reported network already runs NFKD locally.

- **2a (A pick)** New rule for every draw, no stored per-network rule. `dilutor-fit.ts --check` hashes the drawn disk sitemaps the same way predeploy does, through one shared function, and when they differ from the preview it exits non-zero naming each differing site and slug. Before any sitemap is drawn, check behaves as today. An existing network with an accented name gets that named refusal and its operator renames the listed pages on disk (with a redirect if deployed) or keeps the old fit unfrozen. Wins: no second slug rule kept forever, and the check and predeploy read pages one way. Cost: an existing deployed network with an accented page that needs a refreeze must change that URL.
- **2b** Store the slug rule per network at draw time; existing networks keep the old rule forever in preview, planner and fit; switching needs an explicit identity change. Keeps old URLs stable but keeps two slug rules and a stored policy for a case seen once. (B rebuttal R1.)

How to choose: 2b is safer if many deployed networks carry accented page names. None is known.

Pitfalls avoided: silent pass at check is removed by the shared disk hash in check. Silent URL rename is impossible because drawn sitemaps are never redrawn by this change; only the fit preview changes and the check names it.

Challenge check: B's R1 holds that existing networks must keep historical slugs with a recorded draw policy. A rejects it on evidence of one affected network that already wants the new slugs; it stays as standing dissent.

## Taken

A's picks under autopilot, 2026-10-26. Not operator words.

**Q1 → 1a.** One exported slug function in `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`: NFKD, strip combining marks (`\p{M}`), then today's lowercase ASCII rule, trimmed dashes and 50-character cut. `generate-sitemap.ts` deletes its own copy and uses it for every slug and the new-site id; `geoKey` uses it for the city. Reason: one rule for every name that becomes a page or site key, smallest diff. Rejected 1b (every copy shares it): changes unit-id and domain code with no reported failure. Letters that do not decompose (ø, ß, ł) still become a dash; stated limit. Two names folding to one slug are caught by the existing duplicate-URL refusal in generate-sitemap.

**Q2 → 2a narrowed.** New rule for every draw, no stored per-network rule, no new check. `dilutor-fit.ts --check`, `predeploy-dilutor-swap.ts` and `network-plan.ts` fit handling stay as they are; the existing `PLAN_FIT_STALE` refusal stays the guard for a drawn sitemap that differs from the preview. An existing network with an accented page name sees `STALE pages` at check and planning after the update; nothing renames it automatically. Reason: removes the hand rename that caused the report without adding a second slug rule or a new page projection. Rejected 2b (stored per-network rule, B R1): keeps two slug rules forever for one known network that already wants the new slugs. Rejected the first 2a shape (check compares disk to preview): B's check F1-F3 (`../slots/slug-rule-final-check-B.md`) showed it needs a page projection across drawn, appended and unaffected peers; dropped rather than defined.

Standing dissent: B R1 (`../slots/map-rebuttal-B.md`), existing networks should keep historical slugs under a recorded draw policy. B held the narrowed shape (`../slots/slug-rule-final-check-2-B.md`).
