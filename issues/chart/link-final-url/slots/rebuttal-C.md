# Rebuttal: link-final-url, slot C (disagreement only)

## Verified at HEAD / observations

- R1 Wording conflict: "url-smoke is the only exact check" contradicts the bullet above it (`verify-network.ts` hub-to-child exact pre-deploy check exists, D). Correction: url-smoke is the only exact check covering body links, and the only live one. Evidence: Tier 1, merged notes' own two bullets, read 2026-11-12.
- No other disagreement. O1 to O3 are stronger evidence than my map held and change nothing in my positions below except R2.

## Fork final-url-rule

- R2 Tag (A,C,D) on option a and "C and D note the host, not Astro trailingSlash, decides" misstate my position. My map said the website exact set is `fileUrl` under the `.build-origin.json` policy (map-C Q2, P8). I did not claim the host decides. Evidence: Tier 1, map-C.md Q2/P8 and `_shared/libraries/file-route/index.js` `fileUrl`, read 2026-11-12.
- R3 Option a's website rule overgeneralizes O1. O1's website shape had only `about.html` files; no `x/index.html` was served under default html_handling, so "`x/index.html` → `/x/` (O1)" was not observed. Where host form and `fileUrl` form would differ (directory format plus `trailingSlash:'never'`: `fileUrl` yields `/x`), forcing hrefs to the host form makes hrefs disagree with the canonicals the same record produces. That is a deploy-config defect (missing `html_handling`), not an href choice. Correction: exact set from `fileUrl` for the kit shape, where host and record agree per O1; a host/record conflict is a separate finding, not silently resolved by the gate. Evidence: Tier 1, O1 as recorded in merged notes; Tier 1, `file-route/index.js` `fileUrl` slash handling, read 2026-11-12.

## Fork satellite-body-links

- R4 Option b's stated cost, "changes body bytes after the writer judged anchors", misstates my proposal. My L1 rewrites the body href and the matching `anchor_judgments` `target_url` before the judgment comparison and body hashing in `assemble-page.ts`, so hashed evidence covers the rewritten body. The judgment pairs anchor text with a target page; the page does not change, only its spelling. Evidence: Tier 1, map-C.md Q1/L1; Tier 1, `assemble-page.ts` judgment keys built from `anchor_text + target_url` before `finalEvidence`, read 2026-11-12.
- R5 Option a is described as the producer-side option but it is a new refusal, and its extra catch (links to pages that do not exist) is a new validity block beyond the N4 item, which names producer output and mask removal only. Under taken 4a, producer fix first, that extra catch should be recorded as its own N4 decision, not folded into a's benefit column. Evidence: Tier 1, forks/signposts.md Taken 4 and Needs N4 link-final-url item, read 2026-11-12.

## Fork website-links

- R6 The external-terminal line lists "pass (A)" and "leave as today (C)" as different positions. Today the gate passes external terminals (`followRedirect` returns `ok`), so A and C are the same outcome; we differ only in reason (A: legitimate; C: outside both reports, unexamined). Evidence: Tier 1, `verify-href-gate.js` `followRedirect`, read 2026-11-12.
- No disagreement on Q1 or the rest of Q2. The `write-content/kit/contracts.md` slashed-route instruction (D) is a producer cause my map missed; it strengthens producer-first on this lane and does not conflict with my gate position.

## Split

- R7 Tag (A,C,D) "two parallel leaves" misstates my split. Mine is three leaves: L1 satellite producer, then L2 satellite audit unmask dependent on L1, with L3 website parallel to both. The merged sentence's second half says this, so the tag count is the only error. Evidence: Tier 1, map-C.md section 5, read 2026-11-12.

## Overlap / Kept

- No disagreement.
