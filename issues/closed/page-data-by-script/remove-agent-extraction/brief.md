# Brief: remove-agent-extraction

## What

Delete the agent extraction path, its outcome records and the `_approved/` copy, and repoint their readers to derived page data. Consumes the switched guidance and spine from page-data-spine-rerecord and the build entry from page-data-build-entry.

## Why

With page data derived each build, the approved mirror, the extraction batches, their outcome records (#834) and the rewrite steps that re-run them have no job, and each was a source of defects or extra runs (#823, #826, #834).

## Done-criteria

1. `approved-page-data.js`, `verify-approved-page-data-fixtures.ts`, the mirror write and every `_approved/` path are gone; the EmDash seed build, render-paragraph route pairing, page assembly, the offer-privacy fixtures and every gate in `verification-gates.json` read derived page data and pass on a fixture site with no `_approved/` folder.
2. "Selected-page rewrite" in `.claude/workflow/orchestrator/parallel.md` has no extraction, finalize or approved-save step for website pages.
3. `unit-outcomes.ts` and `batch-lane.ts` keep the extraction cases the landing lane uses and drop website-only ones; writer, composition and assembly lanes behave as before.
4. `finished-site-review.md` routes no finding to `dev-extract-batch`; data defects route to the writer, the composer, the assembler or the framework.
5. No website blueprint (the three website blueprints and `_template.md`) dispatches `dev-extract-batch`; the skill stays for the landing lane (`advertising-landing-page.md`, `gate-repairs.ts` `missing_fields`). Website-only references go, and proofs that replay website `dev-extract-batch` recordings are deleted as tests of removed code (`approved-render-coverage.test.ts`, `page-map-data-pairing.test.ts`, the website parts of `contracts-verify.ts`, `run-context-acceptance.ts`, `run-extract-worker-reads-proof.ts`, `run-unit-outcome-proof.ts`). `client-voice-spine.test.ts` website rewrite stages `03-extract-1` and `07-extract-rewrite-1` go with the rewrite steps of criterion 2, and the plan names what proves that lane after the cut.
6. `check-extracted-entries.js` holds no agent-output check for the website lane; the landing lane keeps its `splitTitleDescription` call until it leaves agent extraction.
7. `targeted/missing-fields` is gone for the website lane and kept for landing (`gate-repairs-adapter.test.ts` passes).
