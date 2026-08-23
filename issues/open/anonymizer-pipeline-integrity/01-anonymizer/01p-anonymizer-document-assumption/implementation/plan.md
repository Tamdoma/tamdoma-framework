# Implementation Brief: anonymizer-document-assumption

Pending. The unified-lane synthesis rewrites this file into the combined decision-and-execution brief once both slots' positions and their owed rebuttal rounds are complete.

## Inherited Intent Snapshot

- **Requested change:** Anonymizer parses standalone SVG assets with a full-document HTML parser, reparenting them under a fabricated html shell; classify markup inputs and parse non-document markup with a root-preserving fragment parse in both rewrite passes, plus a root-preservation assertion in post-anonymization verification.
- **Execution outcome sought:** A standalone `.svg` asset processed by the anonymizer serializes back out SVG-rooted with no injected `<html>/<head>/<body>` wrapper, carrying only the contracted token renames, and the verifier fails any processed markup asset whose root element differs from its input's root.
- **Why this implementation matters now:** Per-site `favicon.svg`/`logo.svg` refuse to render after anonymization on every built network, and both rewrite passes plus the verifier share the promoting parse.
- **Constraints and exclusions:** No change to hashing semantics for HTML documents; fix at the parser-selection layer, not a favicon special-case; the in-place local network repair is superseded, not canonized.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Execution begins once the combined plan carries the decided classification predicate, the parser routing for both rewrite passes and the verifier's reads, and the root-preservation assertion's home.

## Addendum Log

- 2026-08-23 — Seeded during series materialization (anonymizer-pipeline-integrity).
