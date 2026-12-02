# Final-shape check (Slot B): walk-gates (round 1, 1a 2b)

1. **1a — Absent `variety-findings.json` must not go to `partials` (and `partials` rejects non-site ids):** `## Taken` says *"an absent or unparsable file goes to partials like `gatherSiteReview`"*.
   - `gatherSiteReview` (`gather-network-state.ts:253-270`) pushes to `partials` only when a present file fails to parse, never when absent. A 1-site network never writes `08-review/variety-findings.json` (`verify-rendered-review.ts:1089`), and pre-review / 0.3.0 networks lack it; pushing absent files to `partials` triggers `#partial-render-banner` (`assemble-html.ts:34-36`) and replaces site cards with `fallbackCard` (`render-per-site-card.ts:14-15`).
   - `network-state.schema.json:162` pins `partial_render.sites[].site_id` to `^site-[1-9][0-9]*$` (`validateState`, `gather-network-state.ts:191, 438`), so a network-level file cannot use `network_id` or `"00-network"` in `partials`.
   - **Smallest change:** Ignore an absent `variety-findings.json` (matching `readReviewEnvelope`, `gather-network-state.ts:243-247`); surface a present-but-unparsable file as an `attention` entry in `risks[]` rather than `partials`.

2. **2b — Missing worker step to run the verification gate:** `skill-completion.ts:1186` consumes gate runs read-only and blocks with `GATE_UNRUN` (`:449-452, 515-516`) unless the worker runs `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`. Neither `dev-render-satellite/SKILL.md:114-173` nor `subroutines/phases/photo-gate.md:32-45` includes that step, so every answered `network-photo-gate` dispatch would block `GATE_UNRUN`.
   - **Smallest change:** Add the `run-verification-gates.ts --handoff $ARGUMENTS` final step to `photo-gate.md` (mirroring `design-satellite-homepage/SKILL.md:79`).

3. **2b — Gate `args` cannot copy `chrome-copy-complete`'s template verbatim:** `bindDeclaredKey` (`verification-gates.ts:262-279`) fails `GATE_INPUT_UNBOUND` on undeclared or non-string keys. Unlike `write-satellite-content/verification-gates.json:11`, `dev-render-satellite/SKILL.md:16-30` declares only `network_id` as required (no `network_config_path`/`network_root`; `site_ids` is an optional array).
   - **Smallest change:** Set `args: ["${network_id}"]` and resolve paths and targets via `network-paths.ts` and `affectedSites(ledger, config)`.
