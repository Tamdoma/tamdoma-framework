# Brief: foundation-check-split

## What
Foundation verification splits into two checks:
- A data check (test-verify `content-extraction-coverage`), repaired by dev-extract-batch.
- A component check (test-verify `component-coverage`), repaired through a focused dev-build-astro `apply-change` dispatch with parent-injected inputs, never through the batch builder.

Both checks pass before page assembly, so the foundation barrier holds.

A component finding kind replaces `unmappable`. It carries path, identifier, missing behavior and facts. Acceptance of a component repair is a fresh verifier run with an empty repairs envelope. Findings with no extraction unit (script-generated pages) name their real producer. `gate-repairs.ts` adds only the split's owner-specific mappings. The local-business-website, advertising-landing-page and global `_template` blueprints update.

This leaf consumes gate-run-receipts' per-run receipt directories. The two split checks run back to back in one logs folder, and each check's repair and acceptance read only its own run's receipt.

## Why
#164: the foundation gate checks data and components, but only dev-extract-batch may repair (local-business-website.md:161-166). Component findings are therefore `unmappable` by design (component-coverage.md:58-65), and every component failure stops the run for a human. An owner for component fixes already exists: dev-build-astro `apply-change`, SKILL.md:291-292.

## Done-criteria
1. A foundation run with both a missing data field and a missing component behavior produces a data finding dispatched to dev-extract-batch and a component finding dispatched to dev-build-astro `apply-change`. Each dispatch carries the parent-injected inputs its owner needs.
2. A component repair that tries to write a data file, or a data repair that tries to write a component file, is refused as a cross-owner write.
3. A component repair is accepted only by a fresh component-check run whose repairs envelope is empty, and advance-phase lets page assembly start only when both checks have accepted.
4. A finding on a script-generated page with no extraction unit names its real producer instead of `unmappable` or an extraction unit.
5. Every foundation phase in the local-business-website, advertising-landing-page and `_template` blueprints runs the split checks with their own repair owners. Other gates' repair kinds and phase provenance are unchanged.
