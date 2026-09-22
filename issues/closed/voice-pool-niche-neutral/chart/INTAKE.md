# Intake: voice-pool-niche-neutral

## Scope
Framework data under `.claude/skills/arch-define-entity/data/voice-pools/` ships home-services phrasing that reaches page prose for non-trade niches. One issue, one leaf expected.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#36

## Source: Tamdoma/tamdoma-framework#36
# arch-define-entity voice pool ships home-services vocabulary that reaches page prose in non-trade niches

Source: Tamdoma/tamdoma-framework#36
URL: https://github.com/Tamdoma/tamdoma-framework/issues/36

Unverified intake.

## Observation

Running the `satellite-network` blueprint in a `medical_aesthetics` niche, two generated personas carried home-services vocabulary in their `voice_seed.signature_transitions`:

- "for a homeowner reading this, the safest distinction is"
- "before choosing a fix, the evidence to check is"
- "in field terms, the answer turns on"

These are *signature transitions*, meaning the content writer places them into page prose verbatim. Had the weave run, two medical-aesthetics Q&A sites would have published copy reading "for a homeowner reading this, the safest distinction is".

The source is framework-shipped data, not a generation artifact: `.claude/skills/arch-define-entity/data/voice-pools/transitions.json`, confirmed present in the framework remote tree. **12 of its 240 entries** carry this vocabulary, spread across four `archetype_affinity` values:

- `patient_teacher`
- `field_veteran`
- `master_practitioner`
- `methodical_diagnostician`

The two affected sites were both `patient_teacher`. The other six archetypes drawn in the same run (`luxury`, `local_expert`, `eco`, `clinical`, `disruptor`, `pragmatic`) produced clean voice seeds, so exposure is a function of which archetype the persona step assigns.

Nothing failed or warned. The personas were schema-valid and passed every downstream phase; the vocabulary was caught only by an operator grep before content-weave dispatch.

Note: this is the same class of defect as the section-catalog `industry` enum reported separately — framework data presented as niche-agnostic that silently carries home-services assumptions. The enum variant fails loudly (it blocks). This one fails silently, by shipping wrong words into published copy.

## Location

Tamdoma framework.

- `.claude/skills/arch-define-entity/data/voice-pools/transitions.json` (12 of 240 entries)
- Consumed by `arch-define-entity` into `persona.json` -> `voice_seed.signature_transitions`
- Reaches prose through `write-satellite-content`

## Reproduction

1. Run `arch-define-entity` for a niche outside home services (observed: `medical_aesthetics`).
2. Have the persona step assign an archetype of `patient_teacher`, `field_veteran`, `master_practitioner` or `methodical_diagnostician`.
3. Inspect the generated `persona.json` at `voice_seed.signature_transitions`.
4. Observe one or more of the three phrases above.

Frequency: deterministic for the affected archetypes. Observed on 2 of 10 sites in one network; both sites that drew `patient_teacher`.

Detection command:

```
grep -ril "homeowner\|in field terms\|choosing a fix" <network>/site-*/01-persona/persona.json
```

## Expected behavior

Voice-pool phrasing that the writer emits verbatim is either niche-neutral, or scoped to the niches it suits and not drawn for others. A persona generated for a niche does not contain audience nouns or domain jargon from an unrelated industry.

Where phrasing is unavoidably domain-specific, it carries a niche or industry affinity alongside its archetype affinity, so the persona step can exclude it.

## Urgency

Moderate, but with high blast radius when it lands. It is not blocking: the run proceeds normally and every gate passes. The cost is silent — wrong-industry vocabulary reaches published page copy, and only a manual read or a targeted grep catches it.

In the observed run the two affected sites were the two largest in the network, 40 and 30 pages, so roughly 70 of 180 pages were exposed.

Known workaround, applied by the reporting operator: edit `voice_seed.signature_transitions` in the affected `persona.json` files in place, substituting niche-appropriate phrasing of the same grammatical shape. Regenerating the personas was rejected as a fix because `persona_id` seeds the layout-plan generator, so re-running the persona phase risks invalidating already-generated downstream artifacts. The shipped pool was left unmodified, being framework-owned and upstream-preferred on merge.

## Agent findings
(A, verified 2026-09-22) `transitions.json` has 240 entries with only `phrase` and `archetype_affinity`; the three phrases appear 12 times (:1265-1421), three per QA archetype. `generate-persona.ts:463-468` filters entries by archetype and draws 7. The QA archetypes (`master_practitioner`, `patient_teacher`, `field_veteran`, `methodical_diagnostician`) have 8 entries each, the eight legacy archetypes 26 each. `siteTypeEligibility` (:183-188) restricts `local_qa` to the four QA archetypes. So every `local_qa` persona draws 7 of 8 phrases and receives at least 2 of its archetype's 3 tainted phrases: deterministic for every `local_qa` site, not 2 of 10 as observed (the reporter's network had two `local_qa` sites). Second consequence the report does not name: any two `local_qa` sites with the same archetype share at least 6 of 7 signature transitions.
