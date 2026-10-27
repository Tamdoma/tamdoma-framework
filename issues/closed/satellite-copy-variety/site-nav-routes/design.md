# Design: site-nav-routes

## Binding decisions, verbatim

### Nav composition (forks/nav-composition.md)

A's pick under autopilot, 2026-10-26: 1a. Item counts and labels are not forced to differ; selection and order come from the site's direction. Pinned pooled sites keep `sectionRoots`. Reason: changes the shape, not only the words, with truthful links. Rejected: 1b (still the same set), 1c (unchecked destinations). Dissent: none (A,B).

### Chain (A, autopilot, 2026-10-26; corrected after leaf review, A,B)

No chain spine applies: each leaf's model output is consumed only by code the same leaf owns. editorial-direction's direction file is read by its own gate, brief builder and repair inputs. site-nav-routes keeps the nav selection in `chrome.json`, which the prep session writes and `site-dist.ts` reads, and which build freshness already hashes (`_shared/libraries/build-record.ts`). network-copy-review's verdict is read by its own routing. `homepage-chain-spine.test.ts` inspects `buildSteps()` metadata only, so a proof that needs a stage to run uses `executeSteps` in `run-fixture-network.ts`. (A,B)

Operator locks: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer."; "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."; "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."

Not carried: forks/outline-source.md, forks/voice-inputs.md, forks/identity-reason.md, forks/contact-naming.md, forks/copy-check.md, forks/part-label-check.md belong to other leaves of this issue.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: the nav selection is part of the prep session's model output; proof uses hand-written `chrome.json` fixtures through the real gate, chrome parser, verify and `site-dist.ts` in the fixture render stage run by `executeSteps`. (A,B) The nav rule is stated once in the prep and chrome instructions and read by the validator. Stays unproven until the live run: whether real sessions pick different, useful menus.

## Leaf architecture

- Owned: `_shared/libraries/chrome-copy.ts` (ordered nav selection in `chrome.json`; `sectionRoots` stays for below 1.12.0; parser accepts the selection), `write-satellite-content/subroutines/shared/chrome-copy-instruction.md`, the nav step in `subroutines/phases/prep.md`, `write-satellite-content/scripts/check-chrome-set.ts` and the chrome checks in `verify-network.ts` that today pass section roots as required routes (B review F1), the omitted-root reachability check in `verify-network.ts`, `dev-render-satellite/scripts/site-dist.ts` nav input on 1.12.0, hand-written `chrome.json` fixtures. (A,B)
- One nav rule, read by the prep instructions, `check-chrome-set.ts`, verify and `site-dist.ts`: routes exist in the sitemap, are not `noindex` (existing invariant in `chrome-copy.ts` and `dev-render-satellite/scripts/render-page.ts`), are unique, and every section root left out is linked from the home page. One version resolution decides selection versus section roots for all of them. (A,B)
- Freshness: the selection lives in `chrome.json`, which `build-record.ts` already hashes, so no new freshness input is added. (A,B)
- Open for the plan: the ordered format inside `chrome.json` (an ordered route list beside `nav_labels`, or ordered `nav_labels`).
- Item count and labels are not forced to differ. Labels stay in `chrome.json` `nav_labels`.
- Excluded: nav markup and visual variants (renderer-package-cutover, site-design-contract), footer links.
