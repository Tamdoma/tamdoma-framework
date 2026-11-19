# Review A: snapshot-page-reuse

Base: `513133c1e0e9aa8fab4de7d18913c5e4077a31ae`. Reviewed head: `d6106c832f35cf9134fa1601dc886f46d78797ab` (3 commits: tests `5e01fea1a`, product `f90999392`, doc `d6106c832`).

## Scope of the diff

- `.claude/skills/_shared/scripts/site-draws.ts` — `coveredSiteIds` computed in the `recordedSitemapPaths` scan (snapshot path wins over the artifact fallback), covered record ids + QA identities seeded into the exclusion sets before the draw loop, covered draw branch filtering the recorded sitemap by the pre-decision emitted `planned_slug` set, `generateSitemap` skipped for covered sites, `siteOwnership` gated off the covered path, header comment updated.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — six criterion tests + two rewrites per plan D12.
- `.claude/skills/arch-plan-satellite-network/SKILL.md` — one update-mode sentence.

## Judgment

The implementation matches plan D1–D12 and the design's binding decisions:

- Covered predicate is exactly `snapshotPath !== null && existsSync(snapshotPath)` → `recordedPath === snapshotPath`; the artifact fallback never covers (design 1).
- The pre-decision emitted filter equals the post-decision one on recorded pages — a replayed `planned_slug` is already emitted, and a newly planned slug can never name a recorded page (the `snapshotSlugs` arm rejects it first). Verified against `resolveSiteIdeas`.
- `resolveSiteIdeas` still receives `snapshotSlugs` = the full recorded set, so a pending idea slugging an emitted page reports 'deployed page' as before.
- Reservation lands inside the existing pre-loop scan, before any draw; per-site exclusion snapshots at call time mean loop order cannot leak (condition-trace row 4).
- `checkDrift` semantics preserved: `drawnCount` equals the filtered count, the positional compare passes by construction, appended pages stay a tail-only set, and schema/link-plan/slot-plan/dilutors still compare (design 4). The atomicity rewrite plants a link-plan anchor mutation the unchanged arm still catches.
- `plannedFitSites` untouched per D7; `dilutor_counts` unchanged formula over reused+appended per D5.
- No deletion of `retained_url_slugs`/title-carry paths per D6 — they still serve artifact-fallback (uncovered) sites.
- `SiteDrawResult`/`previewSiteDraws` signatures unchanged; `record_draws` on covered sites derives from the filtered drawn set, matching criterion 6's equality (verified green).

Evidence: `akrogon verify` green on `d6106c832` (recorded in `implementation/report.md`); all 8 criterion tests green on the rebased head (`check crit-all-final: 0`, `check-crit-all-final-1795032706170-2031392.log`); full `network-plan.test.ts` 119/119 (`check network-plan-full: 0`); `site-draws-preview.test.ts` 14/14; `skills:typecheck` clean. Head-red for criteria 1–4 recorded in `plan.md`.

Test-vs-criteria mapping: every done-criterion has a named test asserting its exact result; the two rewrites cite the design reason (decision 4 replaces the false "changed pools halt" expectation; the atomicity drift source moves to the link-plan per decision 5). `Test-Change:` trailer on `5e01fea1a` names the changed file and reason.

Docs: `SKILL.md` new sentence is accurate; no `AREA.md` touched; `site-draws.ts` header describes the new behavior. No other doc names the update-mode draw (the kept-persona paragraph in `SKILL.md` remains true and now pairs with the draw sentence).

## Findings

### Fixes

None.

### Nits

- **N1 — criterion-3 disjointness assertion is vacuous inside its own fixture.** In both C3 tests the doctored peer sitemap (site-3 = site-2's bytes) already seeds every covered identity into `excluded*` before site-1 draws, so the pre-loop covered reservation added by this leaf is redundant within the fixture: deleting it would keep C3 green. The criterion's named outcome (fresh ∩ covered = ∅, covered keeps all) is still asserted and verified, and the plan's condition trace records that a deterministically red disjointness fixture is impossible (forcing the collision starves the post-fix pool). Concern: a future reservation regression has no catching test. Promotion evidence: a fixture where no peer strips the covered ids — e.g., site-3 doctored to site-1's identities so site-1's filtered pool still contains site-2's — could fail disjointness on a reservation break; it is nondeterministic, so this stays a Nit.
- **N2 — `plan.md` references the pre-rebase test SHA `ed4548877`.** After two refreshes the commit is `5e01fea1a`; `implementation/report.md` records both renumberings correctly. Doc staleness only.

## Operator actions

None.

## Count audit

No paid, live or model launches in this leaf; all proof is `bun test` on synthetic fixtures. Nothing to audit.

## Verdict

`nits` — implementation faithful to plan and design, all criteria proven on `d6106c832`; N1 is a coverage gap worth recording, not a blocking defect.
