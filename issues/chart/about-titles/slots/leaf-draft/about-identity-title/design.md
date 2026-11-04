# Design: about-identity-title

## Binding decisions, verbatim

From issues/chart/about-titles/forks/title-source.md, "Reopened round 2026-11-03", Taken:

Taken (reopened Q1), A's pick under autopilot 2026-11-03, A and C agree, B dissents: each of the 20 records in `.claude/skills/arch-define-entity/data/editorial-identities.json` gains one hand-written `about_title`; the persona's editorial_identity carries it (persona schema field added); generate-sitemap sets the about page's `display_title` from it, with `titleize(slug)` kept only for personas recorded before the field (C); uniqueness within a network follows the existing identity spread (network-plan identity fit refusal, reserve, blacklist, retry); a catalog check refuses duplicate or formulaic titles (`About <name>`, bare "About", "About Us", "Our Story"). Frozen plans keep recorded titles. The fixture network's one recorded about page (sites/site-3/04-content/pages/our-story.md) is re-recorded by one fresh write-satellite-batch session under an operator grant, because its brief title changes.
Reason: the identity is the about page's subject and is already allocated once per site per network; no new draw, no recurring paid step.
Stated cost (B R1, corrected claim): two 10-site networks of one client draw overlapping identities (about 5 of 10 expected under uniform draws), so they share about half their about titles, as they already share those identities' site_reason, research_method and voice text.
Rejected: B's per-network authored titles in the research session; researched pool (failed proof 2026-11-03); wider slug pool; formulas.

From the same file, "Corrections after leaf review 2026-11-03":

Recorded as A's autopilot record of one pick's corrections; C holds all, B holds K2-K3, K5-K8 and corrected K1 and K4 as below.
- K1 (A,B,C) The fixture has four about pages (site-1 awards-and-recognition, site-2 licensed-bonded-and-insured, site-3 our-story, site-4 licenses-certifications-and-insurance), not one. No spine check compares recorded titles with the sitemap, so stale recordings would pass silently; no capture command exists for the fixture's 04-content or 07-build. The product leaf diffs regenerated briefs and chrome inputs with the recorded ones to list every model output whose input changed, re-records exactly those (one batch session per changed site), re-renders changed 07-build with the real renderer, refreshes homepage-chain/seed per seed/PROVENANCE.md and recaptures changed contrast evidence. Never hand-patched. Correction (B): the fixture-network weave recorder is machinery (standing design), so a prerequisite leaf `fixture-weave-recorder` delivers it; record-satellite-write-stage.ts is bound to the Summit fixture (:49-52).
- K2 (A,B,C) prepare-briefs projects the existing writer-facing identity fields explicitly; `about_title` is not copied; the about brief takes its title from `display_title`; page-brief schema unchanged.
- K3 (A,B,C) The leaf owns site-draws preview so it reads the same identity allocation as the committed persona, no new PRNG draw.
- K4 (A,B,C) `about_title` optional in persona.schema.json, no version change, so kept 1.1.0 personas validate. Correction (B): 1.0.0 peer personas do not validate against the 1.1.0 schema and are read as PeerPersona without editorial_identity (network-plan.ts:236-241); they keep the titleized slug.
- K5 (A,B,C) criterion includes the dilutor-eligibility pages hash staying current on a recorded-plan replan.
- K6 (A,B,C) catalog normalization: lowercase, trim, collapse whitespace, drop punctuation.
- K7 (A,B,C) consumers add link-allocator.ts:174, :287.
- K8 (A,B,C) grant slots/grant-draft-2.md replaces the research grant (1 of 3 used, rest retired), operator approval pending.

From issues/chart/about-titles/CHART.md, operator approval of slots/grant-draft-2.md, door pane t5, 2026-11-03, verbatim: "approved. Do it. The lifecycle needs to run Claude models that are actually being used in the framework for testing."
Meaning for this leaf: every recorded session uses the model and effort the framework pins for the worker skill (write-satellite-batch SKILL.md front matter, today claude-sonnet-5-5 high), read at run time through readPinnedTier and the batch slot pool group (satellite-replay-consumer.ts:237-268), never a hard-coded or substitute model; the recording meta names the model.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
Interpretation for this leaf: the catalog and every planning stage are deterministic and run real; the recorded model stages whose inputs change (the four fixture about units, any brief carrying the title, model-written chrome) are found by a brief and chrome diff and re-recorded once each through the prerequisite recorder under the grant, then every consumer runs real over the recordings; the catalog check is the writer/checker agreement for the hand-written titles.

## Leaf architecture

- Owned: editorial-identities.json (`about_title` per record), .claude/skills/arch-define-entity/data/persona.schema.json (optional field) and scripts/generate-persona.ts, .claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts (about display_title), .claude/skills/_shared/scripts/site-draws.ts (preview identity), .claude/skills/write-satellite-content/scripts/prepare-briefs.ts (identity projection), the catalog check, fixture-network re-recordings and re-rendered 07-build, homepage-chain/seed refresh and changed contrast evidence, tests.
- Reused: network-plan identity allocation (fit refusal, reserve, blacklist, retry), the fixture-weave-recorder, dev-render-satellite site-dist.ts, `chain-evidence:capture`, schema-mapper, renderer title consumers.
- State altered: persona editorial_identity gains an optional field; about display_title in new plans. Consumers: network-plan drift check and snapshot titles, dilutor-contract pages hash (:151-161), link-allocator.ts:174 exact-match anchor copy only (:171-173 branded, naked and partial-match unchanged; :287 is an error subject) (A,B), site-draws preview, prepare-briefs, schema-mapper, site-package-render.
- Open for the plan: whether thank_you and contact share the titleize cap (scope check only).
