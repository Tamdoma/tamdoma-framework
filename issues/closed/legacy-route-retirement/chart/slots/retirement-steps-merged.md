# Retirement steps: merged

Read 2026-09-28. Raw rounds: retirement-steps-A.md, -B.md, -C.md.

## Findings

- F1 Two old networks are named: `my-aesthetic-doctor-2026-q3` (#69, #70, #85) and `hoboken-nj-aesthetics-2026-q3` (#73, #74). Neither consumer repo is on this machine, and no report says either was deployed. The operator must supply the inventory and each network's ledger state. (B,C) Missing inventory blocks exceptions, migration and deletion, not the instruction change. (B)
- F2 Live text still authorizes legacy rebuilds: `runbook.md:106-114` (rebuild procedure), `:156` ("stay on v1", tools unchanged), lock Q12 in `satellite-network-simplify/forks/legacy-retirement.md`, update-loop Q40. (A,B,C) B adds `runbook.md:6,12,44-45,85-86`, the legacy-scoped-style brief, the v1 blueprint entry via `enter-blueprint.ts:15`, `admin-satellite-resume`, `republish.ts:3` and `dev-anonymize-dom/SKILL.md:47,53`.
- F3 Nothing may be deleted yet. In-flight builds still need the tools, blueprint-route criteria 1 and 6 keep the v1 manifest byte-identical and resumable, and the framework updater removes absent framework paths from consumers on their next update (`run-factory-update.ts:852`, #45). (A,B,C) Shared website tools such as `dev-build-astro` need a caller audit before deletion. (B)
- F4 v2 cannot take an old network today. Domains are fine (`domain_mode: existing_domains`, `adoptExistingZone`). Routes are not: `network-plan.ts:572-578` draws a fresh sitemap from the seed, and no input takes an existing one. There is no 0.3.0 to 0.4.0 ledger upgrade (`build-record.ts:3,34`). A legacy site has no deployed snapshot, so drift checks do not protect it. The persona is regenerated, so the published business name would change. (B,C) The renderer itself can keep existing paths when valid sitemap and content artifacts exist (`site-dist.ts:245,434,444`). (B)
- F5 live-replay is at `implement` again, run 9 pending after three upstream defects today. A pass proves plan through review only. Deploy is proven only by update-replay, which waits on cadence-apply, update-discard and live-replay. (B,C)
- F6 v2 ships no raster photos, so migrated sites lose images. This ties to open fork renderer-nav-chrome/v2-photos. (C)

## Questions

- Q1 What stops new legacy builds now?
  - (A,C) Text only: rewrite the runbook legacy sections, add a supersession line to lock Q12 and update-loop Q40, say which in-flight build may finish. No code, no deletion.
  - (B) Text plus an enforced cutoff: refuse new v1 entry and legacy rebuild or reentry outside a recorded list of runs allowed to finish.
  - Pitfall (C): text does not stop an agent resuming by habit through `admin-satellite-resume`. Pitfall (B): an entry-only guard misses an already-selected v1 session, and consumers on an older release skip a new guard until they update.
- Q2 How do old networks enter v2?
  - (A,B,C) One framework migration path that keeps exact domains, routes, content and the published name, upgrades the ledger to 0.4.0 with an explicit renderer pin, and bootstraps the snapshot. Proven on a 0.3.0 fixture, then on one real network.
  - Foreclosed by the carry: rerunning `network-plan` and hoping for the same slugs.
- Q3 Who runs each move?
  - (C) The operator, as one runbook step per network. A framework leaf cannot touch consumer trees, and deploy is operator-owned.
  - (B) One task per network in its consumer repo with a named owner, rollback baseline and receipt. Operator runbook execution where no code is needed.
- Q4 What proves "moved"?
  - (A,B,C) Exact URL parity between the live sitemap and the v2 build, compared as exact paths. (A,B,C) Same business name, ledger 0.4.0 with build records, snapshot present, renderer audit and gate passing. (C) Before and after receipts on the live domain, known non-sitemap and redirect routes included, and a tested rollback to the old deployment. (B)
- Q5 When may migration start?
  - Taken says once live-replay passes. (A) C adds that live-replay does not prove deploy, so the operator may also want update-replay merged first. (C)

## Delivery shape (A,B,C)

1. Cutoff leaf now, independent of live-replay.
2. Migration leaf, blocked on live-replay (and update-replay if chosen). Human prerequisite: the network inventory.
3. Per-network moves, operator-run.
4. Deletion leaf last, after every named network is moved. Human prerequisite: operator confirms all moves.

## Sources

- Practitioner: Ian Cartwright, Rob Horn and James Lewis, Patterns of Legacy Displacement, 2024-03-05. Martin Fowler, Strangler Fig Application. Replace at seams, remove legacy last. (B,C)
- Primary: Google Search Central, Changing your hosting (same URLs), updated 2025-12-10, and Site move with URL changes. Test the copy, keep URLs, verify after cutover. (B,C)
- Empty searches: no consumer directory for either network under /home/ivan, no sitemap import or slug pin in the planner, no ledger upgrade, no route parity tool. (B,C)

## Rebuttal corrections

- F1: no runtime ledger, config or network directory was found in the inspected local trees. Location, deployment and in-flight status remain unknown. (B)
- F4: normal planning cannot guarantee the published name or routes survive. Networks without a v2 baseline lack snapshot drift protection. Neither is verified per network. (B)
- F5: run 9 failed on `client_link.body_link_planning` (`report.md:191`). The leaf resumed after that. "Deploy is proven only by update-replay" is C's finding. (B)
- Delivery: migration support can be built and tested while live-replay proceeds. Only production moves wait for live-replay. (B) Per-network moves are operator runbook steps (C) or consumer-owned tasks (B).
- Deletion waits until a complete inventory is reconciled, every admitted run has finished, and every network has moved, not just the two named ones. (B) Deletion scope: `dev-build-astro`, `dev-anonymize-dom`, `write-network-link-plan`, `design-fill-image-slots`, the v1 manifest, wrapper, phase-input map, per-site CLIs, the legacy branch in the contract readers (`audit-core.ts:313-314`, `preflight/index.ts:44-55`, `run-network.ts:184`, `resolve-gate.ts`, `write-satellite-publish-cadence/SKILL.md:65`), and rewriting blueprint-route criteria 1 and 6 and `test-satellite-network-blueprint.ts`. (C) Shared website tools need a caller audit first. (B)
- Migration touches merged v2 code in `network-plan.ts`, which content-batch, plan-script and update-replay tests exercise. (C)
- Q4: before and after live receipts, non-sitemap routes and a tested rollback are B's. Any dropped route gets a 301 in a redirect map, and parity keeps that map empty. (C)
- F6: the v2-photos link is A's. C noted migrated sites lose images, the #73 and #74 outcome already accepted for v2.
