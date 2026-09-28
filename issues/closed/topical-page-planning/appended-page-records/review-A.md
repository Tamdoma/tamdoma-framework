# Review A: appended-page-records

Base: `22eab2e7aa51c51c25254249c671e26ce530f01e`
Head: `629de96f58d0525ab3f2d30496ffd564090f2dd2`
Debate: `no` — no positions/rebuttal artifacts expected or present.

## Findings

- **Fix F1 — cross-site pending collisions are never checked (done-criterion 3 / plan D7(c), design QP-O1).**
  D7(c) requires rejecting any `new_article` colliding on folded title or exact slug with "every other pending `new_article` in the same cycle"; the cycle spans every open site. `network-plan.ts:662-667` builds `pendingSlugs`/`pendingTitles` from `cycleEntry.site.ideas` only — the single site being planned. The sitemap sets (D7(b)) are built from pre-run files before the site loop (`:575-584`), and `plannedTaken` is site-scoped, so nothing else catches it.
  Reproduced concretely: added a test to a copy of `network-plan.test.ts` (removed after run) pushing `cycle-1` with identical pending `new_article` ideas (`slug: 'cross-site-dup'`, same title) on `site-1` and `site-2` (two `info_or_blog` sites, `article` kind with each site's grouped hub). Output: both ideas stayed `pending`, both recorded `planned_slug: cross-site-dup`, and both sitemaps gained the slug — no `TITLE_COLLISION`. This also silently duplicates `record_id` across the network, violating QP-O1 ("each page record is used once per network").
  Fix direction: gather pending `new_article` slug/title sets across all sites in the open cycle (not just `cycleEntry.site`) before the per-site loop, or fold later sites' accepted slugs into `collisionSlugs`/`collisionTitles` as each site is planned.

- **Nit N1 — e2e reimplements `cycleIdeas` locally.**
  `appended-page-records-e2e.test.ts` declares a local `cycleIdeas` rather than calling the private production function (documented in the report). The local copy validates the bundle against the real `drip-suggestions.schema.json` and maps fields verbatim, so conversion drift is schema-covered; but the production `article`/`blog_post` group asserts (`run-drip-cadence.ts:466,480`) are never exercised anywhere. A test of prose-equivalent conversion is out of scope; the missing assertion coverage is a gap, not a defect.

- **Nit N2 — redundant cast.**
  `update-units.ts:51` casts `(entry.planned_slug ?? entry.idea.slug) as string`; both operands are already `string`. Cosmetic.

## Verified

- C1: `UpdateIdea` split (`update-cycle.ts`), both schemas `oneOf` (article = nonempty `group`, blog_post = `group: null`), cadence `cycleIdeas` maps all fields with kind-matched asserts, drafts carry subject/slug/group on deterministic and canned paths, `new-article.md` bumped to 1.1.0, fixture generator seeds a grouped `topic_hub` per site.
- C2: `slugifyTitle` deleted; `slugify(idea.` grep returns only the two dilutor-choice lines (`verify-network.ts:459`, `prepare-briefs.ts:455`); `planned_slug = idea.slug` verbatim; differing-slug covered by tests (`network-plan.test.ts`, `prepare-briefs.test.ts`, e2e).
- C3: `assertValidPageRecord` synthesized per D6 with one `loadPoolSmellBans()` per run; collisions cover pool records, every config-site sitemap, and same-site pending ideas; replay exemption matches identical slug/title/subject/group on a deployed applied entry and reuses `planned_slug`. Only the cross-site pending arm fails (F1).
- C4: `appendedPages` matches first drawn page of the rule kind with equal `group`; zero matches halt `PLAN_IDEA_UNPLACEABLE` as `site: idea: group <group>`; missing rule halts; `/` keeps `/`; groupless pages never match (`page.group === idea.group` is false for undefined); modulo deleted.
- C5: appended pages add after drawn pages; drift check untouched; e2e asserts byte-identical sitemap on replay.
- C6: `fallbackFields` gains subject; e2e asserts brief subject on both article and blog_post.
- C7: e2e file covers all D12 cases including replay identity; report records commands, exits, temp paths.
- C8: `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` `contracts: ok` (pre-existing `test-audit-backlink-portfolio` warnings only). Rerun by this seat with `AKROGON_BASE=22eab2e7…`.
- Docs: `suggest-new-article.md`, `quickref.md`, `arch-plan-satellite-network/SKILL.md` state authored slug, group source, collision scope, and group-match parenting accurately; `write-satellite-content` docs carry no slug-derivation claims (grep clean); no human docs touched; no `AREA.md` in the diff.

## Verdict

`fix` — F1 fails done-criterion 3 / D7(c) with a reproduced defect. All other criteria verified.

## Re-check after check.fix (head 00240f8deebc00f0e990990b69ddc7b75482a634)

Repair diff only: `network-plan.ts` (+19/-4), `network-plan.test.ts` (+43), `update-units.ts` (1 line).

- **F1 confirmed fixed.** `pendingSlugs`/`pendingTitles` are now rebuilt per site from the live ledger across every open site in the cycle (`network-plan.ts:662-676`), in config order with rejected ideas dropping out. A new regression test pushes identical `new_article` ideas (same slug, same title) on two open `info_or_blog` sites and asserts exactly one plans and the other rejects `TITLE_COLLISION` naming `pending idea` — the same scenario as my earlier reproduction, which previously let both through. `bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`: 22 pass, 0 fail.
- **N2 confirmed fixed.** The redundant `as string` cast in `update-units.ts:51` is gone.
- **N1 unchanged** (known limitation; production group asserts still uncovered by the e2e's local conversion).
- Repair collateral: corrupt sitemap on an affected site during the collision sweep now reads with `PLAN_SITEMAP_INVALID` instead of the peer-named code — same halt type family, no behavior regression. No defect introduced by the repair found.
- Blocking checks rerun on this head: `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` `contracts: ok` (pre-existing warnings only).

## Verdict (re-check)

`ready` — the sole blocking finding is repaired and regression-tested; remaining items are nits only.

## Merge pass (slot A)

- Learnings: nit promoted to `learnings/history/2026-09-28-scoped-dedup-set-underemits-container.md` + LESSONS.md line (uncommitted, operator to commit).
- Rebase: `origin/main` `ead88a177` → clean, no conflicts. Old base `22eab2e7a`, prior head `00240f8de`, resolved head `a652010f4caec972c3a23e5c2a50380e2548e731`.
- Checks on rebased head (`AKROGON_BASE=ead88a177`): `hooks:parity` 17 pass / 0 fail; `contracts:verify` `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings); `hooks:selftest` 1880 pass / 0 fail.
