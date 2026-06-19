# R0 Intel Method — Index

The engine-free knowledge of the R0 intelligence stage of the 7R journey: from a raw client brief to a ranked, forkable keyword-opportunity map. Seven per-stage component docs, each reproducible on its own. This index is contents-and-spine only; the cross-library seams it applies — the OCEAN measurement primitive in [`../ocean/ocean.md`](../ocean/ocean.md), and the brain-layer and valence models in [`../persuasion-doctrine/INDEX.md`](../persuasion-doctrine/INDEX.md) — are owned there and cross-referenced below.

## Components

- `brief-intake.md` — normalize a raw client brief into the seven structured intake categories; label every gap `unknown — to gather in R0 intel`.
- `harvest-to-saturation.md` — premium deep-research harvest across source classes and locales, driven to the saturation cutoff (<10% new docs stops a class).
- `voc-mining.md` — market voice, the voice-of-customer lexicon in the audience's own words, and the five-kind gaps taxonomy.
- `input-distillation.md` — the 16 audience / concept inputs, the brand + audience OCEAN *application*, archetype, and Schwartz awareness stages.
- `recon.md` — native breadth-first recon, first-class SERP analysis, and the four tagging axes (theme / intent / valence / brain layer).
- `intel-sources.md` — the marketing-health-snapshot, the Ahrefs non-substitution doctrine, and the breaker-vs-doctrine split.
- `keyword-opportunity.md` — intent-aware opportunity scoring (analyst judgement) and the fork-seeds downstream-propagation law.

## Source map

Each component was mined from these source surfaces (under `7r-extract/.claude/skills/`); SKILL bodies and kits were read alongside the library guides to defeat under-extraction.

| Component | Mined source surfaces |
|---|---|
| `brief-intake.md` | `intel-ingest-brief/SKILL.md`, `intel-ingest-brief/kit/quickref.md` |
| `harvest-to-saturation.md` | `intel-harvest/SKILL.md`, `intel-harvest/libraries/harvest-plan-guide.md` |
| `voc-mining.md` | `intel-mine-voc/SKILL.md`, `intel-mine-voc/kit/quickref.md`, `intel-mine-voc/libraries/voc-mining-guide.md` |
| `input-distillation.md` | `intel-mine-voc/SKILL.md`, `intel-mine-voc/libraries/input-distillation-guide.md` |
| `recon.md` | `intel-recon/SKILL.md`, `intel-recon/kit/quickref.md`, `intel-recon/libraries/recon-collect-guide.md`, `intel-recon/libraries/serp-recon-guide.md` |
| `intel-sources.md` | `intel-sweep/SKILL.md`, `intel-sweep/kit/quickref.md`, `intel-sweep/libraries/intel-sources-guide.md` |
| `keyword-opportunity.md` | `intel-keywords/SKILL.md`, `intel-keywords/kit/quickref.md`, `intel-keywords/libraries/keyword-opportunity-guide.md` |

## R0 spine

The stages run in order, each feeding the next:

```
brief-intake
   → harvest-to-saturation
      → voc-mining  +  input-distillation        (the resonance substrate + 16 inputs)
         → recon                                  (breadth-first SERP / native intel)
            → intel-sources                       (marketing-health-snapshot)
               → keyword-opportunity              (ranked, intent-aware demand map)
                  → fork-seeds propagation        (steers R1–R4 downstream)
```

**Produced-intel destination.** R0's outputs are brand knowledge, not throwaway research. They land in the brand knowledgebase at `.spec/shared/business/` (resolved by `businessDir()` in `.claude/hooks/infrastructure/paths.ts`); see `.claude/skills/_shared/business-data-discovery.md` for how downstream skills discover that data. This index names the destination only — the produce / write-wiring itself is out of scope for this method.

**Cross-references.** The old / limbic / new brain-layer model and the valence taxonomy are owned by the persuasion doctrine ([`../persuasion-doctrine/resonance-model.md`](../persuasion-doctrine/resonance-model.md)); the OCEAN measurement primitive (lexicon, hit-floor, score / range math) is owned by [`../ocean/ocean.md`](../ocean/ocean.md). This method *applies* both and cross-references them; it does not define them.
