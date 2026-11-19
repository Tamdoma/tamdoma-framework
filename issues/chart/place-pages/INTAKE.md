# Intake: place-pages

## Scope

Destination: each local place page (geo page, service-in-town page, office service page) is its own page: its own office sources, its own area named in its brief, its own area facts not shared with siblings, and an inbound link from its parent. Proposed grouping (A, autopilot): one epic in framework, one issue per report.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#709
- GitHub: Tamdoma/tamdoma-framework#710
- GitHub: Tamdoma/tamdoma-framework#711
- GitHub: Tamdoma/tamdoma-framework#719
- Operator: door message 2026-11-19 (chart-issues arguments), mid-turn message 2026-11-19, late message 2026-11-19T01:23:02Z

## Source: Tamdoma/tamdoma-framework#709

# Local wireframes give every geo page and every service-in-town page the same brief and section order as its parent, so sibling place pages come out near-identical

Source: Tamdoma/tamdoma-framework#709
URL: https://github.com/Tamdoma/tamdoma-framework/issues/709

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

The operator expects each place page to be clearly different from its siblings and focused on its own area: the brief names the page's area and directs local sections to that area's facts, and sibling pages can differ in section set or order, so pages are not doorway-like copies.

## Observation

Buffalo Exterminators wireframes (arch-create-wireframe v4, finalize 2026-11-18): 25 geo pages and 52 pest-in-town pages (e.g. `/bed-bugs/amherst-ny`). QA diffs show each geo page brief is byte-identical to its office landing brief except `route` and `borrowed_from` (`briefs/home/index.yaml` vs `briefs/home/locations/buffalo-ny/alden.yaml`), and each pest-in-town brief is identical to its office service page brief except `route` (`briefs/service-location-bed-bugs/bed-bugs.yaml` vs `.../bed-bugs/alden-ny.yaml`). No brief names its town or points to `facts/local.md` (0 hits), though the business folder holds 6-10 sourced facts per area. All pages of one stem share one section order.

Operator statement (2026-11-18): "The content must be different and focus on the area. That's a must. These pages have to be sufficiently different. Maybe also different orders of sections." The operator asked for this to be seeded.

## Location

