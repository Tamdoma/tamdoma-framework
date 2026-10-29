# Rebuttal, slot C (disagreement only)

Evidence tags: `[measured]` = run in scratch 2026-10-28 (my map-C measurements, /tmp `rh-*`). `[code]` = read at HEAD `867f672f9`, 2026-10-28. `[git]` = history checked 2026-10-28.

## #447 site-design tests

Two missing points, no factual dispute with E1 or E2:

- M1: B's wiring adds only site-design.test.ts to `test:homepage-design`, which leaves `check-site-design.test.ts` still unwired. That file is 10/10 green and holds CLI negative cases beyond a positive exit-0: template missing `{{{body}}}`, chrome missing `{{{nav}}}`, body-less chrome, footer client-link placement (3 cases), home-placement link absence, carrier-less package, contact-form action. `[measured]` B's `design-instructions.test.ts` cover (accepted as B measured) settles deleting red 2. It does not, as stated in the merged map, dispose of these 10 cases. If they are duplicates, the cover needs naming per case. If not, the file must be wired. The merged map does not flag either requirement.
- M2: On D-a, B's stated reason against a guard is "unknown backlog, wider scope". That holds against A's all-files version only. The ratchet needs no census: it refuses just files new since base and unreached, using `baseTree`'s full `git ls-tree`, `coreCoverage`, and the existing `allowedOrphans` set, all already in verify-aliases.test.ts. `[code]` So D-a is really three different costs, not guard-versus-backlog: none (hole stays), ratchet (stops growth, legacy untouched), absolute (a hand-copied list of about 149 currently unreached files inside a test, which the standing-design rule against copied file lists cuts against; my census count `[measured]`, approximate).
- M3 (minor): The merged map drops the CLI pitfall. On a site root with missing inputs the save-check CLI crashes with a `SiteRenderHalt` stack instead of printing a `SITE_PACKAGE_*` line. `[measured]` Adjacent to #447, seed separately, not leaf scope. `none` on the rest of this section.

## #460 receipt pin

One missing cost and one missing limit. E3 accepted as stated:

- M4: B's ship-source option is not just a test change. As the merged map states, "the recorder copies its source on future captures". That recorder path in `run-gate-receipts-live.ts` only executes on a live capture, so the change is either proven by a fresh live gate run (a real model run under the standing-design recorded-output rules, read 2026-10-28) or it ships unproven until some later re-record exercises it. The presence skip is two lines in the test and was proven the same day in both shapes: consumer snapshot sim 3 pass with the pin skipped, framework-history sim 3 pass with the pin active. `[measured]` This proof-cost asymmetry is absent from the merged map.
- M5: The merged map lets ship-source read as strictly stronger tamper resistance. It is the same class as the git pin. `[measured]` The current pin catches the one-field hand-patch that actually happened (hash only, `3ab005ff2`) and not a two-field patch (hash plus `source_revision`). Ship-source likewise falls to editing the shipped source copy plus the hash in one diff. The real difference is only where the pin can run (everywhere vs history-bearing repos), not how much tampering it resists.

## #461 release strays

none. (One correction to my own map, not to the merged map: B's `/*/scratchpad/` pattern does input-block the observed session-dir layout, which my map-C wrongly treated as inexpressible. `[code]` gitignore anchoring, against the measured path `773ba851-.../scratchpad/...` `[measured]`. This drives my D-d position below.)

## Split

none.

## Final positions

- D-a: Ratchet (C). Refuse only test files new since base and reached by no verify step, minus `allowedOrphans`. No backlog triage, no 149-entry list.
- D-b: B's cover and B's script, both files. Delete red 2 against the already-wired `design-instructions.test.ts` cover, and add site-design.test.ts and check-site-design.test.ts to `test:homepage-design`. No new script. The script name will not match the library; function over form.
- D-c: Visible presence skip (C). Skip test 3 only when `git cat-file -e <source_revision>^{commit}` fails. Proven in both sims; ship-source's recorder half cannot be proven without a fresh live capture.
- D-d: Ignores only (A/B), using B's pair `/*/scratchpad/` and `__pycache__/` in the framework block, plus `git rm` of both strays. No release-build refusal: measured rate is 1 slip in 45 "add issues" commits `[measured]`, and git itself enforces both ignore patterns on the broad-add path that caused it.
