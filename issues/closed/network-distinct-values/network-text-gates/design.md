# Design: network-text-gates

## Binding decisions, verbatim

Source forks: issues/chart/network-distinct-values/forks/scope.md, forks/text-check.md and forks/closing-pass.md. Operator answers are the operator's words. Lines B1 to B9 and C1 to C12 are the bindings of the chosen options as the fork files record them. Lines tagged (A) are slot A's decisions that the operator did not pick.

- Scope, operator 2026-11-10, verbatim: "1a, 2a, 3a, 4 - i dont want to run any paid tests fir this. Maybe just one,". Q1 = 1a: the draws and their refusals stay. Foreclosed: 1b, 1c. Q2 = 2a: one collection rule for all authored text with its source, exact repeats across sites fail, the repair goes to the source. Foreclosed: 2b, 2c. Q3 = 3a: sameness of structure in different words is not this chart's. Foreclosed: 3b. Q4 = 4a (answered in the text-check round): each leaf adds its own slim 10-site case inside a suite the merge check runs. Foreclosed: 4b, 4c. Paid tests for this chart: none.
- Text check, operator 2026-11-10, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7a". The questions this leaf carries:
  - Q1 = 1a. The rule reads source files. It runs when the page text is done and once more in a closing pass before the build, when every source exists. The repair goes to the owner of the string. Foreclosed: 1b (built pages, owner guessed), 1c (two readers that can disagree).
  - Q4 = 4a. On a network still being built the rule applies in full and old repeats go through the normal repair. Foreclosed: 4b, 4c.
  - Q5 = 5a. An unreadable peer surface fails the comparison. Foreclosed: 5b.
- B1. Only the closing pass may report the network clean. Each run point names the sources it expects (1a).
- B2. One authored field shown in several places is one string, compared by its source field (2a).
- B5. Live sites are read-only comparison input and never receive a repair (4a, 5a).
- B6. A spent package repair allowance keeps today's stop for the operator. The rule adds no reset (4a).
- B7. Peers are every ledger site not being worked on, except states `archived` and `aborted`. A required peer surface that cannot be read is an input failure naming site and surface, never a repair on the peer. Required surfaces come from the accepted page set, the phase and the renderer contract, not from which files exist (5a).
- Closing pass, operator 2026-11-10, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 7b".
  - Q1 = 1a. The build runs the complete comparison before it builds anything and refuses on a repeat. Foreclosed: 1b (skippable by entry at the build), 1c (a new phase).
  - Q2 = 2a. The refusal names the finding and the step to go back to. Nothing dispatches automatically. Foreclosed: 2b.
  - Q3 = 3a. Every writable carrier gets the finding, as today. Foreclosed: 3b.
  - Q4 = 4a. Existing fact marks only. Foreclosed: 4b.
  - Q5 = 5a. A live site with no update cycle is a read-only peer. Foreclosed: 5b.
  - Q6 = 6a. On a live site inside an open update cycle only the pages the update writes or changes can receive a repair. Foreclosed: 6b, 6c. B's standing dissent: B read B5 strictly and leaned to 6c.
  - Q7 = 7b. The review step also refuses. A recommended 7a. Foreclosed: 7a as the only cover, 7c.
