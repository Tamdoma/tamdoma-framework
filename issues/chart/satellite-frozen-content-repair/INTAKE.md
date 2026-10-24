# Intake: satellite-frozen-content-repair

## Scope

Destination: satellite content written or placed before a rule change can be repaired through existing routes, without hand edits or false evidence.

- #362 no way to replace a dilutor before deploy
- #368 networks written before 1.10.2 carry body h1s the verifier does not flag
- #369 photo-gate `keep` keeps inline placements whose page body changed

## Provenance

- GitHub: Tamdoma/tamdoma-framework#362
- GitHub: Tamdoma/tamdoma-framework#368
- GitHub: Tamdoma/tamdoma-framework#369
- Operator: 2026-10-22 door message

## Source: Tamdoma/tamdoma-framework#362

# Satellite network has no way to replace a dilutor that stops responding after content is frozen and before deploy, so network-build halts DILUTOR_LIVENESS_UNVERIFIED with no repair route

Source: Tamdoma/tamdoma-framework#362
URL: https://github.com/Tamdoma/tamdoma-framework/issues/362

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

Network `sun-aesthetic-2026-q4` (satellite-network-v2) rebuilt all 10 sites on renderer 1.9.1 with `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network sun-aesthetic-2026-q4 --upgrade <file>`. The run halted at the site-8 audit:

```
HALT NETWORK_BUILD_FAILED site=site-8 ... DILUTOR_LIVENESS_UNVERIFIED
```

The dilutor is `https://www.mercerisland.gov/community/page/city-overview`, cited on site-8 `eastside`. The same URL is cited on site-10 `lake-washington`, so site-10 would halt the same way. On 2026-10-19, site-10's audit (`site-10/08-audit/audit-report.md`) recorded the URL as live with a 200. On 2026-10-21, both the audit fetch and `arch-discover-providers/scripts/probe-source.ts` get a 403. The site's home page returns 403 too, so the host is probably blocking this IP rather than the page being gone.

The network is past content-finalize and is in network-rendered-review. I found no supported way to replace that one dilutor before deploy:

- `dilutor_refresh` is the only swap mechanism (`lib/update-cycle.ts`, applied by `write-satellite-content` `repair-links.md` / `units/dilutor-choice.md`). Its cycles are opened only by `write-satellite-publish-cadence` `cycle-commit.ts`, and that script requires a completed `09-deploy` record and the deployed snapshot (D9, ~line 199-208).
- When `network-plan.ts` re-plans, it keeps the live `dilutors.json` verbatim (~line 978-984). Its snapshot check halts with `dilutor entries changed beyond recorded swaps` (~line 363) when dilutors change without a recorded swap.
- The blueprint's `entry_phases` is `[review-prep]` only, so the operator cannot re-enter content phases.
- The liveness check counts 401/403/429 as unverified and has no bypass, by design.

So any dilutor that dies or gets blocked between the fit/eligibility run and deploy blocks the whole network. The only remaining routes are waiting, or hand-editing frozen content (`dilutors.json`, brief, body, evidence, page, weave and content manifests) on every site that cites the URL.

## Location

`.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md`, `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`, `.claude/skills/write-satellite-publish-cadence/scripts/cycle-commit.ts`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`entry_phases`). Framework release 47d21200, Linux.

## Reproduction

1. Finish content for a satellite network.
2. Make one cited dilutor URL return 403 or 404 before deploy.
3. Run network-build (or a renderer upgrade rebuild). The audit halts `DILUTOR_LIVENESS_UNVERIFIED` and nothing in the workflow can swap the URL.

Seen once, 2026-10-21.

## Expected behavior

A pre-deploy network has a supported way to replace a dilutor that fails liveness, from the same eligible set, that keeps the hash chain valid.

## Urgency

Network-build and any later rebuild halt for every site that cites the dead URL. External pages die or get blocked at any time, so any network with a long gap between content and deploy can hit this. Workaround: wait and retry if the block is temporary. If the page is truly gone, the only route is hand-editing frozen content on every citing site.

## Suspected cause

