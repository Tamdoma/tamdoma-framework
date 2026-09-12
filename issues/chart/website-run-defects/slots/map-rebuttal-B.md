# Rebuttal B: website-run-defects

Verified against the live tree:

- **A77/A83 — concede.** `.claude/hooks/scripts/validate-handoff.ts` is a real dry-run CLI (`validateHandoffSchema` + `createHandoffValidationContext`, exit 1 with errors), and `test-input-manifest-vocabulary.ts:414-427` runs the manifest loader over every live skill and subroutine. Both fixed; my "open" was wrong.
- **A75 — concede.** `environment-check.md` contains no `.env` dependency at all; the SITE-from-astro-config concern is moot.
- **MF5 (A51/A80) — concede the drop of A51, hold one piece of A80.** The install-wide default is skill-injection territory and the pins are already uniform. But A80's second half — per-skill token/minute medians in the analytics summary — is an observability item, not a default; no `median` computation exists in any script today. Either keep it as a small leaf or record it as explicitly dropped, not silently folded into the model-default decision.
- **A93 — disagree with "build half fixed."** `typed-header-template.astro`/`typed-mobile-nav-template.astro` and `typed-nav-rendering.md` exist, but nothing mandates component-build instantiate them — `component-build.md` has no typed-nav reference (grep: zero hits outside `kit/` and `libraries/`). The marker grep in `nav-render-coverage.md:10` verifies markers that nothing requires to exist. Both halves stay open.
- **A84 — agree with the merged placement** (hook-side collision check; `make-batch-handoffs.sh:11,82` already stamps logs with `r<N>`).

No other disagreements.