- Handoff review, operator 2026-11-10, verbatim: "1b". The review offered the contracts as written (1a), the same with designer button and link words allowed to repeat when shorter than 4 words (1b), or no handoff (1c). 1b: text of a button or link in a design package is compared from 4 words, like other package text. Package headings stay compared at any length. This changes B4 for that one source only. Foreclosed: 1a, 1c.
- C1. The complete comparison sits in `render-sites.ts` `renderSites`, before any build write, and covers the whole network even when a subset of sites is built. Direct entry, subset builds and `--dev-source` all pass through it (1a).
- C2. No stored "clean" result. Every caller collects again (1a).
- C3. The design step's network check (`check-site-design.ts --network`) runs on the shared collector in place of `checkNetworkPackageSentences` and never reports the network clean (1a).
- C4. A refusal names both sites, the text, the writable site, the source file and field, the owner kind and the entry phase from the runbook's rework table. One authored field is one finding (2a).
- C6. For a package-owned finding on a writable site the refusal writes `05-design-system/design-review-request.json` with today's merge and allowance. It writes nothing else (2a).
- C7. An alt finding names the site and the exact `photos.json` entry. The route is `network-photo-gate` with a corrected placements reply (2a).
- C11. The review-prep step runs the same complete comparison before it prepares a review, and refuses on a repeat or an unreadable required source with the same report as the build. It stores nothing and reads no marker from the build, so a network built before the rule meets the comparison at its next review entry (7b, with C2). Limit, stated to the operator at the handoff review: a network that is already past review when the rule lands meets neither the build nor review-prep.
- C12. From the observations: the collector reads the text inside raw HTML tags and inline code itself and does not rely on the render refusal, which stays. The package check refuses a CSS `content` value that produces words, `attr()` included, in the stylesheet, `<style>` blocks and style attributes, and keeps glyph strings and `counter()`.
- Signposts, operator 2026-11-09 and 2026-11-10 (forks/signposts.md): remove a whole class of repeat failures first, then run time, then tokens. A fragile part may be replaced by a simpler one when its existing proofs still pass. A guard goes with the part it guarded, and the leaf names what still catches the failure. This repo only. A live network stays as it is, and a network still being built must be able to receive fixes.

Excluded binding decisions, with their owner:

- B3, B4, B8, B9, C5, C8, C9, C10 and the first sentence of C12 (what is collected, roles and length rules, owner kinds, marks, site modes, the early check at content verify, the missing-peer tests): leaf `network-text-inventory`. This leaf calls that leaf's site modes, entries, input failures and repeat groups and decides none of them again.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md, as it applies here:

- Proofs are this leaf's own tests at the real boundary: `renderSites` and `prepareRenderedReview` called on a temporary network the way the existing cases in `dev-render-satellite/test/` and `test-audit-satellite-network/test/` build theirs, and `check-site-design.ts --network` run as a command the way `check-site-design-network.test.ts` runs it. They sit in `test:render-satellite`, `test:audit-satellite-network` and `test:homepage-design`, which the merge check runs. One slim build case holds 10 sites (scope 4a). No runner, pool or fixture factory is built. No model call, no outside call, no browser.
- Criteria 1 to 8 each show one deliberate break turning the proof red. Criterion 5 is proven through the walk forward: the body side is repaired, design prep runs and emits no repair, then the build passes. (A,B) Criterion 7's heading clause is a bug fix and is shown red on the base first.
- Criterion 9 is guarded by the existing build, review-prep and design cases, which pass on the base (forks/closing-pass.md, observation O5).
- Writer and checker share one rule: the designer's subroutines publish `SITE_PACKAGE_RULES` verbatim and `check-design-instructions.ts --check-subroutines` holds them to it. The changed repeat rule and the new CSS rule are written once, in `sitePackageRules`, and the subroutines are updated from it. No designer run is needed for a criterion: every criterion judges the checker.
- An existing expectation changes only with its reason. The cases for `checkNetworkPackageSentences` move to the collector-backed check with the same expected repeats. A deleted case names the case that still catches the same bug.
- Signpost 4a: `checkNetworkPackageSentences` and `packageSentences` go with the package-only comparison they served. What still catches a package sentence repeat is the collector-backed design check (criterion 7).

## Leaf architecture

Owned surfaces:

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `renderSites`: one call to the gate.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, `prepareRenderedReview`: one call to the gate.
- One gate function, in the collector module or a small module beside it, chosen in the plan. Both callers use it.
- `.claude/skills/_shared/scripts/check-site-design.ts`, the `--network` branch. `ReviewRequest`, `REVIEW_REQUEST_SCHEMA` and `mergeReviewRequest` move from this script into a shared library so the gate writes the same request.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, the branch that turns an unconsumed review request into a repair unit (G7). (A,B)
- `.claude/skills/_shared/libraries/site-design.ts`: `checkNetworkPackageSentences` and `packageSentences` go. `sitePackageRules` changes the `SITE_PACKAGE_TEXT_REPEAT` text and gains the CSS rule. `validateSitePackage` gains the CSS check.
- The designer subroutines that publish `SITE_PACKAGE_RULES` verbatim, as `check-design-instructions.ts --check-subroutines` names them.
- Halt code lists and the lines that describe these steps: `dev-render-satellite/SKILL.md`, `test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`, `design-satellite-homepage/SKILL.md` Phase lane, and one line in `.claude/workspaces/seo/satellite-network/runbook.md` under Rework.
- Tests: new cases in `dev-render-satellite/test/`, `test-audit-satellite-network/test/` and `_shared/scripts/check-site-design-network.test.ts`, and the site-design cases for the CSS rule.

