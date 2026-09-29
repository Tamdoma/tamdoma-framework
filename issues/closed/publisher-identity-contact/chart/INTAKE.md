# Intake: publisher-identity-contact

## Scope
Every satellite has a truthful About page and a way for readers to reach the publisher. Owns #82, #83.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#82
- GitHub: Tamdoma/tamdoma-framework#83
- Operator: 2026-09-28 "go, create the handoff structure", "for everything needed"

## Source: Tamdoma/tamdoma-framework#82
# Satellite personas carry no author identity, so every site writes the same "one person, not a clinician" backstory

Source: Tamdoma/tamdoma-framework#82
URL: https://github.com/Tamdoma/tamdoma-framework/issues/82

Unverified intake.

## Observation
All satellite sites in a network end up with the same author backstory: "one person, not a clinician".

**What the persona lacks.** The persona artifact (`site-N/01-persona/persona.json`) contains only:
- `business_name`
- `brand_archetype`
- `temperament`
- `tone_of_voice`
- `writing_instructions`
- `voice_seed`

It has no author identity, narrator form or origin story.

**What the about-page writer asks for.** `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-about.md` still requires a `founding-story` section described as a "grounded origin narrative from the persona". It also validates "No unverifiable credentials are claimed".

**Result.** With nothing to ground the story on, every writer produced the same safe narrative: a single, unnamed, first-person author who is not a doctor, nurse or injector.

On network hoboken-nj-aesthetics-2026-q3 (satellite-network blueprint, release 44612466), all 10 sites carry this narrative; a phrase search matched about 23 pages. Examples:

| Site | Wording |
|---|---|
| site-2 | "Not a clinician, not affiliated with a practice, not qualified to look at your face ... One person." |
| site-4 | "I'm not a clinic and I'm not a doctor." |
| site-7 | "No clinical training of any kind: not a physician, not a nurse, not an injector" |
| site-8 | "I'm not a doctor, a nurse or an injector, and I've no clinical training of any kind." |
| site-9 | "One person. ... I'm not a clinician." |
| site-10 | "Not a clinician, and I'd rather lead with that than bury it." |

The one-line sentence "One person." appears on sites 2, 5, 8 and 9.

The brand archetypes differ (luxury, local_expert, eco, clinical, disruptor, patient_teacher, pragmatic), but the self-description is identical, so the sites read as one author's network.

The operator saw this during the 2026-09-26 localhost review: "I have a feeling that all the websites have the same story behind them. Everyone just says, oh, I'm one person, I'm not a clinician ... I think each site should have a unique story because this way all of them seem very, very generic."

## Location
- Blueprint: satellite-network, release 44612466
- Persona artifact: `site-N/01-persona/persona.json`
- Writer: write-satellite-content, `subroutines/targeted/page-kind-about.md` (`founding-story`)
- Also affected: the disclaimer sentences on other page kinds
- Network: hoboken-nj-aesthetics-2026-q3

## Reproduction
1. Generate personas and content for a multi-site network with the satellite-network blueprint.
2. Compare the about, mission and story pages, and the disclaimer lines, across the sites.

Observed on all 10 sites.

## Expected behavior
- **Persona:** each site's persona carries its own author identity and origin, for example:
  - narrator form: solo, pair, small editorial team, or a site that does not talk about itself
  - why the site exists
  - the author's non-medical background

  These are assigned so that no two sites in a network share them.
- **Writer:** the founding story and any disclaimers are grounded in that identity.
- **Network check:** repeated self-description or disclaimer sentences across sites are flagged.

## Urgency
**Impact:** every site in a network that is meant to look independent tells the same generic story, and a reader can notice it.

**Workaround:** the operator is hand-writing a distinct author story for each site and rewriting the disclaimers.

## Source: Tamdoma/tamdoma-framework#83
# Satellite sitemaps have no contact page for info_or_blog, review_or_comparison or local_qa sites, and the blueprint has no form path for satellites

Source: Tamdoma/tamdoma-framework#83
URL: https://github.com/Tamdoma/tamdoma-framework/issues/83

Unverified intake.

## Observation
None of the 10 sites on the network got a contact page. In `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json`, `contact` appears only in the `partner_business` mix:

```
partner_business      ['home', 'service', 'service_city', 'about', 'contact', 'blog_post']
review_or_comparison  ['home', 'topn_list', 'provider_review', 'comparison', 'about']
info_or_blog          ['home', 'topic_hub', 'article', 'about']
local_qa              ['home', 'topic_cluster', 'geo_cluster', 'about', 'question_detail']
```

A contact slug pool exists (`data/slug-pools/aesthetic-medicine/contact/default.json`), but no mix for these three site types draws from it.

The satellite-network blueprint also has no forms step. The framework's Formspark wiring (`_shared/libraries/formspark`, `_shared/subroutines/forms/formspark.md`) is not referenced by any satellite phase, and nothing in `phase-input-map.json` carries a form id or a forms config. A site built from this blueprint therefore has no way to receive a reader message, even when a contact page is added by hand.

Operator report during localhost review, 2026-09-26: "None of the pages have a contact page. Why is that so? … Each site always, every site has some sort of a contact page. So add them to these too. Make sure not all are having the same identical form fields and layouts."

Operator workaround in progress: a hand-built contact page per site, with a different route, field set and layout on each, as a static Formspark POST form whose form id is left null until the operator creates the forms.

## Location
satellite-network blueprint, release 44612466:
- `arch-differentiate-satellite-anatomy` page-mix tables (`per-site-ia`)
- the absence of any forms phase or input in `.claude/workspaces/seo/satellite-network/phase-input-map.json` / `runbook.md`

Observed on network `my-aesthetic-doctor-2026-q3`: 7 info_or_blog/local_qa sites and 3 review_or_comparison sites.

## Reproduction
Run per-site-ia for any info_or_blog, review_or_comparison or local_qa site. The resulting `03-ia/sitemap.json` has no contact page. This is deterministic for these three site types.

## Expected behavior
Every satellite site type gets a contact page. The page varies per site (route, field set, layout), so it doesn't become a new cross-site footprint. The blueprint also has a defined way to wire a form to a submission endpoint, or states explicitly that satellites are contact-free.

## Urgency
The sites read as less credible without any way to reach the publisher, and every one of the 10 sites needed a hand-built page. Workaround: hand-built contact pages, plus a Formspark form created per site by the operator before launch.

## Agent findings
Full drain maps: [merged](../legacy-route-retirement/slots/drain-map-merged.md), with A, B, C maps and rebuttals beside it. Framework read at 2708b59f1 on 2026-09-28. All reports came from legacy Astro runs.
- #82: generate-persona.ts:104-113 has voice, business_name and archetype but no author facts. page-kind-about.md:11,19-21,33 demands a founding story and team snippet. (A,B,C)
- The persona already generates business_name, archetype and voice, so the real fork is operator-supplied versus generated facts. (C)
- #83: page-mix-tables.json gives contact only to partner_business (:46,82,112, generate-sitemap.ts:171-172). The renderer rejects raw HTML (render-page.ts:69-80) and has no contact module. (A,B,C)
- The framework already has a Formspark library at .claude/skills/_shared/libraries/formspark/INDEX.md. Formspark needs a dashboard-created form ID per form (Formspark setup docs, accessed 2026-09-28). (B)
