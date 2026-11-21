# Brief: extraction-manifest-path

## What

#753. Port from Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) per mechanism, adapted to main.

- The extraction lane's manifest lives at `/.spec/workspaces/[workspace]/context/development/[project]/manifest.yaml`, beside `_content-batch-assignments.yaml`, on the plain and the offer branch, with a top-level `output_dir: /<output_path>` so `batch-lane.ts` `resolveOutdir` writes worker output into the project, not `.spec`. Page assembly keeps `<output_path>/manifest.yaml`.
- `dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (Step 4.5, the offer note, the `batch-lane.ts fit` note) declares the path it publishes.
- The fallback derivation in `test-verify/subroutines/verify/content-extraction-coverage.md` is deleted; `render-coverage.md` keeps its own lane's derivation (pick 5).
- `parallel.md` (rewrite step), `skill-partitioning-migration.md` ("Always" line), `workflow/scripts/run-extract-worker-reads-proof.ts`, `workflow/scripts/run-unit-outcome-proof.ts`, `hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (D LR3) and `dev-build-astro/test/offer-scoping/run-fixtures.ts` (which plants the manifest itself, final-check-D K5) name the lane path; the recorders' committed recordings stay historical evidence until their own re-record.
- `batch-lane.ts` repair joins `schema_facts` and `source_paths` from the manifest of the lane being repaired, not from `outdirAbs + '/manifest.yaml'`, which after the move is always the assembly manifest (D LR2).

Observable outcome: page-assembly prep never overwrites the extraction manifest.

## Why

#753: both lanes wrote `<output_path>/manifest.yaml`, so assembly prep overwrote the extraction manifest and extraction repair lost its units. Buffalo's moved manifest had no `output_dir` (B, D).

## Done-criteria

1. #753 Done when ("page-assembly prep leaves the extraction manifest intact, and extraction-unit repair resolution after page assembly still finds extraction units"): on a fixture, `batch-lane.ts create` for extraction then assembly prep leaves the extraction manifest and its units intact, extraction-unit repair resolution afterwards finds them, and one unit id in both lanes keeps distinct JSON and Astro paths. An extraction repair item for a unit id present in both lanes takes the extraction row's `schema_facts` and `source_paths`. Proof: cases in `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts`, failing on main.
2. On a plain manifest and two offer manifests, the real `batch-lane.ts create` emits extraction worker handoffs whose `inputs.output_path` is the project, and each offer keeps its own context manifest (B LR5, D LR1). Proof: cases in `bun test --isolate ./.claude/hooks/tests/batch-lane-fixtures.test.ts` (`runCreate`). The offer-scoping fixture plants the manifest at the context path with `output_dir` and stays green: `bun .claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts`.
3. The verify gate reads `manifest_path` from the verified finalize handoff with no derivation, and its "Resolve each failing data file to its extraction batch unit" step reads that manifest (D LR2). Proof: the reviewing seat reads content-extraction-coverage.md.

The door's restatement: #753's "`bun run hooks:verify` passes locally" is a repo-wide health claim the shapes audit refuses as a done-criterion; the merge checks cover it.
