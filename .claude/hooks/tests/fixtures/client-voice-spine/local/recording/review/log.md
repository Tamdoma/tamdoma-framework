---
skill: write-review-copy
result: DONE
coverage: complete
local_plans:
  - lanes/website
---

# Copy review: hollow-brook website

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| location-pages/summit.md | record | New Providence left New Providence Township and was reincorporated as a borough on March 14, 1906. | (removed) | /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml (area_facts id new-providence-01) | The year is wrong: row new-providence-01 says March 14, 1899. The row also has no tie to the clinic, which the writer's own Open note says, so the passage is removed rather than corrected. |
| service-pages/pelvic-floor.md | record | Self-pay is $165 per visit. | (removed) | /.spec/shared/business/business/info.md:24 | The record says self-pay is $145 per visit. The correct price already appears in the page's insurance FAQ, so the wrong line is removed. |
| core-pages/homepage.md | sense | No aides running your exercises. No double-booking. The same therapist sees you from evaluation to discharge. | (removed) | Writer brief, 7. Structural outputs | Repeated on the same page: the what-makes-us-different section says the same three things. The hero keeps its hook, value proposition and CTA. |
| service-pages/post-surgical-rehab.md | sense | Dana coordinates with the surgeon's protocol and sends progress notes after each re-evaluation. A typical plan is 2 visits per week for 8 to 12 weeks. | (removed) | /.spec/shared/business/services/post-surgical-rehab.md:3 | Repeated on the same page: the hero, steps 2 and 4 and the FAQ already carry both sentences. The intro keeps what the service covers. |
| service-pages/post-surgical-rehab.md | sense | Dana coordinates with your surgeon's protocol. A typical plan is 2 visits per week for 8 to 12 weeks. | Dana coordinates with your surgeon's protocol. | /.spec/shared/business/services/post-surgical-rehab.md:3 | The plan-length sentence repeats word for word in the "How long does rehab take?" answer, which keeps it. |
| service-pages/post-surgical-rehab.md | sense | ### Will you work with my surgeon? Yes. Dana coordinates with the surgeon's protocol and sends progress notes after each re-evaluation. | (removed) | /.spec/shared/business/services/post-surgical-rehab.md:3 | The answer repeats the hero line almost word for word. Three FAQ questions remain, inside the brief's two or three. |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: Reviewed all 6 pages (homepage, contact, summit, sports-injury, pelvic-floor, post-surgical-rehab) in 3 batches by page_type. Made 6 edits on 4 pages. Contact and sports-injury are unchanged. No approved-copy.md exists and no page has approved spans. Every H1 equals its spec `inputs.seo.h1`. Phone, email, address, hours, parking, transit, credentials and services match the business records.
- Decisions: Kept the writer's choice to leave out the untied area rows on the three service pages and summit (each is named under Open on its page), so the local-context and local-area sections run on records and hours. Per lane rule 12 that is not a brief miss. On sports-injury, the Summit High School line appears in both the intro and local-context. Kept both because local-context uses it as the page's only Summit tie. On summit, the two-blocks-from-the-station line in areas-served stays because it is the tie for summit-02.
- Open: The pelvic-floor and post-surgical pages use none of the voc/research.md customer words (Kegels, lost sleep, stalling at 8 weeks). The sports-injury FAQ is the only page that builds on a VOC quote. This is a taste note for the writer. The geo-areas.md owner notes ("many post-surgical patients from here" for New Providence, "pelvic floor referrals" for Madison) could tie towns to service pages without area rows. That is left for the writer and client.
