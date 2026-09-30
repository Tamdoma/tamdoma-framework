# Repair R1: privacy reservation + endpoint collision coverage (B-F1, B-F8)

## 1. Goal

Close the two reservation gaps: always reserve the offer privacy route (B-F1) and detect endpoint source routes (B-F8). Refines plan D8/D9 and check-fix notes.

## 2. Numbered acceptance criteria

1. `reserveOffer` for slug+variants now reserves routes `/<slug>`, `/<slug>/v/<variant>*`, `/<slug>/disclaimer`, `/<slug>/thank-you`, `/<slug>/privacy`, and `sitemap_urls` including `/<slug>/privacy`. Unused declared entries are gate-inert (the gate skips declared routes and only checks candidate locs against declared URLs).
2. Collision checks cover the privacy route against other offers and the built site like any route.
3. The built-site route scan recognizes `.astro`, `.md`, `.mdx`, `.ts`, `.js`, `.mts`, `.mjs`, `.cjs` in file (`<rel>.<ext>`) and directory (`<rel>/index.<ext>`) forms. Rationale: Astro file-based routing routes every such file, so treating each as a route is correct, not over-inclusion.
4. New fixture `test/offer-reservation/endpoint-collision/`: `src/pages/offer-b.ts` with a prerendered GET handler exists, reservation refuses with kind route naming `/offer-b`, and `offers.yaml` stays byte-identical.
5. Existing reservation fixtures updated to the privacy-bearing expectation; all pass. `test/offer-scoping/` still passes (touch it only to fix red caused by this change, else leave it).
6. `offer-reservation.md` documents the privacy route and the endpoint source forms.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/reserve-offer.ts` (buildEntry, routeInBuiltSite)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md`
- `.claude/skills/dev-build-astro/test/offer-reservation/run-fixtures.ts` (runner to extend)
- Leaf `plan.md` check-fix notes B-F1/B-F8 (binding decisions copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Wave 1.
Owns: `scripts/reserve-offer.ts`, `subroutines/prep/offer-reservation.md`, `test/offer-reservation/`, and `test/offer-scoping/` for fallout fixes only. No other file.
Consumes: nothing. Produces: privacy-bearing reservation shape consumed by G1's hand-written gate fixture (shape spelled out here; no landing dependency).

Interfaces: `OfferEntry.routes` gains `/<slug>/privacy`; `sitemap_urls` gains it too. Reservation result JSON unchanged otherwise.

## 5. Do-not, reasons and exceptions

- Do not add gate fixtures; G1 owns `test/fixtures/unchanged-output/`. Reason: independent picks. Exception: none.
- Do not change the gate or deploy-core; other units own them. Reason: same-file conflicts. Exception: none.
- Do not weaken any existing collision (slug/folder/route/built-site refusals stay). Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. `reserve-offer.ts` for criteria 1-3: extend `buildEntry` routes/sitemap_urls; extend `routeInBuiltSite` extensions + index forms. Derive fixture expectations before code.
2. `test/offer-reservation/` for criteria 4-5: new endpoint-collision case (show red on unfixed code first: reservation wrongly succeeds), update clean/collision expectations for privacy.
3. `offer-reservation.md` for criterion 6: privacy route + endpoint forms.
4. Run `test/offer-scoping/` runner; fix fallout only if red.
5. Run section 7 command.

Advisory size: about 4 files and under 16 turns.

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
