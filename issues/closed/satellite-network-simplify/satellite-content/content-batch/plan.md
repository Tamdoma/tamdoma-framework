# Plan: content-batch

Direct synthesis. `debate: no`, so there are no positions or rebuttals to integrate. This plan resolves implementation choices from the brief, the locked design, and live surfaces only. Where the brief cites `make-batch-handoffs.sh`, the live producer is `.claude/skills/_shared/scripts/batch-lane.ts` (the shell script is absent from the checkout); behavior verified there, design wins.

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md`
- `.claude/skills/write-satellite-content/SKILL.md`, `scripts/content-weaver-contract.ts`, `scripts/per-site-dispatch.ts`, `scripts/llm/provider.ts`, `scripts/llm/replay.ts`
- `.claude/skills/_shared/scripts/batch-lane.ts`, `gate-repairs.ts`, `repairs-envelope.ts`, `check-batch-reads.ts`, `inject-context.ts`
- `.claude/workflow/scripts/advance-phase.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`, `update-cycle.ts`, `network-paths.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`applyDilutorSwaps`)
- `learnings/LESSONS.md` (routed-subroutine-manifest-replacement, leaf-artifacts-authoritative-checkout, bun-test-path-needs-dot-slash, satellite-skill-enumeration-drift)
- Fixture-network design.md "Page and manifest contract" and "Pool-path module"; plan-script design.md "Update cycle record"

## Needed interfaces (all verified present in the worktree)

- `batch-lane.ts create|sync|repair`: create passes unit fields through, prefixes `path` once, skips units whose path exists unless `review_only`; repair passes extra entry keys through and chunks by group at `units_per_batch`; sync derives status from path existence.
- `gate-repairs.ts emit <findings> <repairs>`: pass writes `repairs: []`, halt writes nothing, unmapped kind exits 1 with no file. Route table `ROUTE_KINDS` is the extension point.
- `repairs-envelope.ts parseRepairsEnvelope`: requires `blueprint`, `output_dir`, `gate_handoff_id`, per-entry `unit_id`/`path`/`kind`/`items`; `group` normalized.
- `update-cycle.ts`: `affectedSites`, `openCycleSite`, `effectiveIdeas`, `setIdeaOutcome`, `setPlannedSlug` (pure, run inside `updateNetworkLedger`).
- `link-allocator.ts applyDilutorSwaps` (pure, idempotent rerun).
- `pool-paths.ts`: `PoolPaths`, `skillPoolPaths`, `networkPoolPaths`.
- `advance-phase.ts --from <phase> [--manifest] [--gate-handoff]`: `parallelizable` and `repairs_with` branches.
- `handoff-resolver.ts activeRequiredEntries`: `inputs.variants` with `when` matching on `inputs[key]` or `handoff[key]`.

## Decisions

