# Map A: small-contract-fixes

## State on main (01b06a57e2)

- #949 reproduces. `createDraftHandoff` (`.claude/hooks/infrastructure/handoff-resolver.ts`) sets `mergedInputs.workspace = input.workspace` for every skill whenever `--workspace` is passed. Ajv run through `validateForHalt` with `deploy-handoff.schema.json`: a go_live handoff passes without `workspace` and fails with it (`data/inputs must NOT have unevaluated properties`). `bring_up` and `review_deploy` branches also close inputs without `workspace`; only `prep` declares it.
- #952 reproduces by code read. `writeManifest` (`integrations/seo-spider/shared.ts`) hard-codes `status: 'complete'`; `summarizeCrawl` counts CSV rows only (`url_count` = rows of internal_all.csv, so one status-0 row counts as 1). `pull` (`commands/pull.ts`) always returns `ok: true`. `executeCrawlAndFetch` writes `latest.json` for every non-list crawl, so a failed crawl becomes "latest".

## #949 territory

- Why the injection exists: closed leaf `issues/closed/pipeline-plumbing/draft-handoff-identity` (#451, commit 1b14df98e0). Its only reader is `substituteTemplateSegments(declared.path, inputs)` (`subroutine-registry.ts`), called by the dispatch validator (`validate-handoff-schema.ts` `validateSubroutineOutputParity`), `deliverable-verification.ts`, `step-baseline.ts`, `shared-promotion.ts`, to resolve `[workspace]` in subroutine `outputs_written` paths. Phase-input `[workspace]` interpolation (`interpolatePattern`) does not use `inputs.workspace`.
- Skills whose subroutines use `[workspace]` in paths: dev-build-astro, write-draft-landing-copy, test-verify, test-audit-technical-seo, test-audit-deliverable, write-content and others (grep of `.claude/skills/*/subroutines`). dev-cf-workers-deploy, dev-lens-connector and cast-draft-changelog have none.
- Skill schemas that close `inputs`: dev-cf-workers-deploy (3 of 4 branches lack `workspace`), dev-lens-connector (no `workspace`), cast-draft-changelog (no `workspace`). Lens connector is dispatched in all three website blueprints, so the same failure is latent there.
- Options:
  - 949a (pick) The resolver writes `inputs.workspace` only when the target skill declares `[workspace]` in an `outputs_written` path, read from the skill's own subroutine files (`subroutine-registry.ts` already loads them). Producer adds a key only where a reader reads it. Removes the class for every closed schema with no schema edit. Risk: a skill that reads `inputs.workspace` in prose or scripts but not in outputs_written loses it; grep finds no such reader (`inputs.workspace` appears only in resolver, handoff-drafting.md, admin-create-resume-state SKILL.md and one acceptance script). Deploy `prep` gets `workspace` from its phase inputs.
  - 949b Deploy, lens and changelog schemas accept `workspace` in every branch. Three edits, and every future closed schema must remember. Signpost 5b, rejected.
  - 949c `workspace` moves to the handoff envelope and `substituteTemplateSegments` reads it there. Cleanest model, but two sources for one key unless every `inputs.workspace` in recordings, fixtures and live handoffs migrates. Larger blast radius than the defect.
  - 949d The validator ignores `workspace` when a skill schema rejects it. A guard on a copy, rejected.

## #952 territory

- Readers of manifest status: `build-redirect-inventory.ts` and `generate-internal-all-robert-fixture.ts` already refuse `status !== "complete"`. The crawl phase C2 (`test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md`) checks file presence only and relies on agent judgment; there is no `CRAWL_FAILED` code in the repo, so it is not a second copy to delete.
- One-right-answer rule for "crawl reached nothing": internal_all.csv has no row with a `Status Code` above 0 (zero rows included). Partial failures (some 0 rows) are findings, not a failed crawl.
- Options:
  - 952a (pick) `summarizeCrawl` reads internal_all `Status Code`, manifest `status` becomes `complete | failed` derived from it, `latest.json` is not moved on `failed`, and `pull` returns `ok: false` (exit 1) with the manifest path so evidence stays. One owner of crawl success; existing readers already halt on non-complete.
  - 952b Same plus a doctor DNS/HTTP step over SSH. Needs N1 for its proof, and it duplicates what the derived outcome already catches; cost of not having it is one wasted crawl dispatch. Signpost 5a says outcome first; operator values say no stacking. Cut unless N1 arrives.
  - 952c Only fix the C2 prose. Leaves `ok: true` lying to every other caller. Rejected.

## Forks

- F1 #949: 949a vs 949c (where the workspace identity lives).
- F2 #952: whether `pull` exits non-zero on `failed`, or returns `ok: true` with `status: failed` for the agent to read. Pick non-zero: the runner already maps `ok: false` to exit 1 and a script decides a one-right-answer state.
- F3 #952: doctor step yes/no. Pick no (N1 pending, duplicate check).

## Pitfalls

- P1 `Status Code` column name and CSV quoting: read with the same parser the skill scripts use, or the existing `countCsvRows` neighbor; test with a hand-written status-0 internal_all.csv and a 200 one.
- P2 `--list` crawls (redirect continuity on a dead old site) may legitimately get all status 0; a failed status is still the true result there and the redirect inventory already refuses non-complete. Record, do not special-case.
- P3 `--skip-crawl` re-summarizes an old run: derived status must come from the same raw files, no stored flag.
- P4 #949: dev-build-astro's #451 case must still pass (draft with `--workspace website` resolves `[workspace]` paths); keep it as a done-criterion.
- P5 Consumer copies in Tamdoma/buffalo-exterminators update only via framework update; close the GitHub issues on landing in framework.

## Split

Two leaves, independent, one issue each or one issue with two leaves: `resolver-workspace-readers` (#949) and `spider-crawl-outcome` (#952). No dependency.
