# Review A: ranked-list-rule

Base: `a66a2ff9ec711419565eec9f9e3231fe7c995a12`. Reviewed head: `daca29297`.
Verify: `verify cheap: 0`, leaf green; receipt `8ed7602f` reused on the amended head (tree `2f27ba39` identical to the verified tree).

## What I checked

- `ranked-list.ts` is a verbatim move of the audit's walk (line-for-line identical to the deleted `audit-core.ts` body); `isRankedListHeading` holds today's canonicalization.
- `audit-core.ts` keeps `checkLinkPayload` and every reason code untouched.
- `assemble-page.ts` check runs only inside `swaps.length === 0`, gated on `effectiveLink !== undefined && injectionRefusal === null && page_kind === 'topn_list' && slug === brief.planned_topn_slug`, emits before the findings gate, uses the renderer's markdown-it options, and normalizes both sides of the URL comparison to the audit's `link_target_mismatch` semantics (`daca29297` fixes U2's raw-URL comparison).
- `one-client-link-e2e-runner.ts` dynamic-imports the shared finder in the runner's own idiom and keeps `descendsFrom`; the strict `text === 'ranked-list'` check is correctly widened to the audit's heading rule.
- Template sentence and repair-links line landed verbatim as quoted in `implementation/report.md`.
- New tests pin all four brief done-criteria shapes (4 refusal cases + 5 pass/skip guards + 10 finder cases); reds recorded before product code; `Test-Change:` trailers on both test-file-touching commits (`979a13d93`, `20d09ad21`).
- Downstream consumers checked: `contact-page-e2e` fixture emits `## ranked-list` + sentinel for `slug === planned_topn_slug` (assembly stays green); `readable-outbound-links-e2e` topn fixture uses footer placement (check skipped by design); `fixture-ctx.ts` rank placement emits `## ranked-list`; `check-link-payload.md` contract unchanged; no AREA.md in the diff.

## Findings

Fix: none.

Nits:

- N1 — `audit-core.ts:12` still imports `NodeType`; its only use moved to the shared module, leaving a dead import. Deferred: biome counts it info-level among 19k existing diagnostics; consequence is a one-line cleanup any future leaf can fold in. Promote to a Fix only if lint starts gating on it.
- N2 — `ranked_list_section_missing` conflates a missing heading and a heading separated from its list; both need the same repair text and the audit reports `position_mismatch` for both, so reporting cost is nil today. Noted for the repair surface only.

## Docs review

Two agent-facing files changed per plan (`page-kind-topn_list.md`, `repair-links.md`); claims match the implemented check. No human doc or index pointer affected.

## Verdict

ready
