# Rebuttal (Slot C): review-unit, findings-and-exit, inline-html

## 1. Q1 sample (Where slots differ #1) — hidden browser cost & undefined outlier rule in Q1b

- `forks-merged.md` treats Q1b (24 looks from `structure_signature` + `overflow_x_px` + `first_screen.actions`) as cheap without noting that all three come from `page-measure.mjs` `measureOnce` (`EXPR_STRUCTURE`, `EXPR_OVERFLOW`, `site-capture.ts` `EXPR_FIRST_SCREEN`). Running full `measureOnce` on all 134 routes (tab open, 20-step `measureFocusOrder`, `reduced-motion` toggle, `EXPR_CARDS`, JS-off reload × 2 widths) reproduces #793/#827's 280s capture bottleneck—worse if Q3b drops `route-verdicts`.
- `EXPR_FIRST_SCREEN` collects every visible `a[href]`/`button` on the page (including footer links); almost every route has actions at `bounds.top >= 800`. Selecting a "below first screen" outlier requires identifying the hero's main action, which `EXPR_FIRST_SCREEN` does not tag—either restrict the outlier signal to `overflow_x_px > 0` plus hero-section action bounds (structural DOM fact) or keep it in the model checklist.
- **Fix for Q1b:** keep Q1b's structure-set coverage (better than Q1a's first-member, which misses Kenmore/Getzville), but split a lightweight layout-only census pass (no screenshots, no focus-walk, no JS-off reload, no `EXPR_CARDS`) from full tiled `capturePage` on the selected ~24 routes only.

## 2. Q3 reuse (Where slots differ #2) — reject Q3d; missed port non-determinism in Q3b

- Reject Q3d (`no carry`): Buffalo review 5→6 (`2026-11-22-53d91305-...md`) shows re-judging unchanged pages invents fresh nits every round, and full-page scrolled tiles multiply image count even on 24 routes.
- **Missed determinism blocker in Q3b:** `forks-merged.md` flags only looping animations and `timings`, missing three fields in `measured_json` that embed `serveStatic`'s random ephemeral port (`127.0.0.1:<port>`) and will miss cache on **100% of fresh captures**:
  1. `page-measure.mjs` `EXPR_PAGE_DATA`: `request_hosts` records `location.host` (includes port).
  2. `site-capture.ts` `EXPR_ACTION_INVENTORY`: `href` reads `el.href` (full `http://127.0.0.1:<port>/...`), unlike `EXPR_FIRST_SCREEN` which already strips same-origin host to `u.pathname`.
  3. `site-capture.ts` `EXPR_CARDS`: `page_state_before.location_href` and `page_state_after.location_href`.
  Normalize same-origin host/port to pathname (and strip `timings`) before hashing `measured_json`.
- Also clarify carry when Q1b changes which member represents a family: carry keys by `(route, canonical_capture_hash, dependsOn_hash)`, not family slot, so a newly promoted outlier route is never silently carried.

## 3. Stop rule (Where slots differ #3) — HALT Protocol alone fails #829

- `_shared/common-boilerplate.md` `## HALT Protocol` states *"At most 2 repair rounds per check per artifact... Exhaustion is `HALT: INCOMPLETE`... Exhaustion never counts as acceptance."*
- Q3a alone breaks #829 in two directions: (1) a build that fixes major bugs in rounds 1–2 and lands on 5 tiny polish nits in round 3 halts `HALT: INCOMPLETE` instead of stopping cleanly for the operator; (2) a round 1 that leaves only tiny nits still forces a wasted repair round 2.
- Buffalo's `severity` drift occurred because `finished-site-review.md` declared no severity enum; closing it (`blocking` | `advisory` with model-recorded reason in the shared schema, signpost 3a) follows standing-design's model-choice rule.
- **Fix:** combine Q3b (`blocking` vs `advisory`, gate passes with advisories printed in `operator_dispositions`) **and** Q3a (wire Repair Lane + `mini-blueprint-plan.md` to `## HALT Protocol` 2-round / returning-identical-cause `HALT: INCOMPLETE` for stuck **blocking** findings).

## 4. Positional `images[i]` check (Where slots differ #4) — move out of K2

- Remove the `verify-astro-architecture.js` `images[i]` check from K2 (route to K5 `truthful-gates` or a separate `dev-build-astro` leaf). It is a static `.astro` source check against `dev-build-astro/kit/contracts.md` (`SectionImage normalization`), unrelated to browser review sampling, render reuse, or repair exits.

## 5. Who writes a keep-it sanction (Where slots differ #5) & checklist wording

- `.claude/hooks/` has no hook blocking writes to `sanctions.yaml`; the restriction is prose-only in `_shared/schemas/sanctions.md` (`Authoring Rules`). Keeping it strictly human-typed fails real operator-in-chat walks (Buffalo's operator answered 3 decisions in one chat message).
- **Fix:** keep verifier/builder skills strictly read-only on `sanctions.yaml`, and authorize the **orchestrator only** to append an entry verbatim from an explicit operator message in the current turn (`authority: "operator (<date>)"`, quoted words in `justification`). Preserves one home (signpost 1a) and operator authority.
- **Minor correction on Removals ("The checklist is open"):** `finished-site-review.md` uses that line for *framework leaves* adding checklist rows, not for the reviewer inventing runtime names (`c2-tiles`, `copy-english`, `operator-decision` in Buffalo `site-review-53d91305/site-review.json`). Replace with "runtime judgments are closed to the table above (enforced by schema); future framework leaves extend the table."
