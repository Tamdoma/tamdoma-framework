# Design: recorded-citation-refresh

## Binding decisions, verbatim

From issues/chart/recorded-plan-fit/forks/recorded-fit.md, Taken. A's pick under autopilot 2026-11-02 (not operator words).

Q2: on a recorded network `build-pools.ts --check` validates `citations.json` only and runs the fit evidence verdict against recorded pages, update cycles or not; no pool needs, no redraw. Build mode appends accepted new citation observations, deduped case-insensitively against the frozen file, through the existing probe gate and body builder; old entries and `pools/**` byte-identical. After an append `--check` exit 4 names fit, then facts. Runbook remedy order: citations refresh, fit, topic-facts, rerun the remedy. SKILL.md route and `discovery/search-pools-citations` name the recorded-network refresh. Rejected: top up and rebuild pools (moves planned slugs), separate script or flag (second copy of probe rules), hand-edit.

Q1 (consumed, owned by recorded-fit-pages): Recorded = the ledger `phase_log` holds a `completed` `network-plan` entry; then every config site's `03-ia/sitemap.json` must load, else halt naming site and file; otherwise today's draw.

Q4: repair route only; recorded QA pages stay.

Exclusions: the page-selection function, the recorded marker, the digest count and the evidence verdict's expected pages are delivered by recorded-fit-pages (blocked-by); this leaf calls them and adds no second marker. Candidate selection in the openers belongs to fair-share-candidates. No change to topic-facts binding or capture.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Interpretation: a bug fix that removes a rebuild from a recorded network's path. Criterion 1 is the red-first reproduction on a recorded network fixture with undersized QA pools (the same fixture shape recorded-fit-pages builds, reused), failing on main with `FROZEN_POOLS_INVALID` and passing after. Criteria 2-3 run `build-pools.ts` at its CLI with an observations file holding one new probed citation, one already-frozen URL in different case, and for criterion 3 one probe-failing entry; byte comparisons read the files themselves. Criterion 6 is held by the existing `pool-parity.test.ts` cases; no duplicate is added. Criterion 7 is a text change checked by review. Probes in observations are recorded data; no outside call. Proof commands: `bun test --isolate` on the touched test files and `bun run framework:verify:cheap` (blocking `checks`).

## Leaf architecture

Owned surfaces:
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`: `main`, `runCheck`, `parityGate`, branching on the recorded marker before `planSites`/`expectedFiles` and before the redraw. Recorded check: `checkPoolFile` and `assertPoolsSmellClean` on `citations.json`, then the evidence verdict, facts verdict and `shortageLines` on the recorded pages and counts, on every recorded network (the `cycles.length > 0` early return does not apply there). (D) Recorded build: read the frozen `citations.json`, filter `observations.citations` to URLs absent case-insensitively, `assertCitationsAccepted` on those, build them with the existing citations body builder from `buildFiles` (Open for the plan: extract the citations part so both modes share it), merge after the frozen entries, `checkPoolFile` and `assertPoolsSmellClean` on the merged file, atomic write of `citations.json` only.
- `.claude/skills/arch-discover-providers/SKILL.md` route text and `subroutines/discovery/search-pools-citations.md`: on a recorded network the citations collection runs as a refresh without the `EMPTY` condition and without other pool kinds.
- `.claude/workspaces/seo/satellite-network/runbook.md` `predeploy_dilutor_swap` and `rebalance_dilutors` paragraphs: the refresh order.
- Tests in `arch-discover-providers/test/`.

Consumers of changed state:
- `dilutor-fit.ts` and `topic-facts.ts` read `citations.json` through `readPlanCitations`: appended entries keep the frozen shape.
- `topic-facts.ts` `factsStaleAxis` binds citations: an append makes facts stale on purpose; the route names its rerun.
- `prepare-briefs.ts`, `verify-network.ts` load facts without the binding: unchanged.
- `pool-parity.test.ts` `update rebuild previews candidate pools with the existing peer state` runs build mode after a completed plan: Open for the plan: that test's expectation changes with the recorded branch; rewrite it to the recorded contract with its reason, keep its unplanned cases.

Excluded: re-probing frozen citations (dilutor liveness audit owns liveness), removing or correcting frozen citations, any pool other than citations.
