# Position

This is the largest and most error-prone extraction. The substrate doc (`D:/Code/Tamdoma/tamdoma-playground/7r-extract/concept/audience-concept-substrate.md`) is mostly portable ontology, but §9 is a trap: it is titled "Build Plan — Harvest + VOC Engine" and is predominantly machinery, with only two knowledge lines (the RawDoc evidence schema + distillation tags) embedded inside it. The leaf must be worded so it cannot lift the whole of §9. The second trap is the OCEAN knowledge living in TypeScript (`ocean-lexicon.ts`, `ocean-signals.ts`): the lexicon and the exact scoring rubric are genuine methodology, and they are only reproducible if the precise `MIN_HITS=3` threshold and the score/half/range formulas are transcribed verbatim and the Neuroticism = affect-words-only validity rule is preserved as a design decision.

# Recommended Direction

Make 02p the sole owner of the whole substrate doc (incl. the §7 prescription×channel table, which 03p only cross-references). Lift §0 + §§1–10 intact, extracting from §9 only the RawDoc shape + distillation tags and explicitly leaving §9's TS-runtime/connectors/corpus-store/orchestrator layers behind. Transcribe the EN/DE/HR lexicon and the three scoring formulas exactly, as data+method, dropping the TS. Land as an engine-free `audience-concept-substrate.md` plus a companion OCEAN knowledge doc in `.claude/skills/_shared/libraries/`.

# Risks

- **Over-lift of §9** — the single highest risk; the §9 wording must be anti-over-lift.
- **OCEAN irreproducibility** — paraphrasing the rubric instead of transcribing the threshold + formulas + N-affect-only rule would make scoring non-reproducible (the seed flags this explicitly).
- **§7 double-ownership** — an earlier draft claimed §7 for both 02p and 03p, violating files_disjoint; keep 02p sole owner.
- **§0 dropped as preamble** — the entry-point-flip thesis is the conceptual hinge for the whole workspace; do not treat it as throat-clearing.

# Simpler Alternative

Defer the OCEAN scoring formulas to "described qualitatively" and only transcribe the lexicon. Reject: the seed's acceptance criterion is reproducibility, which qualitative description cannot satisfy. The formulas are short; transcribe them.

# Checklist

- [ ] §0 thesis + §§1–10 captured, incl. §2 consequence rules (VOC-overrides-assumptions) and §8 OCEAN match/mismatch signal.
- [ ] §7 prescription×channel table captured (owned here; 03p cross-references).
- [ ] §9: only RawDoc shape + distillation tags lifted; runtime/connectors/corpus-store excluded.
- [ ] OCEAN lexicon (EN/DE/HR) + N=affect-only rule + `MIN_HITS=3` + score/half/range formulas transcribed exactly.
- [ ] No TS, connectors, corpus-store, capability-registry, or OCEAN implementation present.

## Rebuttal Addendum

Pending rebuttal addendum from Claude (responds to Codex's independent position, once written).

## Addendum Log

- Initial independent planning position written against `planning/plan.md` during series materialization.