arch-create-wireframe finalize (pool-stems, `scripts/assemble-wireframes.ts`), geo pages (`kit/contracts.md` §Geo Pages: a geo page resolves to its parent's stem and borrows its read) and operator-added service-in-town pages (#703). Downstream: write-content prep Step 5b area facts (`write-content/subroutines/prep/extract-unit-specs.md:755-763`).

## Reproduction

1. Local multi-office site with geo pages and service-in-town pages that share their office's read.
2. Run wireframing prep, batch, finalize.
3. Diff sibling page briefs: only `route` differs; section order is the stem's.
Frequency: every geo and service-in-town page.

## Expected behavior

See the operator decision above.

## Urgency

High for local sites with many place pages: near-identical pages risk being treated as doorway pages and waste the area research. Workaround: the operator adds stem-level instructions by hand through the targeted route; per-page order cannot be expressed without one split stem per page.

## Suspected cause

Agent view, supported: stems are pooled per page type, sidecars hold one section list and one brief per section, and `assemble-wireframes.ts` copies the stem's section briefs to every page brief (lines ~149, 166), so a page brief has no per-page field for its area. Geo pages are never units and borrow the parent read (`kit/contracts.md` §Geo Pages). Contributing: write-content Step 5b gives a geo page its own `area` facts (`extract-unit-specs.md:761`), but a service-in-town page falls under "every other area-using unit covers every place of the location it serves" (`:762`), so it gets all office places, not its town. No phase requires sibling-page difference.
Files read: `.claude/skills/arch-create-wireframe/kit/contracts.md` (Geo Pages, Local Area, Overrides), `subroutines/targeted/apply-change.md`, `scripts/assemble-wireframes.ts` (grep), `write-content/subroutines/prep/extract-unit-specs.md:755-763`; project briefs under `.spec/workspaces/website/deliverables/architecture/wireframes/buffalo-exterminators/`. Installed framework copies (release 33ddfafc53), not the source repo.
Not inspected: write-content unit subroutines for any sibling-difference rule; the consultant design `user/reference/consultant-c26-differentiation.md` (project reference only).
Related reports: #703 (service-in-geo pages not planned; same pages), #696 (geo service keyword rule), #187 (closed; sibling block repetition in service copy, different scope). Searched Tamdoma/tamdoma-framework all states: "geo page identical brief", "wireframe page uniqueness", "local-area geo-areas office", limit 6.


## Related case: operator topics cannot target page roles inside a stem (2026-11-18)

The workaround above (stem-level operator topics in `W/overrides.yaml`) reaches every page of the stem, parent pages included. `required_topics` is keyed by stem and section only (`arch-create-wireframe/kit/contracts.md:278-290`), and assembly adds a stem's operator topics to every page brief of the stem (`assemble-wireframes.ts:125-126,150`). So the role condition had to be written into the topic text: "Pest-in-town pages only: the page's own town … named in the main heading" and "Geo pages only: …". The rebuild confirmed these lines land on the stem's parent pages too, such as `/` and `/bed-bugs`.

Here it is harmless. Every parent page that gets them is a Buffalo page (`/bed-bugs` merges `service/bed-bugs` and `city/buffalo/bed-bugs`, project `page-plan.yaml:238-248`), so "own town" is Buffalo either way. On a site with a central service page that serves several offices and is not a city page, the line asks for a town the page does not have. The writer must read "only" and skip it, a text condition no check enforces.

Same root as this issue: a page brief has no per-page or per-role field, so anything aimed at place pages either reaches the whole stem or needs one split stem per role.

## Source: Tamdoma/tamdoma-framework#710

# Wireframe stems that span several offices give every page one local-area source, so Niagara Falls and Sanborn pages cite the Buffalo geo-areas record

Source: Tamdoma/tamdoma-framework#710
URL: https://github.com/Tamdoma/tamdoma-framework/issues/710

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Operator constraint: the most elegant fix that does not complicate the process (no extra phases, steps, files, operator work or stem growth) while making every page's sources its own office's records and reads.

Implement O1: assembly derives each page brief's section source from the page itself, with two small script changes. The sidecar source becomes the stem's reason (stem brief only); a page brief source is computed, never copied:
1. `plan-units.ts` writes `office` for every local route: its own `office`, else its landing's `offices[0].office`, else its parent's.
   ```ts
   const officeOf = (e: PlanEntry): string | undefined =>
     e.office ?? e.offices?.[0]?.office ?? (e.parent === undefined ? undefined : officeOf(entryOf(e.parent.route)));
   ```
2. `assemble-wireframes.ts` `pageSection` (line 149), with the page's `office` passed in `PageView`:
   ```ts
   const pageSource: Source =
     section.source_tier === 'client_fact'
       ? { kind: 'client_fact', ref: view.office === undefined ? section.source_name : section.source_name.replace(/^locations\/[^/]+\//, `locations/${view.office}/`) }
       : section.source_tier === 'default' ? { kind: 'default', ref: section.source_name }
       : (required[0]?.source ?? { kind: 'default', ref: section.id });
   ```

Contract (`kit/contracts.md`): §Route Facts, `office` is set on every local page (rule above). §Briefs, new paragraph: assembly derives a page brief section `source` from that page (consensus/rare/lock: the source of the section's first required topic on that page, else `{kind: default, ref: <section id>}`; client_fact: the sidecar ref with the `locations/<segment>/` replaced by the page's office; default unchanged). §Local Area: the sidecar writes `locations/<office>/geo-areas.md` literally. §Source Tiers `default`: a library section id, or in a page brief the section's own id.

Gate: no new check, since the wrong state can no longer be produced. Two acceptance edits in `resolve`: page-brief `default` may resolve to the section's own id; a stem-brief ref with `<office>` resolves once per office of the stem's pages.

Tests: `.claude/hooks/tests/ia-spine.test.ts` stage 6, add a two-office-one-stem hand set asserting every page brief section names only its own read and `locations/<own office>/`. Recorded Buffalo replays (`wf-c1`, `wf-c5a`, `wf-c5b`) may need recapture if they compare `route-facts.yaml` (unverified).

Risks: R1 a landing with several offices makes `offices[0]` arbitrary (`ia-plan.ts:349` allows it; occurrence unverified). R2 `hasRouteFacts` (`wireframe-scripts.ts:84`) keys on `office`, so a read-less landing would newly get a brief. R3 existing projects must rerun `plan-units.ts` (effect on finished units unverified).

Not in scope: O2 (split stems by office) and O3 (gate-only check), and the follow-ups in R4: `assemble-wireframes.ts:138` stamps the stem tier on every page topic; topic waivers match text across all reads (`verify-section-traceability.ts:175`); a sidecar `resolution_brief` can name one office; write-content Step 5b picks "the location it serves" in prose (`extract-unit-specs.md:762`) and should read the page's office from the same route-facts field.

Done when: Per `kit/contracts.md:200`, each page's `local-area` source is its own office's `locations/<office>/geo-areas.md`, and pooled consensus/rare sources do not name another office's read.

## Observation

Buffalo Exterminators wireframes (finalize 2026-11-18), 3 offices. The `service-location` sidecar's `local-area` section has `source_name: locations/buffalo-ny/geo-areas.md` (`_section-source-map/service-location.yaml:430-432`), and `service-location-bed-bugs.yaml:129-131` the same. All 88 service-location page briefs inherit it, including 42 Niagara Falls and Sanborn pages (e.g. `briefs/service-location-bed-bugs/bed-bugs/east-amherst-ny.yaml`: Sanborn text, Buffalo ref). In the `location` stem the Sanborn landing and its 5 geo pages take `local-area` from the Niagara Falls read (`location.yaml:79-83`, "service area around Niagara Falls"), and the Niagara Falls landing hero cites the Sanborn card. The traceability gate passed. The finalize log claims each page is sent to its own office record.

## Location

arch-create-wireframe finalize: `subroutines/finalize/pool-stems.md` (one sidecar per stem), `scripts/assemble-wireframes.ts` (~lines 149, 166 copy `section.source_name` to every page brief), `kit/contracts.md:200` §Local Area (`ref: locations/<office>/geo-areas.md`), `scripts/verify-section-traceability.ts`.

## Reproduction

1. Local site with 2+ offices whose city service pages share a stem.
2. Run finalize.
3. Read `local-area` source in a non-first office's page brief.
Frequency: every page of a multi-office stem except the first office's.

## Expected behavior

See the operator decision above.

## Urgency

Medium: a writer following the ref lists the wrong office's towns on Niagara Falls and Sanborn pages. Workaround: split stems by office (`base_stem`) or rely on the resolution text.

## Suspected cause

Agent view, supported: stems group pages by type, not office, and a sidecar section carries one `source_name`; assembly copies it to every page brief and never resolves the `<office>` placeholder per page. The gate checks that the ref resolves, not that it matches the page's office. Same pooling picks the first-listed read as a section's source across offices.
Files read: `.claude/skills/arch-create-wireframe/kit/contracts.md:196-204`, `subroutines/finalize/pool-stems.md:60-63`, `scripts/assemble-wireframes.ts` (grep), project sidecars and briefs. Installed copies (release 33ddfafc53), not the source.
Not inspected: the gate's AREA_SECTION_MISSING logic in full.
Related reports: #709 (place pages identical, same pooling mechanism, different defect), #703. Searched Tamdoma/tamdoma-framework all states "local-area geo-areas office", limit 6.

## Proposed, not decided: background (orchestrator and Fable 5.2 for Ivan Juras, 2026-11-18)

Added at the operator's request: a design review by the orchestrator (Opus 5.5) and a Fable 5.2 high-effort consult. Read from installed copies; the framework repo copy was reported identical for every cited file.

Root cause, refined:
- `scripts/assemble-wireframes.ts:149` copies the sidecar's one `source_tier` + `source_name` into every page brief section. The sidecar shape allows one source per section (`_shared/libraries/wireframe/wireframe.ts:92`, `kit/contracts.md:141-142`), picked by the model (`subroutines/finalize/pool-stems.md:63`).
- Per-topic sources are already page-own: `assemble-wireframes.ts:143` writes `${view.read}#${topic}`. Only the section-level `source` is wrong.
- Route facts do not carry every page's office: `plan-units.ts:76` copies `entry.office`, which the page plan sets only on town and geo pages; office-level city service pages and landing pages have none (landings hold `offices[]`, service pages `parent.route`).
- The gate checks existence only (`verify-section-traceability.ts:120-121,131-137,166`).
- Writer exposure: `sectionBriefs` drops section `source` (`wireframe.ts:363-366`), so unit specs never carry it; the wrong ref reaches write-content prep through `read-wireframes.ts` JSON (Step 5b).

Options:
- O1 Assembly derives each page brief's section source from the page itself. No new step, file or stem; the model picks less. Chosen.
- O2 Split stems by office. Triples sidecars and stem lists and still lets one read stand for many pages in a stem. This is the per-project workaround used on Buffalo Exterminators (12 to 17+ sidecars); O1 makes it unnecessary.
- O3 Gate-only check. One source per section cannot pass on a multi-office stem, so it forces O2 by hand.

Orchestrator view: agrees with O1. It removes the problem class at the single point where the wrong value is created, adds no step or file, and lets the per-office stem splits be dropped. R4's write-content item uses the same `office` field, so it is the natural follow-up rather than a new mechanism.

## Source: Tamdoma/tamdoma-framework#711

# Local IA and wireframes do not require a parent page to link all its lower-level pages, so service-in-town and other child pages can have no inbound link

Source: Tamdoma/tamdoma-framework#711
URL: https://github.com/Tamdoma/tamdoma-framework/issues/711

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Operator constraint: the child-link section is not hard-coded into every site. It is a process option the operator turns on per project and per case.

Design (O1, smallest):
1. Add one pattern row `child-links` to `arch-create-wireframe/libraries/section-patterns.md`. `service-area-map` means "Coverage area visualization" (`:35`) and is the wrong id. The purpose text carries the heading rule below.
2. The operator enables it per stem with `required_sections: [child-links]`. A split stem (`base_stem`) covers a subset of parent pages. No entry means no section. An operator-added section takes the pattern purpose as its brief (`assemble-wireframes.ts:131`), and `required_topics.child-links` shapes it per project (`kit/contracts.md:278-290`).
3. `carry-wireframe-briefs.ts` writes the links when a route's sections hold `child-links`: every page-plan entry whose `tree_parent` is that route, or the `tree_parent` when the page has no children. They go into `inputs.internal_links`, which is exempt from `CANONICAL_SOURCE_VIOLATION` (`extract-unit-specs.md:250`).
4. The writer renders them as the `child-listing` table (link, one-line description), which the build already parses (`dev-build-astro/scripts/extract-template-family.ts:439-444`).

No new check: the `nav-closure` build gate already fails any indexable built page not reachable from `/` (`canonical-data-sources.md:32`).

Heading rule (in the pattern purpose, keyed on `office_type`):
- The heading names what the children are. Areas: "Bed bug treatment in the towns around Buffalo". Non-area lists: "Pests we treat", "Industries we serve".
- PLB may name the office as the base. Do not say customers come to the office: in field service the technician goes to the customer.
- SAB must not imply a place to visit, e.g. "We also serve customers in these areas".
- A page with no children links its parent under a different heading.

Rejected, O2: a new `child-page-routes--<page-route-slug>` projection fed by the page plan plus a heading binding. It makes a dropped link impossible but touches compositions, the validator (`design-create-compositions/subroutines/finalize/composition-validator.md:301`) and the build.

### Step 3 source: `tree_parent`

The page plan cannot give the child list. By contract, `parent` is always a `gbp_landing_page` route plus an optional lock (`arch-create-ia/kit/contracts.md:278`). So `/cockroaches/alden-ny` has `parent.route: /` (project `page-plan.yaml:643-652`), while the IA tree puts it under `/cockroaches` (`ia/buffalo-exterminators.md:96-99`). The contract already says link parents come from the IA tree (`contracts.md:92`). Read as written, step 3 would give `/cockroaches` and `/bed-bugs` no children.

Simplest fix: arch-create-ia writes `tree_parent: <route>` on every non-root page-plan entry, copied from the tree it already builds, and `check-page-plan` confirms it matches the tree. `parent` keeps its current meaning (link up to the landing page's lock). Step 3 then reads `tree_parent` instead of `parent.route`. A script reads one field, the IA markdown is never parsed, and the two meanings of "parent" stay apart.

Done when: Each parent page in the IA hierarchy ends, just before the footer, with a section linking every child page; children come from the IA page plan; a check confirms every non-nav page has an inbound link from its parent.

## Observation

Buffalo Exterminators (2026-11-18): `navigation.md` says service pages link their city service and pest-in-town pages and geo pages link their pest-in-town pages, but no wireframe section or brief carries those links. QA found only `services-grid` lines ("a link to its page"), the `/locations` brief and the commercial hub brief mention links. The 52 pest-in-town pages (e.g. `/bed-bugs/amherst-ny`) are in no primary or footer nav and could ship with no inbound link. write-content service units only say "Minimum 2 internal links per page" (`write-content/subroutines/units/service-page.md:258-262`).

Operator rule (2026-11-18), asked to be seeded: every lower-level page in the IA hierarchy is linked from its higher-tier page, in the last section before the footer of that page. Example: the bed bug pest-in-town pages of an office are linked from that office's bed bug service page (for Buffalo, `/bed-bugs`; for Sanborn, `/bed-bugs/sanborn-ny`). The operator wants this to be part of the local-website framework.

## Location

arch-create-ia (`navigation.md` intro is prose only), arch-create-wireframe section patterns and pool-stems (no child-links section), write-content `internal_links` (`extract-unit-specs.md:399,513,627`, `has_child_pages` at `:715`).

## Reproduction

1. Local site with child pages under service or office pages (service-in-town, geo, facility pages).
2. Run IA, wireframing, write-content prep.
3. Look for a section or link list on the parent page that names every child.
Frequency: every parent page with children outside the nav.

## Expected behavior

See the operator decision above.

## Urgency

High for local SEO: unlinked pages are hard to discover and crawl. Workaround: the operator adds a link section by hand per stem.

## Suspected cause

Agent view, supported: no contract maps IA parent-child relations into a wireframe section or writer input; `internal_links` is a minimum count, not a full child list; `has_child_pages` is a boolean without the list. Service-in-town pages are operator-added (#703), so no plan step links them.
Files read: `.claude/skills/write-content/subroutines/units/service-page.md:255-262`, `write-content/subroutines/prep/extract-unit-specs.md` (grep internal_links, has_child_pages), `arch-create-wireframe/libraries/section-patterns.md` (grep), project `ia/navigation.md`. Installed copies (release 33ddfafc53).
Not inspected: map-unit-types.ts, how `internal_links_map` is built.
Related reports: #703, #294 (closed; satellite hub pages not linking children, satellite lane only). Searched Tamdoma/tamdoma-framework all states "child pages links section", "internal links lower level", limit 6.

## Proposed, not decided: background (orchestrator and Fable 5.2 for Ivan Juras, 2026-11-18)

Ownership:
- Section existence and position: wireframing, switched on by the operator in `W/overrides.yaml`. Wireframes own section ids and order (`write-content/subroutines/prep/extract-unit-specs.md:225`). A `required_sections` entry is already appended after every other section (`arch-create-wireframe/scripts/assemble-wireframes.ts:162-173`), so it lands last before the footer.
- Link list: the IA page plan (`parent`), written by script. Today no projection does this. All four `dataSource` projections read only `_navigation-spec.json` (`.claude/docs/canonical-data-sources.md:37-42`), and a project's `navigation.md` may omit child pages (here, all 52 pest-in-town pages). `write-content/scripts/carry-wireframe-briefs.ts:53-61,98` already reads the page plan's `parent` for the child-to-parent link.
- Heading and intro: the writer, from the section brief.

Interim in this project: the section uses library id `service-area-map`, because a default section and override keys must be library ids (`verify-section-traceability.ts:125`, `kit/contracts.md:292`). Its brief says the links are the page's `inputs.internal_links` and that it is not the canonical service-area grid (`comp-section-service-area-grid` reads navigation data, `design-create-compositions/kit/contracts.md:369`). Until step 3 exists, write-content prep adds the child links by hand.

Unverified: that compositions bind the writer's table to the `child-listing` role end to end.

## Source: Tamdoma/tamdoma-framework#719

# write-content prep allocates one local fact per geo page and two per pest-in-town page, leaving most facts/local.md entries unused and some on the wrong pest

Source: Tamdoma/tamdoma-framework#719
URL: https://github.com/Tamdoma/tamdoma-framework/issues/719

Origin repo: Tamdoma/buffalo-exterminators

Unverified intake.

## Operator decision (Ivan Juras, 2026-11-19)

Place pages are clearly different and about their own area, using that area's own facts, none shared with siblings.

## Observation

write-content prep gives each place page almost no own-area material even when the local facts file holds plenty. Buffalo Exterminators prep (2026-11-19), 131 specs:
- Each geo page (`location-page`, e.g. `/locations/buffalo-ny/alden`) got 1 research fact. `facts/local.md` holds 8 entries for Alden; 7 sit unused.
- Each pest-in-town page (`service-page`, e.g. `/cockroaches/hamburg-ny`) got 2.
- Picked facts are often trivia (Hamburg's 1812 founding, a Ford plant, Woodlawn Beach) rather than material a reader in that town would recognize as about their home or pest problem.
- Six units ran out and carry only folder text (office address) as their local fact: rats-sanborn-ny, fleas-sanborn-ny, flies-sanborn-ny, ticks, ticks-niagara-falls-ny, ticks-sanborn-ny.
- Some facts land on the wrong pest page: rat facts on flea, fly and mosquito pages (`fleas.yaml`, `fleas-niagara-falls-ny.yaml`, `flies*.yaml`, `mosquitoes.yaml`), a Lyme/tick fact on `mosquitoes-sanborn-ny.yaml`.

With the same section briefs across siblings (#709), the place pages will read as near-duplicates, which the client's `goals/location-pages.md` forbids.

## Location

`write-content/scripts/allocate-area-facts.ts:41-42` (prep Step 5b): `wanted = perPlace ? covered.length : 2`, so a `location-page` gets one entry per place it covers (one place, one fact) and every other unit gets 2. Scoring (`:45-50`) prefers new places and types; it does not match an entry's subject to the unit's service.

## Reproduction

Run write-content prep for a local site whose `facts/local.md` has several entries per place. Count `inputs.area_facts` per place spec. Log: `.spec/workspaces/website/logs/writing/write-content/2026-11-19-buffalo-content-writing-prep-2.md` (R2).

## Expected behavior

See the operator decision above.

## Urgency

High for local sites with geo and pest-in-town pages: about 76 Buffalo Exterminators pages would ship with one or two thin local facts. Workaround: none inside prep; facts would have to be added by hand.

## Suspected cause

Agent view, supported by `allocate-area-facts.ts:36-75`: the per-unit quota is fixed (1 per place for location pages, 2 otherwise) instead of following what the place has, and selection ignores the unit's service, so pest-specific pages get unrelated facts. Installed copy at release 33ddfafc, not the upstream source.

Related reports: Tamdoma/tamdoma-framework#709 (same briefs across sibling place pages), #710 (wrong office local-area source). Searched "allocate-area-facts" and "area facts one per", state all, limit 8: none covering.

## Source: operator door message 2026-11-19

Door start message (2026-11-19, A's terminal t1xr, chart-issues arguments), verbatim:

I just pulled another series of issues. You will use 3 consultants: Slot B will be Claude Fable 5.2 on medium effort. Slot C will be AGY with Neon on high effort. And slot D will be Pi with Muse Wonderful 1.0 on high effort, which is default. Most of these issues are coming from the netreachconsulting herdr session, buffalo-exterminators space. We were fixing the problems directly in there today (me together with the m-buffalo-exterminators tab agent). So, if you need any clarifications, you can always ask that agent over there. You have my full permission. Some of these decisions have already been made. I need you to think about these problems  systemically From a systems thinking perspective, tell the consultants to do that as well. We need to fix things on a systemic level. For lifecycle implementation, use Opus 5.5 high effort as slot A. When you are done with one chart, give it to the w-framework agent so it can fire akrogon next. Full autopilot mode, including the signposts.

Mid-turn message (2026-11-19, same terminal), verbatim:

I'm going to sleep. You and the watcher agent have full autonomy over night. Don't let anything stop you from charting, implementing, and merging the issues. I should not be involved in this at all. You have my full permissions to do whatever is needed.

## Source: operator message 2026-11-19 (late, A's terminal t1xr)

Verbatim:

I forgot to add, if you find holes in my decisions, you can fight it and come up with better solutions. Thanks, good night!

## Agent findings

- Seed decision sections: account check run 2026-11-19 after pull 2026-11-19T01:05:22Z; author and every body editor `ivanjuras`, permission `admin`; no body edit at or after the pull time.
- Buffalo live evidence for fresh A (read 2026-11-19, old A): local writer-brief § 4 town-page rules (`inputs.serving_office`, `inputs.pest_town_facts`, swap test) in the uncommitted patch at `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/write-content/libraries/writer-brief.md`; prep logs `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/workspaces/website/logs/writing/write-content/2026-11-19-buffalo-content-writing-prep-3.md` and `-prep-4.md` "## Decisions": point 2 child-page links (#711) as `internal_links` tagged `section: service-area-map`, point 4 own-area facts (no research id on two specs), point 6 pest-filtered area facts, point 13 keep negative area facts.
- From writer-follows-spec (A, 2026-11-19): that chart makes `inputs.phone` the page's phone field (prep writes it on custom-page units from `business/info.md`; core-contact reads it). Which office's phone a page shows belongs to #710's per-route office. Set the value there, keep the field. Buffalo carries the office phone and the form promise as `inputs.conversion.{phone,form_promise}` (`unit-specs/alden-ny.yaml:78-80`).
- From writer-follows-spec (A, 2026-11-19): that chart adds `inputs.sibling_place: {place, office, parent_route}`, written by `carry-wireframe-briefs.ts` for page-plan `geo_area` and `city_service` entries, and a writer-brief § 4 town-page rule keyed on it (seed #722 decision 5). Contracts for this chart: #710's per-route office and #711's `tree_parent` may become the field's sources without changing its shape; #709 and #719 give town pages more own material. #722 items for this chart, as findings only: U6 `pest_town_facts` (service-by-place rows; no framework producer today, Buffalo-only), U7 per-sibling section sets (#709). The office phone list is `inputs.offices` (from `facts/gbp-profiles.yaml`), not `inputs.phone`; this replaces the earlier note above.
