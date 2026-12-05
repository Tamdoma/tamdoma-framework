# Intake: satellite-content-gaps

## Scope

Third chart of the 2026-12-03 door session (Full autopilot), split from the shared opening map in issues/chart/walk-exits/slots/map-merged.md (A's resolution in walk-exits/CHART.md `## Map`). Destination repo: framework. Reports #1004, #1006, #1007.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1004
- GitHub: Tamdoma/tamdoma-framework#1006
- GitHub: Tamdoma/tamdoma-framework#1007
- Operator: 2026-12-03 chart-issues door message (switch-on)

## Source: operator 2026-12-03 chart-issues door message


I just pulled a new set of issues. Consolidate all of them and turn them into charts. use slot b (claude fable 5.2 medium effort), and slot c consultant (agy neon high) to discuss. Full autopilot mode. Simplicity, clarity, elegance. No stacking code on top of code. If the system can be simplified, rather remove redundant parts without impacting the functionality. Think about problems from the systems perspective. Full autopilot mode.

## Source: Tamdoma/tamdoma-framework#1004

# Satellite thank-you briefs ask the page to "confirm the message arrived", which the thank_you page-kind rule forbids

Source: Tamdoma/tamdoma-framework#1004
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1004

Origin repo: MDConsultingNY/360wellness-v2

Unverified intake.

## Observation

On network `360wellness-houma-la-2026-12` (blueprint `satellite-network-v2`, 5 sites), every site's thank-you writer brief carries a `direction.section_intents` entry asking the page to confirm the visitor's message arrived or was received:

- `seo/satellite-network/360wellness-houma-la-2026-12/site-1/04-content/briefs/thank-you.json:695` "confirm the message arrived and what happens to it"
- `site-2/04-content/briefs/thank-you.json:647` "confirm the message was received"
- `site-3/04-content/briefs/thank-you.json:662` "confirm the message arrived"
- `site-4/04-content/briefs/thank-you.json:563` "confirm the report or question was received"
- `site-5/04-content/briefs/thank-you.json:735` "confirm the question was received"

The same entries sit in each site's `04-content/editorial-direction.json` (site-1:35, site-2:35, site-3:41, site-4:42, site-5:40), from which the briefs copy them.

The writer subroutine forbids exactly that. `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md:22`: "The page's body, headings and meta description say nothing about whether a message is sent, delivered, stored, read or answered ... never claim receipt." Its Validation (line 31) repeats it. The satellite contact forms do not deliver messages, so a receipt claim would be false.

The content reviewer (write-review-copy) flagged the conflict in `.spec/workspaces/seo/logs/writing/write-review-copy/2026-12-01-content-review-360wellness-houma-la-2026-12.md:129`: "The thank_you briefs' direction.section_intents ask the page to "confirm the message arrived/was received". That conflicts with page-kind-thank_you.md, which forbids any receipt claim. The page-kind rule was followed. The editorial-direction source should drop that intent." The rendered reviewers (test-rendered-satellite-batch) raised the same conflict. The shipped bodies followed the page-kind rule, so no false receipt claim reached the pages on this run.

## Location

- `.claude/skills/write-satellite-content/subroutines/phases/prep.md:38` (prep writes `editorial-direction.json`, including `section_intents` per page kind)
- `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts` (direction check)
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md:20-22,31`
- Lanes: write-satellite-content / write-satellite-batch (prep and page writing), write-review-copy and test-rendered-satellite-batch (review).

## Reproduction

1. Run `satellite-network-v2` content prep for a network whose sitemaps include a `thank_you` page.
2. Grep each site's `04-content/editorial-direction.json` and `04-content/briefs/thank-you.json` for "arrived" or "received".

Seen on all 5 sites of one network. Other networks not checked.

## Expected behavior

The thank-you brief's direction and the thank_you page-kind rule agree, so the writer never gets an intent it must refuse and reviewers do not flag a conflict on every site.

## Urgency

Low to medium. No false claim shipped here because writers followed the page-kind rule, but each writer gets a contradictory brief. `page-kind-thank_you.md:20` says "`direction` wins over `editorial_identity`", so a writer weighting direction higher could write a false receipt claim. Every review round also spends findings on this. Workaround: reviewers and writers follow the page-kind rule.

## Suspected cause

Agent's view. Prep (`prep.md:38`) lets the session author `section_intents` freely per page kind ("this site's own editorial moves chosen from its purpose and evidence") with no statement that a thank-you intent may not claim the message arrived, was received or what happens to it. "Confirm receipt" is the default move a writer picks for a thank-you page, so all 5 sites chose it. Contributing: `check-editorial-direction.ts` checks shape and cross-site repetition of `section_intents` (lines 69, 158-163) and nothing about content, so the intent passes into every brief via `page-brief.ts` unchecked.

Files read: `page-kind-thank_you.md`, `prep.md:38-40`, grep of `check-editorial-direction.ts` and `editorial-direction.ts`, the five briefs and editorial-direction files, the write-review-copy log above. All `.claude/` paths are the installed framework copy in the consumer repo (last framework commit touching the skill there: 5d65948c8d5546f6228f3e3e1801d32a828e52db), not the destination source.

Not inspected: `page-brief.ts` and `prepare-briefs.ts` in full, the rendered-review logs' exact wording, other networks. Evidence that a prep rule or check already excludes receipt intents would disprove this.

Related reports: Tamdoma/tamdoma-framework#549 (closed; contact and thank-you pages telling readers the form sends nothing, the opposite direction of the same receipt topic), Tamdoma/tamdoma-framework#440 (closed; contact pages saying there is no form). Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-11-30` (limit 50), "thank-you receipt", "thank_you section_intents", "editorial-direction thank" (limit 10 each).

## Source: Tamdoma/tamdoma-framework#1006

# Satellite About pages state a drawn research_method the site never uses ("collects published price ranges" with no prices, "documented complaints" with none cited)

Source: Tamdoma/tamdoma-framework#1006
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1006

Origin repo: MDConsultingNY/360wellness-v2

Unverified intake.

## Observation

At network-plan, each satellite site's `research_method` comes from an editorial identity drawn from `.claude/skills/arch-define-entity/data/editorial-identities.json`, which has 20 entries. `write-satellite-content/subroutines/targeted/page-kind-about.md` (lines 11 and 19) has the About page state that method. The draw does not check what the site's pages actually do.

Two sites on network `360wellness-houma-la-2026-12` (2026-12-02) published a method they never use:
- **site-5 (`ed-06`):** "Collects published price ranges and official fee schedules, then reconstructs realistic totals." The About page and its meta description promised published price ranges, but no site-5 page shows a price.
- **site-4 (`ed-15`):** "Works backward from documented complaints and failure reports to the earliest detectable sign." No site-4 page cites a complaint or failure report.

content-verify and the rendered review both passed. The operator had both claims removed in a copy-review round. The review then noted that site-4's `04-content/editorial-direction.json` and several briefs still carry "documented complaints", so a later rewrite of site-4 would put the claim back.

## Location

satellite-network-v2, network-plan (editorial identity draw), then write-satellite-content prep (editorial direction and briefs), then the About page. Files: `.claude/skills/arch-define-entity/data/editorial-identities.json`, `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md`, `.claude/skills/write-satellite-content/kit/quickref.md:34`.

## Reproduction

Plan a network in which a site draws a price-based or complaint-based identity while the network's citations hold no prices or complaint reports. Then read that site's About page. Not run on another network.

## Expected behavior

The About page claims only a research method that the site's own pages carry out, or the identity draw only picks methods the network's citations and topic facts can support.

## Urgency

The About page tells readers how the site works, and that statement is false. Today the only fix is a manual copy-review edit on each site, and upstream briefs undo it on the next rewrite.

## Suspected cause

- **Hypothesis (agent's view):** the identity draw does not consult the citations or pools. The drawn method flows into editorial direction and briefs, and no gate compares a stated method with the site's pages.
- **Files read:** `page-kind-about.md`, `quickref.md:34`, `site-4/01-persona/persona.json` and `site-5/01-persona/persona.json` (`research_method`), and the r2 copy-review log.
- **Not inspected:** the draw code in arch-plan-satellite-network.
- **Related reports:**
  - #732: identities repeat across networks, which is a different defect.
  - #464: pages narrate the writer's method, which is a different defect.
  - #325: the identity pool's tool framing.

  Searched with "research_method", "editorial identity about page", "editorial-identities price" and "about page claims method not used", all states.

## Source: Tamdoma/tamdoma-framework#1007

# Satellite content-verify checks copy repeats only across sites, so one site ships the same heading or opening frame on many of its own pages

Source: Tamdoma/tamdoma-framework#1007
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1007

Origin repo: MDConsultingNY/360wellness-v2

Unverified intake.

## Observation

On network `360wellness-houma-la-2026-12` (satellite-network-v2, 5 sites, 2026-12-01/02), every gate passed through network-human-gate. Yet single sites repeated one heading or opening frame across many of their own pages:

- **site-5:** about 23 of 32 pages opened "Patients in Houma, Louisiana and the surrounding Terrebonne area ask ...". It also used "The question patients ask next" on 15 pages and "The follow-up question" on 7.
- **site-1:** "Questions to put to your technician" on 8 pages.
- **site-4:** its 5 provider profiles shared 6 H2 headings ("Strengths and cautions", "Local reference", ...).
- **site-2:** "When waiting is the safer choice" on 7 pages and "Who this suits and who it does not" on 4.
- **site-3:** "Our recommendation" on 3 pages, plus 9 other shared H2s.

The operator saw this at the human gate. It took three scoped write-review-copy rounds to clear, and the last round alone renamed 51 headings on 35 pages. During content-verify, the judge explicitly left these repeats alone as "within-site voice".

## Location

`.claude/skills/write-satellite-content/subroutines/phases/verify.md`: lines 35, 53 and 58 judge cross-site copy only, and the mechanical floor emits only `cross_site_*`, `meta_description_repeat`, `chrome_copy_repeat` and `home_display_repeat` findings.

## Reproduction

Run any multi-page satellite site through content-verify. Then count H2 headings and opening sentences repeated within one site, for example with `grep -h '^## ' site-N/04-content/bodies/*.body.md | sort | uniq -c | sort -rn`. Seen on all 5 sites of this network.

## Expected behavior

content-verify reports repeated headings and opening frames within one site, as it already does across sites, before network-human-gate.

## Urgency

A site that reuses the same frame on most of its pages reads as template-made, and that is a footprint for a satellite network. The workaround is extra review rounds that the operator has to ask for.

## Suspected cause

- **Hypothesis (agent's view):** `00-network/copy-evidence.json` already records each page's `headings` and `opening_paragraph` (verify.md:49), but the floor and the judgment only compare across sites.
- **Files read:** `verify.md` lines 35–72.
- **Related reports:**
  - #729 (closed) added a `repeated-passage` check, but only for the write-content website lane.
  - #504 (closed): archetype templates shared across sites.
  - #187 (closed): repeated sibling blocks in write-content.

  Searched with "within-site heading repeat", "sibling repetition satellite" and "advance-phase nested review", all states.

## Agent findings

- Shared map (walk-exits/slots/map-A.md, map-B.md, map-C.md, merged in map-merged.md, rebuttals map-rebuttal-B.md and map-rebuttal-C.md). Loop L1 (A,B,C): a free producer meets a fixed downstream rule, the writer obeys, reviewers flag every site, and the stored upstream file restores the defect on rewrite. #1004 and #1006 sit in it. Cut at the producer (signpost 1a). Balancing loop B1 (B): each report adds a check and the checks then block valid work, so only #1007 may add a finding.
- #1006 (A,B,C): rewrite the evidence-promising `research_method` texts in editorial-identities.json in place. All 20 ids stay, and deployed personas are snapshot-kept (network-plan.ts:1104-1106, "pool or naming-rule edits cannot move a deployed persona"). The set is six (A,B: ed-03, 06, 08, 15, 16, 19) or seven, adding ed-11 "sample agreements and terms" (C). Carried: the set is chosen by a rule, not a count (B R5).
- #1004 (map D4): A proposed a precedence line (page-kind rules outrank direction). B and C: thank_you takes no free `section_intents`, prep.md stops asking for them, page-brief.ts:157 stops requiring them, and a stored legacy entry is ignored. Carried: #1004 drops free thank_you intents (B,C over A).
- #1007 (map D5): A widens the judge rule to within-site framing with repeated groups as evidence only. B adds a deterministic floor flagging a heading or opening carried by three or more pages of one site, routed to the paragraphs repair lane. C combines a floor and a widened judge, with provider profiles exempt by page kind. Carried: floor vs judge is open (B R3, C R4 vs A D5), with no exemption by page kind (B R4).
