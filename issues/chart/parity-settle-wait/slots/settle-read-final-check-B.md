# Final-shape check B: settle-read

- **F1 — Q4 misstates the visibility predicate.** `verify-variant-parity.ts`, `hiddenContent`, checks display, visibility, zero opacity and zero geometry. It does not check stability across samples. `runParity` calls it for reduced-motion/JS-off checks. Replace “their predicate is stability” with “layout measurement and content visibility require different readiness rules.” The chosen scope can stay. **Tier: better-than-training**, inspected current code.

- **F2 — Q6 understates the accepted conjunction risk.** “A broken conjunction … ships no silently wrong client output” is unsupported. Separate per-property success can pass a scenario even when its required property vector never exists. The same checker blocks real builds in `post-build-gate.md`, “Gate 3: Post-Execution Verification (BLOCKING),” so such a false pass can let a real motion defect through. Keep the chosen test scope, but record this as an accepted false-pass risk rather than claiming no client-output consequence. **Tier: better-than-training**, `runParity` and the production gate; **model-knowledge**, the consequence of independent property matches.

No further concrete defects found. Recorded Q6 dissent is unchanged.
