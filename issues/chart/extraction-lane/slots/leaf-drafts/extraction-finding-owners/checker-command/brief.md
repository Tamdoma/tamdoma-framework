# Brief: checker-command

## What

#750 item 3. `dev-build-astro/subroutines/finalize/coverage.md` states the checker command with every flag value from a declared subroutine input or named handoff field, including `--asset-root <output_path>` (the Astro project root; `/media/x` maps to `/public/media/x`). `check-extracted-entries.js` resolves each manifest unit's composition from the row's `context_paths` composition entry (`[composition_maps_path]/<unit>.json` or `templates/<family>.json`; D LR4) and its batch log from an existing record, so one command covers a manifest mixing custom and template units. Rejected: one invocation per cohort manifest (the path hook and `checkManifestRule` admit one manifest; final-check-D K4).

On an offer run the checker takes the existing landing census (`family-membership.ts check --landing-census`, extraction prep's Landing shape) in place of the writer manifest, which landing prep never produces (B LR2). coverage.md's inputs block declares every input the command needs (D LR5).

Observable outcome: the stated command, run as written, checks every manifest unit with no input the worker invents.

## Why

#750 item 3: the command was left for the worker to assemble, and the worker invented inputs; the script has no unit filter, so a mixed manifest failed (D X4).

## Done-criteria

1. #750 item 3: the command coverage.md states, run with bound artifacts on a mixed fixture (one custom page, one template family, two batch logs, present and missing media) and on an offer fixture built from the actual offer inputs with its landing census and no writer manifest, checks every manifest unit, passes the correct data and reports the missing media. Proof: a functional invocation case added to `bun run test:check-extracted-entries`, not a parse of the Markdown (B R7), failing on main for the mixed manifest.
