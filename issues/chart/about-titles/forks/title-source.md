# About title source (#537)

## Question

Q1. Where does an about page's display title come from, so titles stop repeating across one network?

### Carries

- Lesson: learnings/LESSONS.md 2026-10-24: seeded draws read pool files by geography key; staging pool bytes drifts sibling redraws.
- Lock: frozen plans keep recorded values (network-plan.ts snapshot titles, drift check).

## Findings

- `about` is not a record kind (.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:199); `display_title` falls back to `titleize(rawSlug)` (:216-218, :658-666); the slug draw guards only per-site count (:599-611) (A,B,C).
- build-pools refuses a pool smaller than its need (POOL_COUNT_INSUFFICIENT, .claude/skills/arch-discover-providers/scripts/build-pools.ts:1079-1083); need is the per-site maximum, not a network sum (:318) (B); pool-smell checks phrases inside a pool only (.claude/skills/_shared/scripts/pool-smell.ts:117-158).
- Pool observations in the fixture network are a live research recording replayed into the real pool build (test/fixture-network/README.md:44-46, :58): a new title group changes a recorded model-facing input, so one fresh research capture is needed under an operator grant (A,B,C).
- Tier: better-than-training.

## Taken

A's pick (autopilot, 2026-11-03), A, B and C agree: the pool session gains an about-title group whose need is the network's site count; build-pools refuses too few usable titles; generate-sitemap draws a distinct title per site into `display_title` from that group (uniqueness enforced on allocated titles, B); slugs keep their pool; frozen plans keep recorded titles. The fixture network's pool-observations recording is re-captured once under an operator-approved grant.
Rejected: a wider slug pool (titles stay slug-shaped); site numbers or `About <name>` (another formula); a static framework list (every network of one client would share it).
Final-shape check 2026-11-03: B and C hold; C adds that allocation must be network-scoped, because generate-sitemap draws per site (generate-sitemap.ts:599-611); the leaf names where the network allocation lives (one allocator over all sites, or a network-level refusal of duplicates).
Dissent: none.

## Proof 2026-11-03 (charting, under the approved grant, session 1 of 3)

