# Intake: area-facts-in-context

## Scope

Destination: framework (registered). Grouped by A at open 2026-11-19 from the 19 seeds pulled that no chart or leaf held: #724. Scope is settled by the map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#724
- Operator: door message 2026-11-19 (A's terminal t1xr)

## Source: Tamdoma/tamdoma-framework#724

# write-content places area facts as standalone town trivia (founding dates, name origins) instead of tying them to the page subject

Source: Tamdoma/tamdoma-framework#724
URL: https://github.com/Tamdoma/tamdoma-framework/issues/724

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

"area facts have to be tied into the content so they're not sticking out on their own. They have to be in the context of the main topic of the page."

## Observation

Buffalo Exterminators round 2 pages (2026-11-19, 131 pages, test-verify PASS) use area facts as standalone history lines that have nothing to do with the page subject:

- `/bed-bugs/sanborn-ny`, section `local-area`: "Sanborn was first called South Pekin, and it was renamed in 1866 after Ebenezer Sanborn." It is followed by the office address and towns served. Nothing connects it to bed bugs.
- `/locations/buffalo-ny/alden`, section `local-area`: "It was established on March 27, 1823, after previously being part of Clarence." Nothing connects it to pest control in Alden.

The same page does tie other place material to the subject when it can. For example, Alden `local-pests` says that a rural town's trees, brush and open ground give bees and hornets room to nest. So the writer can do this, but nothing requires it for area-fact rows.

Prep also dropped area facts because they described the town badly: the 1956 gorge wall collapse, Seneca Mall that was "once" there, a business heyday that "has faded", Youngstown destroyed in 1813, and rats spotted in Lafayette Square. The last one sat on `/rats` and was directly on topic. That drop came from operator-handoff wording (point 15 of the prep handoff), not from framework text. It is listed here only because the tie-in rule above is the test the operator wants instead: a fact is used when it can be tied to the subject.

## Location

- `write-content/libraries/writer-brief.md` § 5, "The place itself" bullet (local copy around line 49): history, landmarks and similar facts come from `inputs.area_facts` rows, with no requirement on how they are used.
- § 4 town-page bullet (local copy line 31): "Build it on what only this page has: … its `inputs.area_facts` … and what those mean for the subject in this town". The subject link is stated there, but only as part of building a town page.
- The wireframe operator topic on `local-area` (`overrides.yaml#service-location.required_topics.local-area`): "Pest-in-town pages only: facts about the page's own town from facts/local.md, none shared with sibling pages". This asks for town facts without asking for any link to the pest.

## Reproduction

Run write-batch on a pest-in-town or geo spec whose `area_facts` hold only history or name-origin rows (for example `bed-bugs-sanborn-ny.yaml` with `sanborn-02`, or `alden.yaml` with `alden-01`). The row comes out as a standalone sentence in `local-area`. Seen on both inspected pages, and the pattern likely holds across about 106 specs that carry `area_facts` (not counted page by page).

## Expected behavior

Every area fact on a page is tied to the page's main topic, such as this pest or this service in this town. A fact that cannot be tied to it is left out. Prep does not drop facts for being unflattering.

## Urgency

Every town and geo page carries filler local lines. These read as bolted-on trivia, so they do not make the page useful or distinct. Workaround: a local rule edit plus a section rewrite on the affected pages. Not done yet.

## Suspected cause

- Main condition: § 5 and the `local-area` operator topic make any town row usable, and no rule requires that the row connect to the page subject. The writer meets "facts about the page's own town" by stating the row as written.
- Contributing condition: prep allocation (#719) often picks trivia rows, such as founding dates and name origins, so the only row a page has may be one that cannot be tied to the subject.
- Whose view: the operator, for the rule, and the agent, for the cause.
- Files read: `.claude/skills/write-content/libraries/writer-brief.md` (local copy; it differs from the release because of local #722 edits), `subroutines/units/location-page.md:121,154`, and the specs `unit-specs/bed-bugs-sanborn-ny.yaml` (`local-area` brief at :466-490, `area_facts`) and `alden.yaml`. Also the pages `service-pages/bed-bugs-sanborn-ny.md:97` and `location-pages/alden.md:70`, and the prep log `2026-11-19-buffalo-content-writing-prep-5.md:159`.
- Not inspected: the release copy of `allocate-area-facts.ts`, and a page-by-page count of standalone facts. If most pages already tie their facts to the subject, the cause is narrower than stated.
- Related reports:
  - Tamdoma/tamdoma-framework#719: fact allocation picks trivia and puts facts on the wrong pest. That covers what reaches the page, while this report covers how the writer uses it.
  - Tamdoma/tamdoma-framework#722: thin and near-identical town pages. Its town-page rule is the § 4 bullet cited above.
  - Searches run: "area facts" (state all, limit 8) and `--author @me` since 2026-11-17 (limit 40).

## Source: operator door message 2026-11-19 (A's terminal t1xr, /chart-issues args)

I just pulled 30 issues. Many of them were decided by inside of the project that's consuming the framework. Use slot b consultant (fable 5.2 medium effort) and slot c consultant (agy neon high) as helpers. Consolidate all issues and chart them out. Notify w-framework watcher agent after every chart is handed off so it can start akrogon next. Full autopilot mode even with signposts. Make sure teh slot A in the lifecycle is Claude Opus 5.5 on medium effort. Go.

## Agent findings

Seed summaries (A's Explore pass, 2026-11-19) are not attributed to reporters; the map records inspected evidence.
