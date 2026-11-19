# Rebuttal and final-shape check, forks claim-rule and town-pages, slot B

Evidence dated 2026-11-19. Framework paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude/`. "Buffalo" is `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/`.

## Rebuttal of the merged notes

No disagreement beyond the items below. One correction to my own note: my mark rule ("the `page_role: service` entry with the same `services`") has the hole in X1. A took it over unchanged.

## town-pages

X1. Point 1 marks the full service page as a town page and finds no parent, on any site where a service page and one office's city page share a route.
- Buffalo `/bed-bugs` is `page_role: city_service` with `pages: [service/bed-bugs, city/buffalo/bed-bugs]` (Buffalo `.spec/workspaces/website/deliverables/architecture/ia/page-plan.yaml:238-248`). The plan allows that merge (`skills/arch-create-ia/scripts/ia-plan.ts:365-368`), and `city_service` may carry TYPE SERVICE (`ia-plan.ts:85`). No entry on that site has `page_role: service` for bed bugs.
- Consequence 1: `/bed-bugs` gets `sibling_place`, so the page that must cover the subject in full is held to two shared sentences per section.
- Consequence 2: `/bed-bugs/niagara-falls-ny` has no `page_role: service` entry to point to. The script either throws on every merged site or writes no `parent_route`.
- The committed fixture hides this, because it has separate `/bed-bugs` and `/bed-bugs/buffalo-ny` entries (`hooks/tests/fixtures/ia-spine/ia/buffalo/run/page-plan.yaml:243-260`).
- Repair inside the shape: the full page is the entry whose `pages` holds `service/<slug>`, whatever its role. That entry is never marked. A `city_service` entry is marked only when another entry holds that key. Add a merged-pair case to the hand page plan in the proof.

X2. Point 1 says "`parent_route` is also in `inputs.internal_links`". The script does not guarantee it.
- `carry-wireframe-briefs.ts:52-59` adds a parent link only for the page-plan `parent` and only when it has a `lock` (`:54` returns the links unchanged otherwise). For a `city_service` page that parent is the office landing (`fixture page-plan.yaml:267-268`), not the service page.
- Consequence: the rule tells the writer to point to `parent_route`, and writer-brief § 7 allows only links the spec carries. The pointer has no link unless the model-written link map happens to hold one. The script should add the `parent_route` link in the same change.

X3. Point 3, "No blocked-by on the #721 leaf". New facts, not the merge-conflict argument.
- #721 D2 moves the area-facts rule into writer-brief § 5 "once" (`issues/chart/writer-follows-spec/forks/seed-decision-721.md:28`). That rule is the pre-T2 text: area content "comes only from `inputs.area_facts`" (`skills/write-content/subroutines/units/location-page.md:184`).
- Consequence 1: if the #722 leaf merges first, the #721 leaf then lands the old area rule into § 5 next to T4, which lets state, kind of place and weather stand without a row. Two rules in one section disagree, and claim-rule point 3 ("no unit file restates the pre-T2 area rule") is undone by a later leaf.
- Consequence 2: the #722 done-test needs a worker that writes all 16-18 spec sections. Until #721 lands, `service-page.md` still orders 4-5 fixed sections (#721 intake, Observation). The real run in claim-rule point 6 cannot pass on a tree without #721.
- So the #722 leaf consumes the #721 leaf's output. That is a blocked-by under the chart's own rule (edge only where one consumes another's output).

X4. Point 1, `page_role: geo_area` and `city_service` are local roles only. That is correct for decision 5 ("town pages"). State in the leaf that national and ecommerce specs never carry the mark, so signpost 5a is answered and not left open.

## claim-rule

X5. Point 2 keeps "or a `source_paths` file" as a record and then narrows it. No defect in the rule. One consumer to name: T9 in the review lane loads facts from "the business-folder records under `business_data_path`" (`skills/write-review-copy/subroutines/lanes/website.md:12`), which is wider than what the writer may use.
- Consequence: the reviewer can accept a claim from a business file the writer never saw, and the writer and reviewer then judge "record" differently. That matches today's behaviour, so it is not a regression. The lane text in point 4 should say which definition the reviewer applies.

No other defect in claim-rule. Points 1, 3, 4, 5 and 6 match the locks and the source lines I checked.
