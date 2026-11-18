# Final check D: built-output-gates (round 1)

Slot D. Code re-read at head `def6a2465a` on 2026-11-18. All evidence below is practitioner tier unless marked.

## F1

Q3 **[corr D: truncated export]** leaves one pitfall with no removal. The "link export incomplete" line fires only when a member has no `Hyperlink` rows at all. A partly truncated export keeps some rows for other pages and drops this page's inbound rows, or keeps only its self row. That member is still reported as an orphan.

Removal that fits the pick: report "link export incomplete" whenever a member's `Hyperlink` row count as Destination is below its `Inlinks` value. This uses C's finding that the two are equal on a real export (merged map, seeds section). The #683 case still reports as an orphan (Inlinks 1, one self row). The `triage-rule-edges` result stays the same (`/` and `desc*` incomplete, `/orphan/` orphan). Not a block. It is one more done-criterion.

## F2

Q2 **[corr C,D,E]** fixes four URL tokens and leaves the same defect open for the others. The local producer doc uses route-valued URL tokens in ids: `[Location_URL]#location` (2 uses), `[Location_URL]#webpage`, `[Service_URL]#service` (`test-audit-technical-seo/subroutines/planning/schema-recommendation.md`, `@id` lines, grep 2026-11-18). The renderer projects those routes onto the built site (`dev-build-astro/libraries/schema-graph-rendering.md`, Token Resolution table). Under the shape they stay plan-supplied route tokens that "override". A plan value in the IA's trailing-slash form then fails `SCHEMA_MISSING_ID` on every local service and location page built with the kit policy. That is #655 again on local sites.

Removal: state the rule by kind, not by name. Any token value that is a same-site URL is compared after its pathname goes through the Q1 policy (`fileUrl`). The four named tokens are then the case where the plan value is not needed at all. Proof case: one local fixture with a slash-form `Location_URL`.

## F3

F3: none. Note for the leaf, not caused by the correction: `subroutines/phases/whole-skill-default.md` Phase 18 documents the post-build command with `--strict` and no `--dist-root`, so it exits `DIST_ROOT_MISSING` today and will after O3. It is outside #647's pre-page scope.

## F4

F4: none

## F5

Q2 **[corr: O3]** has a recovery gap. The finding's recovery is `migrate-to-baseline.js`, which "rewrites only the kit's own lines". A consumer layout with a hand-written `document` listener (a different handler name or shape) fails Check 23, and the named recovery changes nothing. That is a dead end under 5a. Removal: the finding text itself says to bind the listener on `window`, and names the migration only as the shortcut for kit-shaped lines. Not a block.

Q1: "guides" must include `libraries/view-transitions-guide.md` (document form at lines 78, 171, 176, 199, 204) and `libraries/prohibitions.md:75,97`. Otherwise the docs keep teaching the form Check 23 now bans.

## F6

F6: none

## F7

**[corr B]** unclosed fence as an error: `splitFrontmatter` in `scripts/lib/architecture/scan-helpers.js` is shared by `css-checks.js:332` and `structure-checks.js:89`. Those callers get empty frontmatter today when there is no match. The leaf must say whether the error applies to them too. A file with no opening fence must stay valid for all three callers. Not a block.

## Verdict

F1: ok
F2: block: route-valued URL tokens (`[Location_URL]`, `[Service_URL]`) keep the slash-form mismatch on local sites
F3: ok
F4: ok
F5: ok
F6: ok
F7: ok
