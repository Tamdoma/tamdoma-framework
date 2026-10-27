# Design: accent-safe-slugs

## Binding decisions, verbatim

### Slug rule (forks/slug-rule.md)

A's picks under autopilot, 2026-10-26. Not operator words.

**Q1 → 1a.** One exported slug function in `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`: NFKD, strip combining marks (`\p{M}`), then today's lowercase ASCII rule, trimmed dashes and 50-character cut. `generate-sitemap.ts` deletes its own copy and uses it for every slug and the new-site id; `geoKey` uses it for the city. Reason: one rule for every name that becomes a page or site key, smallest diff. Rejected 1b (every copy shares it): changes unit-id and domain code with no reported failure. Letters that do not decompose (ø, ß, ł) still become a dash; stated limit. Two names folding to one slug are caught by the existing duplicate-URL refusal in generate-sitemap.

**Q2 → 2a narrowed.** New rule for every draw, no stored per-network rule, no new check. `dilutor-fit.ts --check`, `predeploy-dilutor-swap.ts` and `network-plan.ts` fit handling stay as they are; the existing `PLAN_FIT_STALE` refusal stays the guard for a drawn sitemap that differs from the preview. An existing network with an accented page name sees `STALE pages` at check and planning after the update; nothing renames it automatically. Reason: removes the hand rename that caused the report without adding a second slug rule or a new page projection. Rejected 2b (stored per-network rule, B R1): keeps two slug rules forever for one known network that already wants the new slugs. Rejected the first 2a shape (check compares disk to preview): it needs a page projection across drawn, appended and unaffected peers; dropped rather than defined.

Standing dissent: B R1, existing networks should keep historical slugs under a recorded draw policy.

Operator locks: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."; "You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there."

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: no model or outside stage; every criterion is deterministic and proven by the cheapest own test at the function boundary (`generateSitemap`, `geoKey`, the exported slug function) in the existing bun:test suites the `cheap` check already runs. Criterion 1 is a bug fix and shows its test red before and green after. Criteria 3 and 4 are unchanged-behavior guards with known expected values written by hand, not copied from the implementation. No machinery is built.

## Leaf architecture

- Owned: `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (exported slug function, `geoKey` uses it), `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (local `slugify` deleted, imports the shared one), their tests under `arch-differentiate-satellite-anatomy/test/` and `workspaces/seo/satellite-network/test/`.
- Changed state: page slugs and geo keys for names with decomposable accents. Consumers that read them: `_shared/scripts/site-draws.ts` `previewSiteDraws` (draws through generate-sitemap and `geoKey`), `arch-plan-satellite-network/scripts/dilutor-contract.ts` `fitInput` and `pagesHash` (fit binding over preview pages), `arch-plan-satellite-network/scripts/network-plan.ts` (fit check against preview), `write-satellite-content/scripts/predeploy-dilutor-swap.ts` (hashes disk pages). For networks with only ASCII names these see identical values (criterion 3). For an existing network with an accented name, the preview changes and the existing `PLAN_FIT_STALE` / `STALE pages` refusal reports it; accepted by the binding decision, no code change in these consumers.
- Collisions: two names folding to one slug hit the existing duplicate `url_path` refusal in `validateSitemap`; no new check.
- `geoKey` is also an identity binding: `arch-plan-satellite-network/scripts/schema-mapper.ts` hashes it into `_identity_binding_hash`, `test-audit-satellite-network/scripts/audit-core.ts` recomputes it and raises `IDENTITY_BINDING_MISMATCH` against existing schema records, and `network-plan.ts` identity preflight compares it. An existing site whose city has a decomposable accent therefore fails audit and planning identity checks after this change, without any page slug changing. Accepted under Q2 → 2a narrowed like the fit refusal: no code change in these consumers, no automatic rewrite of schema records. For ASCII cities the hash is identical (criterion 3). (A,B)
- Excluded: `write-satellite-content/scripts/update-units.ts` and `prepare-briefs.ts` slug copies (dilutor-choice unit ids from ids, not names), `dev-cf-domain-purchase/libraries/domain-purchase-core.ts` slug variant (domain candidates), any change to fit binding, `dilutor-fit.ts --check` or predeploy, any rename of existing drawn sitemaps.