The leaf touches nothing under `issues/`. It does not touch `verify-network.ts` or the collector's rules.

Consumed from `network-text-inventory` (its design, Literal interface and R1 to R12): `SiteMode` per site, `TextEntry`, `InputFailure`, `RepeatGroup` with `carriers`, and the role table R6.

The gate:

- G1, what it does (A,B). It compares every compared site of the network. The caller never chooses which sites are compared. The caller passes one thing: the sites this run builds or prepares for review, used only by G2. The gate returns repeat findings, package violations (G5) and input failures. A repeat finding is one repeat group that has at least one carrier (inventory R4). The gate reports every carrier of every lane, since no later check exists (closing-pass Q3).
- G2, required sources here (B7). Every source the site's resolved renderer consumes is required for each site the caller passed, and for each compared site that was already built. For a compared site that is neither, the sources that exist are compared and the inventory's rule decides what is required. A required source that is missing or cannot be parsed is an input failure naming site and file.
- G3, the report (C4, C7). For each finding: the text, then each carrier with its site, file, field, owner kind and entry phase, then the other sites that hold the text with their file and field and why they are not asked to change (plan-owned, renderer-fixed or a read-only site). The entry phase comes from the carrier's lane: `content` gives `content-review`, `photo` gives `network-photo-gate`, `design` gives `network-homepage-design`. An alt carrier names its `photos.json` entry by `page`, `placement` and `target`, and says the way back is the photo gate with a corrected placements reply. One authored field is one carrier (B2).
- G4, the only write (C6). For each `design` carrier on a `writable` site the gate merges a request into that site's `05-design-system/design-review-request.json` with `mergeReviewRequest`, as the design check does today. The design prep's allowance bound and its blocked row are unchanged (B6). Nothing is written under a `read-only` or `cycle-pages` site. Nothing is written for a clean network (C2).
- G5, the CSS rule at the gate (A,B). The gate runs the CSS check of `validateSitePackage` on the saved package of each `writable` site. A hit is a package violation, its own kind of report entry: one site, the file, the rule and the detail, with entry phase `network-homepage-design` and the same request as G4. It is never shown as a repeat with a second site and never as an unreadable source. Reason: a site pinned to a frozen renderer validates its package with that renderer's own copy of the check, and a package saved before the rule never meets the design save check again.
- G6, the same in every mode (C1). `--dev-source`, a subset of sites and a run that enters at the build all pass through G1 to G5 with the same result.
- G7, a request whose repeat is gone (A,B). When design prep meets an unconsumed review request, it asks the collector and the CSS check for the site's current design findings before it emits a repair. A text-repeat or CSS reason that no longer holds is left out. Reasons of other kinds stay. A request with no reason left emits no repair and uses no allowance. Prep stores nothing about this (C2). Reason: the gate writes the request for the package side of a pair, and the operator may repair the other side instead.

Where it sits:

- Build. In `renderSites`, after the `assertBodyBindings` block and before the first write. The first writes today are the phase-log entry `recordPrepassFailure` adds on a favicon plan failure and `ensureNetworkAssignments`. A refusal throws `RenderNetworkHalt` with a new code and the report as its message, and does not call `recordPrepassFailure`, the same as the stale-body halt. `run-sites.ts` prints `HALT <code>` and exits 1 as today. One code for a repeat and one for an unreadable source.
- Review-prep. In `prepareRenderedReview`, after the ledger and config are read and before anything else is prepared. A refusal throws `PrepHalt`, and `main` exits 1 as for every other halt. A refused prep leaves no prep log, as any failed prep today.
- Design check. `check-site-design.ts --network <network_root>` asks the collector for the groups and handles the carriers of lane `design` on `writable` sites: it prints one `SITE_PACKAGE_TEXT_REPEAT` line per carrier, writes the request as today and exits 1. An input failure prints and exits 1 with no request. Carriers of other lanes are left to the build. Exit 0 stays silent and means only that the design lane has nothing to repair (C3).