Dilutor replacement was built only for the post-deploy drip lane (`dilutor_refresh` through `cycle-commit.ts`, gated on a `09-deploy` record). The pre-deploy lane treats dilutors as frozen after planning (`network-plan.ts` keeps them verbatim and halts on unrecorded changes). The blueprint offers no re-entry before review-prep. Together these leave no path for a dilutor that goes bad between fit/eligibility and deploy.
Whose view: agent, from reading the code and the halt.
Files read: the Location files above, plus `write-satellite-content/subroutines/targeted/repair-links.md`, `units/dilutor-choice.md` and `write-review-copy/subroutines/lanes/satellite.md` (which keeps every dilutor link target). These are installed copies in the consumer repo, not the destination source.
Not inspected: whether `write-satellite-content` targeted repair can be dispatched pre-deploy with a manually recorded swap. A supported pre-deploy swap entry point would disprove this.
Related reports: Tamdoma/tamdoma-framework#313 (liveness 403 caused by the audit user agent, closed. Different here: Bun's default UA in probe-source.ts also gets 403). Tamdoma/tamdoma-framework#347 (no way back to content phases from the human gate, closed. Related gap, but about copy edits, not dilutor swaps). Tamdoma/tamdoma-framework#188 (publish-cadence could not run on a real network, closed). Searched Tamdoma/tamdoma-framework, all states, queries "dilutor" (limit 30), "DILUTOR_LIVENESS_UNVERIFIED", "dilutor swap", "replace dilutor", "dead dilutor", "dilutor refresh", "dilutors.json pre-deploy" (limit 10 each), plus my reports created since 2026-10-19 (limit 40).

## Source: Tamdoma/tamdoma-framework#368

# Satellite networks written before 1.10.2 halt BODY_H1_PRESENT at network-build, but content-verify reports 0 repairs, so the write-satellite-content route named in the halt cannot fix the bodies

Source: Tamdoma/tamdoma-framework#368
URL: https://github.com/Tamdoma/tamdoma-framework/issues/368

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

After updating to renderer 1.10.2 (framework release 620d7d54), network-build on `sun-aesthetic-2026-q4` halted `BODY_H1_PRESENT` on site-1. 123 bodies, written before the #343 fix, start with a `# Title` line (site-1 15, site-2 14, site-3 14, site-4 16, site-5 6, site-6 8, site-7 13, site-8 8, site-9 29, site-10 0). The halt text says: "Repair those bodies through write-satellite-content: assemble-page.ts refuses a body h1."

`write-satellite-content`'s content-verify (`verify-network.ts`) has no body-h1 check, so it passes these pages with 0 repairs and generates no repair units for them. The halt points to a route that cannot reach the defect. The operator escaped by re-entering at content-review and running the `write-review-copy` satellite lane by hand, with a custom handoff to delete each h1 line, reassemble and finalize. Content-verify then passed with 0 repairs and the BODY_H1_PRESENT halt cleared.

## Location

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` around line 856 (BODY_H1_PRESENT halt text)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- Blueprint satellite-network-v2, phases content-verify and network-build. Linux, not Windows.

## Reproduction

1. Have a satellite network whose bodies were written before #343 and start with `# Title`.
2. Update the framework to 1.10.2 and run network-build with `--upgrade`. It halts BODY_H1_PRESENT.
3. Run content-verify. It passes with 0 repairs.

This happens every time on such networks.

## Expected behavior

The repair route named in the halt can fix the flagged bodies, or the halt names the route that can.

## Urgency

Medium. It affects every network built before #343 that updates to 1.10.2. Workaround: re-enter at content-review and run the write-review-copy satellite lane with a hand-written handoff, then content-verify and the photo gate (see the separate photo-gate report filed alongside this one).

## Suspected cause

The #343 fix added a render-time BODY_H1_PRESENT halt and an `assemble-page.ts` refusal for new writes. Content-verify's checks were not extended to flag an h1 in already-assembled bodies, so no repair unit can ever be produced for existing pages, and the halt text routes the operator into that lane.

Whose view: agent.

Files read: `site-dist.ts` (lines 835-860) and a grep of `verify-network.ts` for h1 checks (none found). These are the installed framework copies in the consumer repo.

Not inspected: whether another verify script outside `verify-network.ts` flags body h1.

Related reports: Tamdoma/tamdoma-framework#343 (closed, the original double-h1 defect whose fix added this halt; it does not cover migrating existing bodies). Searches on Tamdoma/tamdoma-framework, state all: "BODY_H1_PRESENT" (limit 10, none), "verify-network h1" (limit 10), and author @me created:>=2026-10-20 (limit 20).

