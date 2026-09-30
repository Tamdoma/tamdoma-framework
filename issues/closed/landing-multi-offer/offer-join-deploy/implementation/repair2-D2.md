# Repair2 D2: optional privacy routes end to end (B-F11)

## 1. Goal

Split reserved routes into required vs optional so the always-reserved privacy page is gate-allowed but never smoke-asserted, and prove both privacy cases through real reservation plus the real join phase readers.

## 2. Numbered acceptance criteria

1. `reserve-offer.ts`: `OfferEntry` gains `optional_routes: string[]`; `buildEntry` puts `/<slug>/privacy` there (and keeps it in `sitemap_urls`, which is a pure allowance with no existence assertion); `routes` no longer contains privacy. Collision loops cover `[...routes, ...optional_routes]` against other offers and the built site.
2. `deploy-core.ts`: `OfferEntry` type + `offersFileSchema` accept optional `optional_routes` (not required: old files without it stay valid). `declaredAdditionsFor` merges `routes` + `optional_routes` into declared routes. `joinRoutesFor` returns `{ required, optional }` (required = offer routes + other offers' routes + liveness; optional = offer + other offers' optional routes). `fetchJoinRouteStatuses` takes the split: required must be 200; optional passes on 200|404 and fails on anything else (transport errors and 5xx included). All three call sites (`runJoinPrep` known-routes uses required; bring_up and go-live use the split) plus existing tests updated.
3. `offer-reservation.md` documents `optional_routes` and the smoke rule (required asserted, optional tolerated).
4. Gate fixture `15-offer-privacy-route/offers.yaml` uses the new shape (privacy in `optional_routes`); the case still passes.
5. New `deploy-core.test.ts` tests through REAL `reserveOffer` + REAL `runJoinBringUp`/`runJoinGoLive` (stubbed fetch only): shared-privacy case (privacy 404 → both phases pass) and split-privacy case (privacy 200 → both phases pass), plus an optional-500 control (fails). Fail-first: shared case red on unfixed code.
6. Full `deploy-core.test.ts` green; reservation + scoping fixture runners green (no edits outside owned paths; if `test/offer-scoping/` goes red from the shape change, return a mismatch instead of editing it).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (buildEntry, OfferEntry, collision loops)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`OfferEntry`, `offersFileSchema`, `declaredAdditionsFor`, `joinRoutesFor`, `fetchJoinRouteStatuses`, the three join call sites)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (join bring_up/go-live stub patterns)
- Leaf `plan.md` check-fix notes round 2 B-F11 (binding rules copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none (G1/G2 gate code already treats declared routes as skippable; no landing dependency). Wave 2.
Owns: `reserve-offer.ts`, `offer-reservation.md`, `test/offer-reservation/`, `deploy-core.ts`, `deploy-core.test.ts`, `test/fixtures/unchanged-output/15-offer-privacy-route/offers.yaml`. No other file.
Consumes: nothing. Produces: optional-routes contract end to end.

## 5. Do-not, reasons and exceptions

- Do not touch the gate library or other gate fixtures; G2 owns them in wave 1. Reason: independent picks. Exception: none.
- Do not touch `test/offer-scoping/` (R6b owns it this wave); a red there is a mismatch, not an edit. Reason: same-file conflicts. Exception: none.
- Do not weaken existing tests or the smoke rule for required routes. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `reserve-offer.ts` + doc + reservation fixtures for criteria 1 and 3; show the R1 expectations updating cleanly.
2. `deploy-core.ts` split + call sites for criterion 2; `15/offers.yaml` for criterion 4.
3. Tests for criterion 5 with fail-first red on unfixed code (stash the lib change, run, restore).
4. Full `deploy-core.test.ts` plus reservation runner for criterion 6; section 7 command.

Advisory size: about 6 files and under 24 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
