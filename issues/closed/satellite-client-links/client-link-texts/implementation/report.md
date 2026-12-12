# Implementation report: client-link-texts

## Refresh

- Start: branch at `aeea01d5023987b1b1029787079bda73d999b634` = `origin/main`; fetch moved nothing.
- After implementation commits: rebased onto `origin/main` `833d2601beb00e6300dc78424845ac9603e28348` (prior base `aeea01d502`, prior head `71314df7d4`, rebased head `75507d5eeb`, no conflicts). Final head after two fix commits plus a trailer-only citation commit (same tree, verify receipt reused): `31a2295aae`.

## Changed files and reasons

Product (commit `ca68918125`, rebased):

- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts`: `planSitePlacements`/`assignSiteAnchors` moved here from network-plan with identical halt messages; new `placementInputs` builder and `listedClientLinkSites`; `allocateSiteLinks` takes `clientAnchorText`, required for off-rank branded/partial_match (`MISSING_REQUIRED_INPUT` naming `client_anchor_text`), rank branded keeps the client name, naked the host, exact_match the page title.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`: `ClientLinkSite`/`ClientLinkWord`, optional `client_links` on the eligibility file and judgments, `client_name` + `client_link_sites` on plan-source fit input only, `clientLinkSitesForPreview`, `missingClientLinkWords`, freeze validation of words against the listed set in `buildEligibilityFile`.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`: moved functions deleted; fresh-plan fit load refuses `PLAN_FIT_MISSING_WORDS` naming the site when a bound file lacks listed words; judged words passed to the allocator. Update runs never read the words.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts`: bound input passes the page source; judgments parse `client_links`; `--check --pages plan` prints `MISSING_WORDS <site>...`.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `evidenceVerdict` gains a `missing_words` verdict under plan-source check, printed `MISSING_WORDS <site>...` at exit 4.
- `.claude/skills/arch-discover-providers/schemas/dilutor-eligibility.schema.json`: optional `client_links` entries (`site_id`, `anchor_text`, `reason` required).
- `.claude/workflow/scripts/run-satellite-live-replay.ts`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`: hand-built fit files seed words for listed sites.

Writer override removal (commit `c5030484ee`):

- `content-weaver-contract.ts`: `effectiveClientAnchor` and `assertClientLinkSourceParity` deleted whole.
- `assemble-page.ts`: `prepareBodyLink` uses the planned `anchor_text`; `client_anchor_text` leaves the draft type.
- `page-evidence.schema.json`: field removed, so a stale draft is refused `EVIDENCE_SCHEMA_INVALID` naming it.
- `capture-review.ts` (recorded fixture) and `write-satellite-batch/SKILL.md`: no override reference remains.

Fix commits: `75507d5eeb` preview tolerance for `ANCHOR_MIX_UNPLACEABLE`; `690f62ddae` site_type cast for skills:typecheck; `d9b44ce4ff` test-census reason file.

Docs (commit `8ce4e3b0d7`): finalize/dilutor-fit subroutine (whole-network choice, branded words carry the client name, words+reason in judgments), arch-discover-providers SKILL artifact shape and verdict routing, arch-plan SKILL fresh-plan gate, anchor-allocation.md anchor-words section.

Tests: steps added in dilutor-fit.test.ts (criteria 1, 2, 4), link-allocator.test.ts (criterion 3), network-plan.test.ts (synthetic listed set, criteria 3 and 4 fresh-plan cases); assemble-page.test.ts override case replaced by planned-verbatim and stale-field refusal cases and content-weaver-contract.test.ts override case deleted in the same commits (criterion 6, trailers in both commits); fit-helpers seeds words on plan-source seeds; config-pools.json gained `anchor_distribution` + `persona_angle`, which re-seeded the build-pools draws, so observations-pools.json gained slug pools for every archetype and plumbing-plan-baseline.json was re-recorded for the eligibility file and three listed sites' link plans (criterion 2/3 outcome, named in the baseline note).

## Criterion proofs (all on rebased head `d9b44ce4ff` unless noted)

1. `bun test ./.claude/skills/arch-discover-providers/test/dilutor-fit.test.ts` — pass: preview asserts `client_name` once from config and every listed entry's site/about/type/placement; synthetic listed-set case in network-plan.test.ts (naked footer + rank absent) passes.
2. dilutor-fit.test.ts freeze cases — pass: frozen file keeps `client_links` verbatim; missing words, blank reason and unlisted site each refuse naming the site.
3. link-allocator.test.ts — pass (18 tests): planned words verbatim for branded footer/home and partial_match home, rank branded is the client name, naked is the host, missing/blank planned words refuse; network-plan criterion-3 case — a listed site's link-plan `anchor_text` equals the seeded fit words.
4. dilutor-fit.test.ts --check case (`MISSING_WORDS` + site) and network-plan.test.ts criterion-4 case (`PLAN_FIT_MISSING_WORDS` + site, no link plan written) — pass.
5. Kept suites on old-shape files, unchanged and passing: recorded-fit-pages (recorded preview/freeze/check round-trip, build-pools --check recorded on a hand-written old-shape file), predeploy-dilutor-swap, network-plan update keeping the recorded anchor text (full network-plan suite, below).
6. assemble-page.test.ts draft-mode cases — pass: partial_match emits planned `anchor_text` verbatim with no draft field; a draft carrying `client_anchor_text` is refused `EVIDENCE_SCHEMA_INVALID` naming the field. `effectiveClientAnchor` is absent (grep clean outside transcripts).
7. Model choice, no test: B reads `subroutines/finalize/dilutor-fit.md` (whole listed network in view, evidence is the criterion-1 fields, branded words carry the client name, words+reason recorded) and the frozen `client_links` shape from the criterion-2 runs. Unproven: quality/variety of live model words and branded-contains-name in live output. Rerun trigger: first live production fit run after land; no paid run bought here.

## Commands run (targeted suites, bun test unless noted)

All on the leaf worktree; results at the stated heads.

- link-allocator.test.ts: 18 pass (pre-rebase head).
- arch-discover-providers dilutor-fit.test.ts: 4 pass; rerun on final head 11 pass with recorded-fit-pages.
- build-pools.test.ts: 44 pass (after fixture updates).
- pool-parity.test.ts: 30 pass.
- network-plan.test.ts full: 105 pass, 35.52s wall (pre-rebase head; rebased head reran the criterion cases).
- site-draws-preview.test.ts: 18 pass (after baseline re-record).
- assemble-page.test.ts draft-mode cases: 3 pass; content-weaver-contract.test.ts: 49 pass.
- recorded-fit-pages + predeploy-dilutor-swap: pass (81 across 4 files incl. link-allocator and dilutor-liveness).
- prepare-briefs.test.ts: 33 pass. verify-network.test.ts: 169 pass.
- readable-outbound-links-e2e, about-titles-plan, topic-ownership-plan, topic-facts, topic-facts-snapshot, rebalance-dilutors: pass (after the unplaceable-mix tolerance).
- homepage-chain-spine.test.ts: 8 pass. client-voice-spine + backlink-audit-spine: 232 pass.
- `bun run skills:typecheck`: green after the site_type cast.
- `akrogon verify` on `d9b44ce4ff`: setup 0, cheap 0, green; receipt reused by tree on the trailer commit. Earlier reds: skills:typecheck (site_type) and check:test-census (reason file), both fixed above.
- Criteria-red probe (`akrogon run-check --name criteria-red`): C1 client_name PASS, C3 PASS; C1 listed-set check reports `client_link_sites=[]` because the probe config's mix is unplaceable (partial_match desired, no home site — the planner's own assignment halts it, preview now lists nothing per the tolerance note in plan.md), and its C6 check compares against a return value from the deleted function, so both probe checks are defective against the implemented contract. The kept tests above prove criteria 1 and 6.

No command sized minutes or longer except `akrogon verify` (setup+cheap completed within the run; see implementation/check-*.log lines).

## Known limitations

- Live model words (quality, variety, branded-contains-name) are unproven until the first live fit run; seeded fixture words prove nothing about choice.
- Held disagreements from design.md stand unchanged (rank sites repeat the client name; branded words may add place/focus so the recorded anchor mix may stop describing the real link).

## check.fix pass (merge-exit F2)

Recorded failing command (merge run `1fbcd9a5-aa66-4cec-a726-13d640d67550`, attempt `8d53095e-2b50-49cb-a06c-d13bc70e0b79`): `bun run framework:verify` then the named-failure rerun `framework:rerun`; both red on three tests — satellite-trial "the restored pilot trial can preview its first plan" and provider-paths-cwd criterion 3 (build-pools and dilutor-fit `--check --pages plan`), failing output `HALT: PLAN_FIT_MISSING_WORDS: site-1: ... redo the fit step` / `MISSING_WORDS site-1 site-3 site-4`. Rejected run: patch_base `833d2601beb00e6300dc78424845ac9603e28348`, reviewed head `31a2295aaeff6e520b451ca6135d2f9d5c7db26f`. Prior reviewed base/head: `833d2601beb00e6300dc78424845ac9603e28348` / `31a2295aaeff6e520b451ca6135d2f9d5c7db26f`.

Refreshes in this pass: `833d2601be` -> `6cb68672d0` (head `31a2295aae` -> `0ffc11b47c`, clean), then `6cb68672d0` -> `20396d3268` (clean). No main-delta file overlaps the criterion-proof surfaces.

Reproducing command on rebased head `0ffc11b47c` (base `6cb68672d0`): `akrogon run-check --name f2-repro` running the satellite-trial first-plan test — red with the recorded `PLAN_FIT_MISSING_WORDS: site-1` halt (`implementation/check-f2-repro-1796934870603-3489009.log`).

Repair (handed recorded model choice, done by A as writer with F2's harm as evidence; no test added): staged the snapshot under `$TMPDIR`, ran the real `dilutor-fit --preview --pages plan` (binding, pages and citations byte-identical to the record), chose words for the three listed sites with the whole network in view — site-1 partial_match/home `family-run Tucson plumbers`, site-3 branded/footer `Cottonwood Plumbing & Drain (Tucson)`, site-4 branded/home `the Cottonwood Plumbing & Drain team`, each with a reason from its listed about/type/placement — added them to the recorded judgments verbatim, froze and checked (`OK 75 pages`) through the real CLI, copied the three fit files into the snapshot, rehashed their manifest entries, and documented the refresh in the snapshot README. Commits: `a664c5a5d2` (snapshot refresh, after rebase; `2db75466de` before) and `6e7e41f6e9` (plan baseline re-record for the two staged fit copies).

Before commit `0ffc11b47c` (rebased reviewed head), after commit `6e7e41f6e9f1cbe5d6d574daa5f4a2c8d8773c2e`.

Rerun (base `20396d3268`, head `6e7e41f6e9`): `akrogon run-check --name f2-rerun` narrow reproducer green (trial first-plan + provider-paths-cwd criterion 3, `check-f2-rerun-1796934914990-3514447.log`); `akrogon run-check --name f2-consumers2` all nine snapshot-consumer suites green, 80 pass (`check-f2-consumers2-1796934971531-3521822.log`); `akrogon verify` green on `6e7e41f6e9` (setup 0, cheap 0).
