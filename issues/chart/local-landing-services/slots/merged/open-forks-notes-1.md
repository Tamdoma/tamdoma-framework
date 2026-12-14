# Merged notes: open-forks-notes-1

Skipped relabelling (one consultant return). B: t68n, session /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/65d857e8-7854-4c77-9b53-a3e244ac16e6.jsonl, collected 2026-12-14T08:58Z. A: t4vv. Tags: A, B. Sources: slots/open-forks-notes-1-A.md, slots/open-forks-notes-1-B.md.

## Q1 mobile reads
- (A,B) The reader navigates its tab to a google.com marker URL, then runs `emulate-mobile.ts --marker`, which starts `mobile-hold.ts` detached: `DevToolsActivePort` websocket, exactly one page target holding the marker, flattened attach, iPhone 16 metrics, UA and touch, exit on detach, socket close or a 4 h cap. Cost about 130-145 new lines plus about 45 changed.
- (A,B) Page script: titles `#rso a [role=heading]`, footer the short ` - ` line of `#sfooter` polled up to 5 s, `w: innerWidth` on script 1; awaited async IIFE. `NOT_MOBILE` when `w` missing or over 500. Page 2 loads by URL `start=10` (competition-reads.ts:184-185); save drops links already on page 1.
- (A,B) The reader starts the hold, since it creates the tab. Rejected: main-session prep (cannot name the tab), HTTP discovery (proof 3: empty in toggle mode), blepsis or browser-automation (other profile, proofs 1-2), chrome-cdp's cdp.mjs (not in the framework), clicking Next.
- Pitfalls: (B) claude-in-chrome's own navigation not observed, removed by the `NOT_MOBILE` gate; (A,B) the Allow prompt, removed by the helper's timeout message and a `HALT` in read-google.md; (B) `DevToolsActivePort` is a profile file, named as the one exception in agent.md and orchestrator.md; (B) marker must be a real google.com page (proof 1: UA fails on about:blank); (B) one UA constant.
- A leaning: as above.

## Q2 landing mark
- (A,B) `landing` counts only in the wireframe parse list (`PARSED_CLASSES`), not in `competitorIndexes` (merge, thin, titles); index carries the real class; `readMarks` refuses `landing` outside a local city service read; office home read keeps `competitor`.
- Pitfalls: (B) shared home pages stop counting as shared, so some pairs move toward keep; stated in competitors.md. (A,B) more thin reads; (B) the leaf confirms a read with zero competitors gives no title (title-suggestions.md).
- A leaning: as above.

## Q3 landing_services
- (A,B) `landingServices` bands page-1 landing counts with the merge settings; `plan-pages.ts` prints rows; the model writes the list on `gbp_landing_page` entries with reasons for accepted model rows; `LANDING_SERVICES_MISMATCH` in check-page-plan. Rejected: script writes it, agent counts, compute at carry time, new band settings.
- Pitfalls: (B) "3+ / 2" hold only while merge settings are 3 and 1; the contract says they share one setting. (B) `StampedEntry` must expose the field.
- A leaning: as above.

## Q4 section
- (A,B) Reuse `services-grid` (section-patterns.md:17,76; build parses `[x](y): desc`, derive.ts:98); gate `SERVICES_SECTION_MISSING` on local-route stems holding `gbp_landing_page` or `home`; carry `serviceRows` with `group` and `featured: true`; copy `[name](href)` or `[name](href): line`; `services-links` same hrefs, same order, line exactly on featured rows; `comp-section-services-directory` on `child-listing`, `content` makes a card. Rejected: new id, `child-links`, agent-written links, a featured prop.
- Pitfalls: (B) icon: the decision says "icon, name, one line" and nothing supplies an icon; (B) `child-listing` requires `items`, a groups-only binding must pass the existing required-fields fixtures; (A,B) national meaning of `services-grid` untouched because rows exist only on local pages; (B) port the untagged-row filter whole; (B) "More services" is the one copy string, named in section-patterns.md.
- A leaning: as above; icon chosen by the component from the design system's icon set per service, no data field.

## Q5 categories
- (A,B) `## ` headings above bullets in the existing list files of the local offering folders, numbering and trailing parenthesis stripped; no heading means no group.
- (B) Ride the heading on the existing bullet parser (`bulletLines`/`namedOfferings`), not a second parser like the walk's `offeringCategories`. (A) the walk's second parser.
- (B) Category may travel on `phrases.yaml` services instead of a business-folder path guess at carry time (`dirname(dirname(record_paths[0]))`); preference, unproven.
- A leaning: B's single parser; the route to carry is the leaf's, preferring no path guess.