- D1 Worker skill `.claude/skills/write-satellite-batch/SKILL.md` follows `write-batch`: `batch.parent: write-satellite-content`, pins `claude-opus-5-5`/`medium` (revised 2026-09-27: the framework mandates batch-worker pins equal the slot pins; `low` fails `contracts:verify` with `slot-worker-pin-mismatch`/`non-medium-without-basis` and the pretool effort guard blocks dispatch. Brief criterion 1's `low` is unsatisfiable for a lane worker; the parent keeps `low`. Mismatch recorded for review). `allowed-tools: [Read, Write, Bash]`. Units map each of the 14 canonical page kinds to the existing `targeted/page-kind-*` subroutine plus `dilutor_choice` to a new unit subroutine. Repairs map `paragraphs`/`links`/`review` to new targeted repair subroutines. Reads are `create: [spec_path]`, `review: [spec_path, path]`, `repair: [path, spec_path]`. The work loop is reads, write body plus evidence draft, run `assemble-page.ts` via Bash, fix flagged paragraphs in-session, rerun until clean or refusal.
- D2 Body working files live at `<site>/04-content/bodies/<slug>.body.md`, derived from the brief path by convention and never named in handoffs, so `check-batch-reads` preflight (which requires named paths to exist) only sees prep-written files.
- D3 Prep writes briefs to `<site>/04-content/briefs/<slug>.json`, a deterministic manifest at `<network-root>/_content-manifest.yaml` (rewritten each run from the current unit set; same input stays byte-identical, statuses derive from disk), and deterministic `_batch-assignments.yaml` beside it (site order, cap 8, one site per batch). (Revised 2026-09-27: the first plan text said cumulative with appends; the shipped behavior rewrites per run, which is behaviorally equivalent for close, coverage, resume, and repair. Review-B N3.) It then runs `batch-lane.ts create` with handoffs under `.spec/workspaces/seo/satellite-network/<network_id>/content-handoffs/round-<n>/`, phase `content-writing`, skill `write-satellite-batch`. Empty pending set prints `NO_UNITS` and skips create.
- D4 Brief carries `site_id`, `slug`, `page_kind`, `url_path`, `title` (sitemap `display_title` verbatim), `schema_payload_path`, client-link slot, dilutors, proper-noun allowlist, banned tokens, provider context, and the `update` block when in a cycle. The worker writes an evidence draft (`meta_description`, anchor judgments with `anchor_judgments_body_sha256`, `applied_ideas`, session ids); assembly validates the draft and writes the final page plus final evidence (adds `generation.body_sha256`, preserves the judgment hash byte for byte). Missing or invalid `meta_description` is a `review` finding naming the field.
- D5 Assembly CLI is `assemble-page.ts <brief_path> <body_path>`. Exit 0 prints `ASSEMBLY_OK <slug> <body_sha256>`; findings exit 1 as `ASSEMBLY_FINDING <code> <slug> paragraph-<N> <detail>` lines naming page and paragraph. Any finding means no write. Shared helpers added to `content-weaver-contract.ts`: `pageBodySha256` (sha256 of parsed body bytes), anchor-judgment validation (every body link has one judgment with matching anchor and target, judgment hash equals recomputed body hash), and the extracted `runReviewPageChecks`. Assembly never rewrites prose and never writes `link-plan.json` or `dilutors.json`.
- D6 The legacy per-site route shares the same three scripts: prep once per network (network id read from `network_config_path`), assembly per page, finalize once. Prep and finalize are deterministic and write via temp file plus rename, so concurrent legacy site weaves converge. Finalize skips sites with no page evidence and writes nothing for them.
- D7 Verify builds a findings doc and shells to `gate-repairs.ts emit` with new route `content-verify`, kinds `[paragraphs, review, links]` (one additive `ROUTE_KINDS` row). Verdict is `halt` when required inputs are missing or unreadable, `fail` on content findings, `pass` otherwise. Exactly one repair entry per page; `kind` is the first present in order `paragraphs`, `review`, `links`; `items` are strings (`<code>: <detail>`, dilutor swaps as `dilutor_swap_pending: <replace_url> -> <dilutor_url>`); `group` is the site id. Every repair procedure resolves all listed items and ends by re-judging every anchor.
- D8 Admission puts `mode` plus the design's `variants` in `write-satellite-content/SKILL.md` and declares concrete per-route keys in each routed subroutine manifest (`per-site` and `dry-run-feasibility` keep their keys minus `llm_provider`; new `prep`, `finalize`, `verify` phase subroutines declare network keys; skill-manifest-only variants are unenforced on routed subroutines). New `routes:` entries map `prep`, `finalize`, `verify`. The legacy blueprint handoff gains `mode: per-site`.
- D9 Deletion removes `scripts/llm/` (including the replay cache under `test/fixtures/llm/`) and `scripts/per-site-dispatch.ts`, drops `llm_provider` from SKILL.md and all six subroutine inputs blocks, and migrates the two importing tests to recorded body files. The subroutine catalog and its count test are updated together.
- D10 Audit `buildPayload` filters shingled pages to slugs listed in the site's `weave-manifest.json`; a missing or unreadable manifest halts `WEAVE_MANIFEST_MISSING`. Structural digests and URL slugs are unchanged.
- D11 The pool smell check is `.claude/skills/_shared/scripts/pool-smell.ts` exporting `scanPools(poolPaths, providersPath)` plus CLI. It derives every file from the `PoolPaths` fields (for `archetype_pool` kind, all `<name_pool_dir>/*.json`), keys only copy fields (`topics`, `question`, `neighborhoods`, `scopes`, slug values, provider names), and builds the phrase key from the first five non-numeric word tokens. Prep runs it before any write and halts `POOL_SMELL_FAILED` naming pool and reason. `acceptance.test.ts` replaces its inline scan with a call using `skillPoolPaths`.
- D12 Update-cycle sharing lives in `scripts/update-units.ts` (choice-validity check used by prep, finalize, verify; brief `update`-block builder). All ledger mutations go through `updateNetworkLedger` from `satellite-ledger.ts`, never direct ledger writes. Prep resolves pending ideas per affected site (rejections via `setIdeaOutcome`, never halting), deletes stale choice files so batch-lane create re-emits those choice units, and omits fully-applied page units and valid choice units. Finalize is the single sequential writer of `link-plan.json`/`dilutors.json` via temp plus rename; a verify repair round reruns finalize before judging, so same-phase refresh edits settle first.
- D13 Phase-close tests stage a minimal fixture `satellite-network-v2` blueprint with hook state and handoffs, and run the real `advance-phase` `parallelizable` branch for content-writing and the `repairs_with` branch for content-verify. Prep and finalize close from completion.
- D14 The criterion 13 run uses the checked-in fixture network through the C3 lane on the subscription with one seeded fault in one page; the report lists every command and artifact path, the one-page repair, and the passing rerun.

## Acceptance criteria (from brief.md, condensed)

- AC1: worker skill exists with parent, 14 kind units, repair kinds, per-mode reads, `claude-opus-5-5`/`medium` (framework-mandated batch-worker pin; see D1).
- AC2: prep writes briefs, manifest, `_batch-assignments.yaml`; 10-site by 12-page fixture yields 20 single-site batches capped at 8; literal design manifest through create resolves `work.items` paths with no doubled prefix.
- AC3: assembly injects links, writes front matter, evidence, diagnostics naming page and paragraph; never rewrites prose; output validates against the page and manifest contract.
- AC4: anchor judgments are session evidence; assembly, finalize, verify reject body-hash mismatch (including recomputed `body_sha256` with stale judgment hash) and changed link targets with a `links` whole-page repair.
- AC5: finalize runs sync and writes per-site `weave-manifest.json`, `refusals.json`, `refusals-explained.md` from page evidence.
- AC6: verify writes the gate-repairs envelope with per-entry `group`, `repairs: []` only on full pass, no file on HALT; unmapped findings block naming the finding; one repair round then finalize plus verify rerun; combined banned-prose plus stale-judgment page yields one `paragraphs` entry, one work item, clean rerun.
- AC7: phase closes run through `advance-phase` on fixture output for both branches.
- AC8: route-aware admission accepts prep/finalize/verify handoffs without the five per-site keys, accepts legacy `mode: per-site`, refuses a legacy handoff missing `persona_path`; brief and evidence schemas published under `data/`.
- AC9: `scripts/llm/`, replay cache, and `per-site-dispatch.ts` deleted; `llm_provider` gone; grep for `anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER` under the skill returns no match; importing tests use recorded bodies.
- AC10: full lane passes on fixture bodies with `ANTHROPIC_API_KEY` unset and a throwing `fetch` trap recording zero calls; missing recorded body fails with a named code and generates nothing.
- AC11: overlap audit shingles only manifest-listed pages; identical 404s pass, one copied editorial page fails.
- AC12: one pool smell script over every `PoolPaths`-derived pool plus providers, numeric-token-dropping key; acceptance test uses `skillPoolPaths`, prep uses `networkPoolPaths`; numbered pools fail, shipped hvac pools pass.
- AC13: real C3 subscription run with seeded fault, one-page repair, passing rerun, command and artifact report.
- AC14: update refresh units: one `review_only` unit per page idea set, no rerun units, positional ids per cycle, `SOURCE_CHANGED` guards in prep and assembly with no write, missing-idea evidence yields `paragraphs` repair.
- AC15: dilutor ideas: `SOURCE_MISSING` on zero occurrences, two spanning ideas yield two choice units with both swaps on the shared page in capped batches, concurrent assembly leaves plan files byte-identical, `null` choice rejects `NO_REPLACEMENT_CHOSEN`, mixed page plus choice ideas yield one unit each, swap repair runs on published Markdown with full anchor judgments, stale choices re-judge against new bodies.
- AC16: `hooks:typecheck`, `hooks:verify`, `framework:verify:core` pass.

## Ordered file and criterion checklist

1. `write-satellite-content/scripts/content-weaver-contract.ts`: add `pageBodySha256`, anchor validation, extracted review checks. Covers AC3, AC4, AC6.
2. `write-satellite-content/data/page-brief.schema.json`, `data/page-evidence.schema.json` (new). Covers AC2, AC3, AC4, AC8.
3. `write-satellite-content/data/weave-manifest.schema.json`: contract shape with `generation`, `links`, `anchor_judgments_body_sha256`, `anchor_judgments`. Covers AC2, AC5.
4. `write-satellite-content/scripts/update-units.ts` (new shared validity and brief-block helpers). Covers AC14, AC15.
5. `write-satellite-content/scripts/prepare-briefs.ts` (new). Covers AC2, AC12, AC14, AC15.
6. `write-satellite-content/scripts/assemble-page.ts` (new). Covers AC3, AC4, AC14, AC15.
7. `write-satellite-content/scripts/finalize-network.ts` (new). Covers AC4, AC5, AC14, AC15.
8. `write-satellite-content/scripts/verify-network.ts` (new). Covers AC4, AC6, AC14, AC15.
9. `_shared/scripts/gate-repairs.ts`: add `content-verify` route row. Covers AC6.
10. `.claude/skills/write-satellite-batch/SKILL.md` (new). Covers AC1.
11. `write-satellite-content/SKILL.md`: routes, `mode`, variants, catalog. Covers AC1, AC8.
12. `write-satellite-content/subroutines/`: new `phases/prep.md`, `phases/finalize.md`, `phases/verify.md`, `targeted/repair-paragraphs.md`, `targeted/repair-links.md`, `targeted/repair-review.md`, `units/dilutor-choice.md`; rewrite `validation/anchor-text-probe.md` and `validation/banned-word-paragraph-scan.md` as worker instructions; update `phases/per-site.md` to the zero-API loop; drop `llm_provider` from all six inputs blocks. Covers AC1, AC3, AC4, AC6, AC8, AC9, AC14, AC15.
13. `write-satellite-content/kit/quickref.md`: new modes, zero-API loop, no replay wall-clock. Covers AC1, AC8.
14. Delete `scripts/llm/`, `test/fixtures/llm/`, `scripts/per-site-dispatch.ts`. Covers AC9.
15. `test-audit-satellite-network/scripts/audit-core.ts`: manifest-filtered shingle selection. Covers AC11.
16. `_shared/scripts/pool-smell.ts` (new) and `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` wiring. Covers AC12.
17. `write-satellite-content/test/`: prep, assembly, finalize, verify, admission, negative fetch-trap, update-units, and phase-close tests; recorded bodies replacing replay imports. Covers AC2-AC10, AC14, AC15.
18. Audit and smell fixture tests for AC11 and AC12.
19. Criterion 13 live run report with commands and artifact paths.
20. Full suites for AC16.

## Agent docs affected (one line each)

- `.claude/skills/write-satellite-batch/SKILL.md`: new forked batch worker for satellite content.
- `.claude/skills/write-satellite-content/SKILL.md`: adds prep, finalize, verify routes with mode variants and refreshes the subroutine catalog.
- `.claude/skills/write-satellite-content/subroutines/phases/prep.md`: new prep route running brief writing plus batch-lane create.
- `.claude/skills/write-satellite-content/subroutines/phases/finalize.md`: new finalize route running sync plus manifest and refusal writes.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md`: new verify route writing the gate-repairs envelope.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`: new repair resolving all listed items on a page.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md`: new repair re-judging every anchor of the final body.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-review.md`: new repair for methodology, front-matter, and review-page checks.
- `.claude/skills/write-satellite-content/subroutines/units/dilutor-choice.md`: new unit subroutine choosing one pool replacement per dilutor idea.
- `.claude/skills/write-satellite-content/subroutines/phases/per-site.md`: legacy route rewritten onto the zero-API brief, body, assembly, finalize loop.
- `.claude/skills/write-satellite-content/subroutines/phases/dry-run-feasibility.md`: drops `llm_provider`, keeps feasibility behavior.
- `.claude/skills/write-satellite-content/subroutines/validation/anchor-text-probe.md`: rewritten from model call to session judgment instruction.
- `.claude/skills/write-satellite-content/subroutines/validation/banned-word-paragraph-scan.md`: rewritten to script detection with session paragraph rewrites.
- `.claude/skills/write-satellite-content/subroutines/validation/preflight.md`: drops `llm_provider`, admits network routes.
- `.claude/skills/write-satellite-content/subroutines/validation/post-weave.md`: drops `llm_provider`, matches the contract manifest.
- `.claude/skills/write-satellite-content/subroutines/finalize/link-plan-injection.md`: describes script-backed injection via assembly.
- `.claude/skills/write-satellite-content/subroutines/finalize/dilutor-injection.md`: drops `llm_provider`, describes script-backed injection via assembly.
- `.claude/skills/write-satellite-content/subroutines/prep/banned-word-system-prompt.md`: drops `llm_provider`.
- `.claude/skills/write-satellite-content/kit/quickref.md`: documents the batch lane, zero-API loop, and new modes.

No human doc is affected: no file under `docs/`, `README.md`, or `.claude/docs/` references the skill, `llm_provider`, or `per-site-dispatch`.

## Verification

- `git grep -n -i -E "anthropic|llm_provider|LLM_CAPTURE|LLM_PROVIDER" -- .claude/skills/write-satellite-content` returns no match.
- `git grep -rn "scripts/llm\|per-site-dispatch" -- .claude/skills/write-satellite-content` returns no match.
- New skill tests: `bun test ./<path>` per file under `write-satellite-content/test/` (the `./` prefix is required for bun to match the file).
- AC10 negative: `ANTHROPIC_API_KEY` unset with `fetch` replaced by a throwing trap; trap records zero calls.
- `bun run hooks:typecheck`, `bun run hooks:verify`, `framework:verify:core` pass; if any is red, reproduce on a clean base checkout before classifying as pre-existing.
- `bun run contracts:verify`, `bun run skills:scan`, `bun run sections:scan` pass with the new skill and routes.

## Credentials

None. The design names no credential variable and the brief needs no API key or env value; `ANTHROPIC_API_KEY` must be absent (AC10). The only references are inside `scripts/llm/` and its tests, which this leaf deletes or migrates. No env check applies and there is no human-only blocker.

## Open limitation

The `satellite-network-v2` blueprint file is owned by blueprint-route and absent here, so AC7 closes run against a staged fixture blueprint, not the shipped route table. Separately, the batch cap stays 8; the paired 8-vs-12 comparison from Q7 is out of this tree by design.

## Dependencies

No execution ordering: every producer module above is present in the worktree. Merge ordering still follows the leaf's `blocked-by` (plan-script, gate-repairs, phase-advance).

## Implementation notes (2026-09-27)

- Test hermeticity (refines every test-bearing step): new tests build fixture networks under `os.tmpdir()` and never write to the checked-in fixture tree, the worktree's live `.spec/`, or repo-rooted `seo/` paths. Where skill code resolves spec paths, tests point `TEST_SPEC_ROOT_ENV` at a tmp dir. Handoff and log dirs for batch-lane calls live under tmp.
- AC13 live run (refines D14): runs on a tmp copy of `.claude/workspaces/seo/satellite-network/test/fixture-network/`; the checked-in tree stays clean and the report lists tmp artifact paths.
- Phase-close tests (refine D13): stage isolated hook state plus a fixture blueprint file; no live `.spec` mutation.
- New tests are `bun:test` files run from the worktree root as `bun test ./<path>` (revised 2026-09-27: `bun ./<path>` does not execute `test()` calls on this Bun version; the `./` prefix is still required).

## Repair notes (check.fix round 1, 2026-09-27)

- Refused client links are omitted from the manifest (finalize mirrors assembly's matching-refusal rule); a refused page verifies clean (review-B F1).
- NO verdicts with a matching recorded refusal verify clean; bare NOs still flag (review-B F2).
- Swap-mode assembly loops over every applied dilutor idea (review-B F3).
- Swap repairs hash the published body as-is; the worker docs carry a no-injection command variant (review-B F4).
- Repair entries carry `unit_type` and `evidence_path`; repair-mode `path` existence is waived for `dilutor_choice` units only (review-A F2, review-B N4).
- The legacy `per-site-content-weave` phase declares `inputs: {mode: per-site}` (review-A F1).