The CSS rule (C12):

- A `content` declaration passes only when every part of its value is on the allowed list: a string of glyphs only (such as "→", "•", "|"), an empty string, `counter()`, `counters()`, a quote keyword, `url()` of an image, `none` or `normal`. Everything else is refused: a string holding a letter or a digit, `attr()`, `var()` and any other function. This holds in the package stylesheet, in a `<style>` block of chrome or a template, and in a `style` attribute. The same function runs at save, at the build and at review-prep. The rule code is new and named in the plan. (A,B)

State the change alters, its consumer and the decision:

- Build halts before the first write. Consumers: `run-sites.ts` `main` (prints `HALT <code>`, exit 1), the blueprint's `network-build` phase and the operator. Decision: a new halt code on the existing path, no phase-log entry, no build record, no assignment file.
- The design check's inputs. Consumer: `check-site-design.ts --network` lists folders under `<network_root>` and reads no ledger today, and the cases in `check-site-design-network.test.ts` build bare folders. Decision: the check reads the ledger and config for the site modes. The existing cases gain a ledger and keep their expected repeats. A site that is `read-only` stops receiving a request, which today it would get.
- The request file. Consumer: `design-prep.ts` turns an unconsumed request into a repair unit (`isConsumed`), bounded by `DESIGN_REPAIR_ALLOWANCE`. Decision: same file, same merge, `source` as today, and G7: prep drops a text-repeat or CSS reason that no longer holds before it emits a repair. `isConsumed` and the allowance bound are unchanged. (A,B)
- `SITE_PACKAGE_RULES`. Consumers: the designer subroutines and `check-design-instructions.ts`. Decision: updated together. The repeat rule's text tells the designer what the check compares: a literal heading at any length and other literal text from 4 words, against every text of every other site, plan-made page titles such as "Contact" included (inventory R7). (A,B)
- `validateSitePackage`. Consumers: `check-site-design.ts` (save check) and `site-package-render.ts` (the source render path). Decision: both get the CSS rule through the one function. A frozen renderer keeps its own copy, which G5 covers.
- The prep log. Consumer: `initializePrepLog` removes an old log before a run. Decision: unchanged.

Exclusions, with their owner:

- What is compared, the roles, the marks and the site modes: `network-text-inventory`.
- An automatic dispatch of the repair (closing-pass 2b): off route in the chart.
- `RENDERER_VERSION` and the frozen renderers: unchanged. The gate is network code outside the rendered output.
- A network that is already past review when this lands meets neither step (C11 limit). No backfill is built.

`Open for the plan:`

- The exact place in `renderSites` when G2 needs each site's resolved renderer version. `resolveTargetVersions` runs after `assertBodyBindings`. The gate may sit after it when that function writes nothing. This is checked, not assumed.
- Which record says a compared site was already built (ledger state from `built` on, or its build record in `build-record.ts`), and how a `halted` site is read.
- Which sources each renderer version consumes: `PACKAGE_MIN_RENDERER`, `hasSitePackage`, the null `homeDisplay` on a site with no package or no home route, and when `loadPhotosFile` requires `photos.json`.
- How `check-site-design.ts --network` gets the network id for the ledger. `resolveNetworkId` in `site-design-constraint.ts` reads `network.json` or the folder name.
- What the report names as the way back for a carrier page inside an update cycle. The runbook's Rework table is written for the first build, and live sites re-enter through `/satellite-republish`.
- The halt code names, the CSS rule's code, and the format of a report line. A report line must stay readable by a person and carry the fields of G3.
- How the CSS values are read (the stylesheet is already parsed for `SITE_PACKAGE_PINNING` in `site-design.ts`), including escapes inside strings, and which glyphs count as glyph-only.
- How design prep reaches the collector for G7: `design-prep.ts` reads requests per site, and its inputs for the ledger and config are checked in the plan. With `--root` it runs on a fixture with no ledger. (A,B)
- Whether `packageSentences` has another caller before it is deleted.