## Q6 homepage scope
- Facts (A,B): `buildPhrases` requires a volume row for every office x offering record phrase (keyword-research.ts:916) and each city phrase (:935); ideas tasks and grouping scale with offerings.
- (A) `--scope home` in plan.yaml makes those rows optional (missing row reads unknown), written into phrases.yaml so a full walk refuses it.
- (B) A `homepage` route: no ideas tasks, no grouping, volume tasks for region and city phrases only, record-phrase loop skipped, head term the city phrase (`city_only`). Rejected by B: dropping :916 everywhere, no offerings.
- Pitfalls: (B) the scope must be one plan.yaml field read in three places; (B) a full run must rewrite, not merge, a homepage phrases.yaml (merge-office.ts unread).
- A leaning: B's route, plus no required volume row under it (the decision says no volume required per offering, which the city-phrase requirement still is).

## Q7 walk batches
- (A) Copy the manifest's blueprint: null gives direct. (B) Read the canonical state the hook reads (`readEffectivePhaseSnapshot`, phase-actor.ts:570): Direct or missing state gives `mode: direct` with no blueprint or phase. (B) Manifests still carry `blueprint:` from plan-units.ts:104, so A's premise is unproven.
- (B) Repair handoffs (repairs-envelope.ts:70; batch-lane.ts:530,655,713) need the same rule or the walk stops at its first gate finding.
- Rejected (B): a literal `direct` phase argument, relaxing the hook, copying from the parent handoff (larger signature change).
- A leaning: B's state read, covering every batch handoff batch-lane writes, repair included.

## Q8 geo-areas
- (A,B) `officeTowns` throws `GEO_AREAS_MISSING` naming the path instead of returning `[]`; `plan-keywords` stops before any write or paid call; an empty file means no towns. Rejected: reading `locations/<office>.md` (second home, different list).
- A leaning: as above.

## Q9 EmDash
- (A,B) Static build keeps the links; EmDash drops `child-listing` hrefs and flattens groups (generate-emdash-block-map.ts:125-129, block-map.json). Not this chart's leaf.
- (A) recorded only, with the component leaf saying static build only. (B) file one seed for the EmDash side.
- A leaning: record in the component leaf's design and Off route; no filing, since no built site shows the loss and the carve-out is another chart's lock.

## Q10 split
- (A) five leaves; (B) eight. Shared: mobile-reads, landing signal, services section after landing signal, walk batch mode, keyword intake work independent.
- (B) categories and component as own leaves, homepage and geo-areas split.
- A leaning: five leaves (fewer handoffs, same dependencies): mobile-reads; landing-signal; services-section (categories, gate, carry, check, component, contracts) blocked-by landing-signal; keyword-intake (homepage route, geo-areas halt); walk-batch-mode.

## Not carried
- (A) manifest-copy rule for Q7: B's repo fact (plan-units writes `blueprint:`) makes it unproven; the state read removes the disagreement at its source.
- (A) the walk's second category parser: duplicate of a carried point (single parser).
- (B) filing an EmDash seed: no built site shows the loss; the carve-out is locked elsewhere; the decision ends at static.
- (B) eight-leaf split: concrete cost, three extra handoffs with no extra parallel speed beyond five.
- (B) Q-F finalize log question: already on Off route as recorded only.
- (B) Q-D per-run Allow click as an autopilot checkpoint: the helper's HALT already stops the run at that point.

## Open
- (B) Ansonia state mode at the refusal (Direct or blueprint).
- (B) icon source.

## Differences
Q5 parser count, Q6 scope shape, Q7 source of mode, Q9 filing, Q10 leaf count.

## Rebuttal open-forks-rebuttal-1, 2026-12-14 (skipped relabel: B t68n, session 65d857e8-7854-4c77-9b53-a3e244ac16e6, collected 09:2xZ)

- RB1 (B) defends the parent-handoff copy for Q7 against A's state-read leaning. Checked by A 2026-12-14: Yale Pest `.spec/workspaces/website/orchestrator/state.md` holds `mode: blueprint`, `blueprint: local-business-website`, `phase: client-content-updates-r2`; the hook reads the active workspace state (paths.ts:204-211). The state read would emit blueprint mode as today. Outcome: carried, parent copy, repair included. Open item answered.
- RB2 (B) one meaning for the homepage route: no service volume tasks and no service volume read; the dropped read-count question restored. Outcome: carried. Read count: A's reading below (Q6).
- RB3 (B) seven leaves: component split out (icon, groups-only binding), geo-areas halt split from the homepage route; merge order for keyword-research.ts. Outcome: carried; icon answered by A (component picks per service from the design system icon set, no data field).
- RB4 (B) the EmDash loss is certain from code, not unobserved. Outcome: carried as wording. Filing: A files the seed under the Drain rule (different mechanism, settled excluded), B had withdrawn it on an operator-yes premise the rule does not hold.