## Source: Tamdoma/tamdoma-framework#369

# Satellite photo-gate --reply keep keeps inline "<block-index>:before|after" targets unchanged after page bodies lose a block, so photos silently move to a different paragraph

Source: Tamdoma/tamdoma-framework#369
URL: https://github.com/Tamdoma/tamdoma-framework/issues/369

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

On `sun-aesthetic-2026-q4`, a content-review rerun removed the leading h1 block from 123 page bodies to clear the 1.10.2 `BODY_H1_PRESENT` halt. Inline photo targets in `06-images/photos.json` use `<block-index>:before|after` and counted that h1 as block 0. `photo-gate.ts --reply keep` is documented as the step "used after a content-review rerun changed page bodies under placed photos". It re-reads the existing entries unchanged and only re-validates and re-hashes them, so 31 inline photos would have been placed one block lower, next to different text, with no halt or warning.

The operator avoided this by building a placements file with those 31 targets lowered by 1, checking that each target hit the same block text as before, and running `--reply done --placements`.

## Location

`.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (`replyEntries`, around lines 360-380, and the header comment around line 17). Blueprint satellite-network-v2, phase network-photo-gate. Linux, not Windows.

## Reproduction

1. Place an inline photo with target `N:after` on a page.
2. Rerun content-review and remove or insert a block before block N.
3. Run `photo-gate.ts --reply keep`. It passes, and the photo now renders next to a different block.

Expected to happen every time block counts change before a placed target.

## Expected behavior

`keep` either keeps each inline photo attached to the same block content, or halts when a placed target's block content changed.

## Urgency

Medium. Photos move silently, and no gate after keep compares the photo position with its old context. Any content-review rerun that adds or removes blocks is affected, including the 1.10.2 h1 removal on every network written before #343. Workaround: rebuild placements by hand with `--reply done --placements`.

## Suspected cause

`replyEntries` returns the existing `photos.json` entries verbatim for `keep`, and the recorded `_content_hashes` are recomputed from the new bodies rather than compared with the old ones. Nothing ties a block index to the block content it pointed at when it was placed.

Whose view: agent.

Files read: `photo-gate.ts` (header lines 10-30, lines 360-420). This is the installed framework copy in the consumer repo.

Not inspected: the entry/target validators (U1) and the renderer's inline-photo placement.

Related reports: none found. Searches on Tamdoma/tamdoma-framework, state all: "photo-gate block index" (limit 10), "photo-gate keep" (limit 10), and author @me created:>=2026-10-20 (limit 20). Filed alongside the BODY_H1_PRESENT/content-verify report from the same run.

## Source: operator 2026-10-22 door message

/chart-issues Look at the newly pulled issues. Use slot B as a consultant, categorize them, consolidate them and find the best, most elegant solutions that don't bloat the code. Elegance, simplicity and scalability. I give you full permissions to work on autopilot.

## Agent findings

Base: main `6a8e5a85b`. Maps and rebuttal: `issues/chart/hook-evidence-integrity/slots/map-merged.md`, `map-B.md`, `map-rebuttal-B.md`.

- #368: `write-satellite-content/scripts/verify-network.ts` (`:421`, repair-kind map `:99`) should call the shared `findBodyH1s` (`.claude/shared/satellite-markdown/body-h1.ts:23`) and map `body_h1` to the existing paragraph repair. The renderer halt text is at `site-dist.ts:848-858` and the assembly check at `assemble-page.ts:334-335`. (A,B)
- #369: `photo-gate.ts` `keep` (around `:356`, `:364`) should refuse when an inline-placed page's body hash changed and name the pages and the `done --placements` route. No fuzzy remap and no hash refresh into false evidence. The #368 repair changes bodies on existing networks, and this guard exposes that. (A,B)
- #362: reuse the update-cycle swap semantics with a pre-deploy finalized-content baseline. `run-drip-cadence.ts:199-208` needs a deploy baseline, `network-plan.ts:363` rejects unrecorded swaps, and content-review re-entry already exists (`satellite-network-v2.md:10`). No liveness bypass. (A,B)

## Source: operator 2026-10-23 door message

yes, fix the mechanism first, then test it, and then continue charting until we're done with all the issues. Full autopilot. Use slot b as the consultant all the time.