- Command: one Claude Code subagent session (operator's login, model sonnet) running WebSearch with the proposed template: `plumbing about page title`, `plumbing Tucson AZ about us`, `plumbing Albuquerque NM about us` (fixture network: plumbing, Tucson and Albuquerque).
- Result: 9 distinct titles with URLs; 3 from real businesses or directories ("about us" mrrooter.com/tucson/about-us, "meet the team" mrrooter.com/albuquerque/about-us/meet-the-team, "About Plumber of Tucson" a chamber directory profile); 6 from demo or template sites (vercel, pages.dev, bootsnipp, github.io). WebFetch confirmation of the real pages returned HTTP 403. No search failed.
- Finding: the template cannot yield 10 distinct sourced titles from real businesses for a 10-site network; real about pages mostly read "About Us" or "About <Name>", so research reproduces the formula #537 reports.
- Cleanup: none (no files written; output discarded). Limits: one niche, one template wording.
- Consequence: the Taken pick fails its proof; Q1 reopens (A, 2026-11-03).

## Reopened round 2026-11-03

Blind notes: slots/title-source-{A,B,C}.md; merged: slots/title-source-merged.md; rebuttals: slots/title-source-rebuttal-{B,C}.md.

Taken (reopened Q1), A's pick under autopilot 2026-11-03, A and C agree, B dissents: each of the 20 records in `.claude/skills/arch-define-entity/data/editorial-identities.json` gains one hand-written `about_title`; the persona's editorial_identity carries it (persona schema field added); generate-sitemap sets the about page's `display_title` from it, with `titleize(slug)` kept only for personas recorded before the field (C); uniqueness within a network follows the existing identity spread (network-plan identity fit refusal, reserve, blacklist, retry); a catalog check refuses duplicate or formulaic titles (`About <name>`, bare "About", "About Us", "Our Story"). Frozen plans keep recorded titles. The fixture network's one recorded about page (sites/site-3/04-content/pages/our-story.md) is re-recorded by one fresh write-satellite-batch session under an operator grant, because its brief title changes.
Reason: the identity is the about page's subject and is already allocated once per site per network; no new draw, no recurring paid step.
Stated cost (B R1, corrected claim): two 10-site networks of one client draw overlapping identities (about 5 of 10 expected under uniform draws), so they share about half their about titles, as they already share those identities' site_reason, research_method and voice text.
Rejected: B's per-network authored titles in the research session (removes cross-network repeats but adds a paid generation, a persisted allocation and a research re-record for every model-facing change); researched pool (failed proof); wider slug pool; formulas.
Dissent: B prefers per-network authorship and accepts its cost (slots/title-source-rebuttal-B.md R1-R2).
pick against: B's recommendation (recorded in CHART.md Autopilot).

## Corrections after leaf review 2026-11-03 (final shape slots/final-shape.md, checks slots/final-check-{B,C}.md)

Recorded as A's autopilot record of one pick's corrections; C holds all, B holds K2-K3, K5-K8 and corrected K1 and K4 as below.
- K1 (A,B,C) The fixture has four about pages (site-1 awards-and-recognition, site-2 licensed-bonded-and-insured, site-3 our-story, site-4 licenses-certifications-and-insurance), not one. No spine check compares recorded titles with the sitemap, so stale recordings would pass silently; no capture command exists for the fixture's 04-content or 07-build. The product leaf diffs regenerated briefs and chrome inputs with the recorded ones to list every model output whose input changed, re-records exactly those (one batch session per changed site), re-renders changed 07-build with the real renderer, refreshes homepage-chain/seed per seed/PROVENANCE.md and recaptures changed contrast evidence. Never hand-patched. Correction (B): the fixture-network weave recorder is machinery (standing design), so a prerequisite leaf `fixture-weave-recorder` delivers it; record-satellite-write-stage.ts is bound to the Summit fixture (:49-52).
- K2 (A,B,C) prepare-briefs projects the existing writer-facing identity fields explicitly; `about_title` is not copied; the about brief takes its title from `display_title`; page-brief schema unchanged.
- K3 (A,B,C) The leaf owns site-draws preview so it reads the same identity allocation as the committed persona, no new PRNG draw.
- K4 (A,B,C) `about_title` optional in persona.schema.json, no version change, so kept 1.1.0 personas validate. Correction (B): 1.0.0 peer personas do not validate against the 1.1.0 schema and are read as PeerPersona without editorial_identity (network-plan.ts:236-241); they keep the titleized slug.
- K5 (A,B,C) criterion includes the dilutor-eligibility pages hash staying current on a recorded-plan replan.
- K6 (A,B,C) catalog normalization: lowercase, trim, collapse whitespace, drop punctuation.
- K7 (A,B,C) consumers add link-allocator.ts:174, :287.
- K8 (A,B,C) grant slots/grant-draft-2.md replaces the research grant (1 of 3 used, rest retired), operator approval pending.

## Proof 2026-11-03: recorder launch (grant-draft-2, session 1 of 9)

- command: `bun .claude/workflow/scripts/record-satellite-write-stage.ts` in a throwaway worktree at framework 5ff37838c650bed1257a1637a94d8adc407ed889, claude 2.1.317
- identity: operator's local Claude Code login; pin read at run time: claude-sonnet-5-5, effort high (write-satellite-batch SKILL.md)
- result: exit 1 after 139 s. The batch session 05f5db49-9dca-4282-960e-ccc02c708838 completed ($0.45). Then the content-verify gate refused: `VERIFY_COPY_VERDICT_MISSING: 00-network/copy-verdict.json (first judgment)`. Since network-copy-review (2026-10-26), verify needs a copy-verdict judgment, which is session work in the content-verify phase (write-satellite-content subroutines/phases/verify.md:39, :49, :74-88). The recorder has no judgment step, so it cannot record at HEAD.
- cleanup: the recorder removed its scratch root and trust keys (absence checks printed ok); throwaway worktree removed, absent; log kept at slots/proof-2026-11-03-write-stage.log.
- limits: proves login, run-time pin read, batch-session dispatch and cleanup. Does not prove finalize/verify acceptance or the copy judgment session.
- consequence: (A) the fixture-weave-recorder leaf owns the content-verify copy cycle (judgment session at the write-satellite-content pin, and the bounded repair and recheck rounds the cycle routes) before its verify gate. The judgment and repair sessions are covered operations the approved grant does not name, so slots/grant-draft-3.md asks for them. The Summit recorder being broken at HEAD is a separate defect, outside this chart.
