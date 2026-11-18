# Brief: ia-page-detail-drop

## What

`arch-create-ia` stops writing the three outputs only the old wireframe skill read: Page Summary, per-page sections and Page Details. The page-plan role enum drops `trust_credentials_page` and `footer_support_hub`. The competitor-marks output records, per read, a mark for every saved position 1-20 (real competitor or not), so wireframing can count both pages; each mark is keyed by read id and position (data-format G9). (A,C,D) Frontmatter `business-type` stays (readers move to `office_type` in later leaves; dropping it would force another IA re-record). The outputs ia-skill-revamp adds for the read-scope cut stay: geo page entries with their area, parent office and the one borrowed read (that office's home read), title suggestions and the list of areas with no fact; page-plan entries carry no `geo_areas` field. Reads are the cut read set (each office's home read plus up to 10 service reads; no town reads), so marks cover those reads only. (A, F4, F10, F2)

Consumes: from ia-skill-revamp, the edited IA skill, its page plan and its recorded runs.

## Why

These outputs have no reader once wireframing reads the page plan and evidence (signposts S6, S11, removing over adding). They are dropped first so every later recording (evidence, wireframes, SEO planning, write-content prep) is made against the final IA output, recorded once.

## Done-criteria

1. IA, from committed inputs and one recorded run per fixture, produces the tree, page plan and navigation file on Buffalo and both synthetic fixtures with no Page Summary, per-page sections or Page Details, and the plan and duplicate checks pass.
1a. The re-recorded marks hold one mark for every saved position 1-20 of every current read (competition `report.yaml` list), keyed by read id and position, on Buffalo and both synthetic fixtures. (A,C,D)
1b. The re-recorded Buffalo output keeps its geo page entries, title suggestions and areas-with-no-fact list. (A)
2. The page-plan check refuses a page with role `trust_credentials_page` or `footer_support_hub`.
3. The architecture audit accepts the new tree without the dropped sections.
4. The `keyword-intent` capture case is re-recorded against the edited IA skill and its replay passes.
5. The IA stage of the IA spine passes on Buffalo and both synthetic fixtures over the new recordings.
