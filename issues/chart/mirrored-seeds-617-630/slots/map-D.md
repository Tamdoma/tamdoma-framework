# Map D: mirrored-seeds-617-630

Framework HEAD `bd0c54cfd7` (2026-11-13). Written blind; no other slot map read.
Evidence kinds: [run] = command run at HEAD by D; [read] = file opened by D; [sub] = read by a Haiku subagent with quotes, key lines spot-checked by D where a pick depends on them; [mk] = model knowledge, not looked up.

## Findings

### Reproduction at HEAD

| Id | Report | State at HEAD | Evidence |
|---|---|---|---|
| F1 | #617 sibling hero | Reproduced (code unchanged) | [read] `.claude/skills/_shared/scripts/batch-size-fit.ts` `siblingHeroes` still does `parseSections(...).get('hero')` and throws `SIBLING_HERO_MISSING`. Not run: needs an ecommerce site. |
| F2 | #618 release-strip + clone leak | Reproduced for consumers (code unchanged); passes in the framework repo by construction | [read] `admin-factory-update/test/release-strip.fixtures.ts` `workflowStep` reads `WORKTREE_ROOT/.github/workflows/release-branch.yml`; `release-build.ts` `RELEASE_DROPS` strips that file. `transition-single.fixtures.ts` and `transition-five.fixtures.ts` create `factory-transition-*` and `rmSync` only on the last line, no `finally`. Not run: needs a consumer checkout. |
| F3 | #619 link-plan grep | Reproduced in the framework main checkout | [run] `bun test .../artifact-contracts.test.ts -t "copy is gone"`: 1 fail, 44 lines, all under `issues/` (26 files). It passes in lifecycle worktrees because they are sparse (`!/issues/`), which is why merge checks stay green ([run] `git sparse-checkout list` in `~/.akrogon/worktrees/framework/humanizer-refusals`; merge log `check-verify-1794604183002-22580.log` shows `(pass)`). |
| F4 | #620 URL rule | Reproduced (rule text unchanged) | [sub] old rule in 15 prose files (list in G4). No code enforces depth or the `/services/` prefix. |
| F5 | #621 skills typecheck | Reproduced | [read] `package.json` `skills:typecheck` is a fixed list of 130 files; 522 non-test `.ts` files are tracked under `.claude/skills`. `tsconfig.skills.json` includes `.claude/skills/**/*.ts` but no script uses it. [run] `tsc --noEmit -p tsconfig.skills.json --types bun`: 813 errors, 701 in test or fixture files, about 112 in scripts. |
| F6 | #622 rubric pin | Fixed already | [run] the named test passes (1 pass). Commits `a904c2db53`, `c7eed6702e`, `edbc3b57f5` (leaf label-lines, closed). Residual: `package.json` names `check-unit-outcome-proof.test.ts` in no script (0 matches), so it can go red again unseen. |
| F7 | #623 inline menu script | Reproduced | [read] `dev-render-satellite/scripts/site-package-render.ts` `packageMenuHtml` returns the same literal. [sub] a second fixed script for grouped nav in the same file; frozen bundles below 1.12.0 ship a different fixed script. |
| F8 | #624 live dilutor repair | Reproduced (code unchanged) | [sub] `predeploy-dilutor-swap.ts` `main` writes the withdrawal before `loadSwapContext`, plans ideas only for `ctx.neverDeployed`, exits 0 with `not_covered`. `audit-core.ts` `checkDilutorLiveness` throws on any `challenge` row, no cache, no attestation. `render-sites.ts` `renderSites` runs all 11 per-site checks after every render and `break`s the site loop on the first failure. Not run: live fetch against a third-party host adds nothing. |
| F9 | #625 lighthouse path regex | Reproduced (code unchanged) | [read] `dev-build-astro/test/lighthouse-floor.test.ts` still matches `/lighthouse=(\S+)/`. Not run: needs a checkout path with a space plus Chrome. |
| F10 | #627 dirty tree | Reproduced in the framework main checkout | [run] the named test fails here: `git status --porcelain` has 97 lines (chart working files). Passes in clean lifecycle worktrees. |
| F11 | #628 per-site purchases | Main part fixed already; two remainders open | [sub, spot-checked] blueprint phase now `route: default`, one `purchase-domains.ts` run per network (`e4bc7d8e2c`, `eb7573fdc3`; closed leaves domain-lane/purchase-command and early-check, sources #582 #613). Open: R-a the Cloudflare `error.code` is in `context.error_code` only, not in the site message or the `NETWORK_INCOMPLETE` summary (`settleOutcome`, `runPurchase`). R-b `CF_REGISTRATION_REJECTED` is not in `RUN_SCOPED_HALTS`, so after one declined charge the run goes on to charge the next site. |
| F12 | #629 reserved paths | Reproduced for consumers (code unchanged) | [read] `bun-pin-drop.fixtures.ts` and `project-wrangler.fixtures.ts` clone the live tree and `publishRelease` from it; `run-factory-update.ts` `reservedPaths` refuses `.spec`, `issues` and the marker. Not run: needs a consumer checkout. |
| F13 | #630 bun off PATH | Reproduced by reading; passes on this host | [read] `dev-cf-pages-deploy/test/deploy-core.test.ts` `pathWithoutWrangler` computes `dirs` and never uses it; returns `/usr/bin` plus node's folder. The shim runs `bun`. Here bun is `/usr/bin/bun`. |

### Cross-cutting

- F14. Six reports (#618, #619, #625, #627, #629, #630) hurt in production for one reason: `.claude/skills/write-satellite-content/SKILL.md` section Verification tells the worker to run `bun run framework:verify` inside a consumer during content-finalize. That is the framework's own development suite (core stage alone 521 s in the merge log above). Five other SKILL.md files name it for "the framework migration" (design-create-mockup, design-create-components, dev-build-astro, meta-create-skill, test-audit-technical-seo). [read]
- F15. No open leaf covers any of the 13. `akrogon status` [run]: check-review, humanizer-retirement, topic-theme-fit, form-delivery-other-deploys. Overlaps to respect: closed `library-tests` (unwired test files, relevant to F6 residual), closed `dilutor-liveness` (challenge stays terminal, 2026-10-18 lock, no-bypass promise), closed `renderer-output-signatures` (kept list), `release-hygiene` Q2 (#460 precedent: a framework-only assertion is skipped visibly in consumers).
- F16. #617 and #620 are coupled. `routeParent` groups siblings by parent route. With flat service URLs every service page gets `/` as parent, so about, contact and every service become siblings of each other. [sub]
- F17. #617 detail: the framework's own section libraries rarely name a section `hero` (local service pages `hero-centered`, PDP `product-detail`, national `feature-grid`); `siblingHeroes` has no cap; it is used by the rewrite lane only; `write-batch/SKILL.md` section Work also uses the key's presence as the rewrite marker and makes the worker copy every sibling hero into its log. write-review-copy already has a sibling-repeat pass by `page_type` in batches of 8, but `parallel.md` section Selected-page rewrite does not run it. [sub]

## Groups, forks, pitfalls

### G1 consumer-safe-suite: #618, #619, #625, #627, #629, #630 (first, per the "red on main, update path" signpost)

Shared mechanism: a framework test assumes the checkout it runs in (framework repo, clean tree, no `issues/`, no space in path, bun in `/usr/bin`).

- Q1. Should a consumer phase run the framework's own suite at all?
  - O1 (recommended): remove `bun run framework:verify` (and the two lines above it) from write-satellite-content Verification and the five "framework migration" lines. The phase keeps `run-verification-gates.ts`. Removes the class for every future environment-bound test and saves about 10 minutes or more per finalize.
  - O2: keep it and make every test consumer-proof. Each new test can reintroduce the failure.
  - Could break: O1 drops the only place a consumer notices a broken install. What already catches that: the update path's own checks at `admin-factory-update` time. A practitioner would ask whether any consumer-only fact is proven by that run and nothing else.
  - Needs sheet: O1 changes what a phase reports as residue. Operator's call (pick 4a).
- Q2. Even under O1, which tests still get fixed? Recommended: all six, because #619 and #627 are red in the framework main checkout and #625, #630 fail on framework developers' machines too.
- Q3. #618/#629: how do factory-update fixtures get "a framework repo"?
  - O1 (recommended): one harness helper builds the fixture framework repo from the live `HEAD` tree minus `reservedPaths` (the updater's own function), used by all four fixtures that clone `LIVE_ROOT`/`WORKTREE_ROOT`. `workflowStep` is skipped visibly when the workflow file is absent (the #460 precedent). All temp roots go through one `try/finally`.
  - O2: skip the whole fixture file in consumers. Fewer parts, but the consumer loses the update-path proof it most needs.
  - Pitfall: transition fixtures clone the whole consumer (GBs on tmpfs). The helper should archive only framework-owned paths, which also ends the size problem.
- Q4. #619: `':!issues'` pathspec (recommended, one line) or delete the grep half (the `existsSync` half already proves the copy is gone). Pitfall: a pathspec keeps a history-scan that the next retired path will copy.
- Q5. #627: the test should build from a clean scratch source, not the live tree. Options: O1 pass the driver a `root` that is a fresh `git worktree`/clone at `HEAD` (recommended, keeps the driver's dirty refusal); O2 let print-plan accept a dirty tree (weakens a deliberate refusal).
- Q6. #625: match to end of line. #630: return the filtered `dirs` plus extras (what the unused variable was for).
- Split: leaf `factory-fixture-source` (#618, #629, leak); leaf `portable-tests` (#619, #625, #627, #630; four small independent test edits); leaf `consumer-verify-scope` (Q1, waits on the needs answer). No dependency between them.
- External operations: none. Proof before handoff: a scratch consumer copy under `/tmp/claude-1000/` at a path with a space, with a tracked `.spec/` file and the marker, running `test:factory-update` (the signposts already allow a scratch consumer copy).

### G2 live-dilutor-repair: #624 (late run stop on a live network)

- Q1. What should a renderer upgrade audit?
  - O1 (recommended): the upgrade changes rendering only, so dilutor liveness is not re-probed when the site's `04-content/dilutors.json` is byte-equal to the one in its last passing audit. Removes the class: third-party host mood no longer blocks a render-only change.
  - O2: keep the probe, add a single-URL swap for deployed sites.
  - O3: operator attestation of a URL. Rejected by the dilutor-liveness lock (no bypass).
  - Could break: O1 needs a recorded content hash per passing audit (check for an existing one in the build or audit record before adding a field). It is a change to what blocks: needs sheet.
- Q2. Should one site's audit failure stop later sites? Today `renderSites` breaks. Option: render and audit every target, then halt naming all failures. Cuts three reruns to one. Pitfall: the network comparison must still not run on a partial set.
- Q3. Swap command on a deployed network: refuse before any write when no citing site is never-deployed (recommended, removes the orphan withdrawal that later trips `VERIFY_WITHDRAWN_DILUTOR_LINK`), or extend it to open a `dilutor_refresh` idea on a live site's update cycle (O2 of Q1; more parts: needs `admin-satellite-republish` style cycle entry, recency rule `dilutor_refresh_quarter_days`, content rework, redeploy).
- Practitioner questions: does a failed audit on a live site move the last passing `08-audit` folder away (`failPerSite` rename) and what reads it; is the site's new build record already written when the audit halts.
- Split: one leaf for Q1+Q2 (same loop in `render-sites.ts`), one small leaf for Q3 refusal. If the operator says no to Q1 O1, Q3 becomes the deployed swap and is the larger leaf.
- External operations: HTTP GET to dilutor hosts (free, allowed). Proof: a recorded challenge reply already exists in the closed dilutor-liveness fixtures; verify before handoff, else record one GET of the reported URL.

### G3 menu-script: #623 (cross-client footprint)

- Q1. How does the menu behave without one shared inline script?
  - O1 (recommended to test first): no script. Native `<details>` only. Loses Escape-close and focus-leave-close.
  - O2: native popover (`popover` + `popovertarget`): Escape and outside-click close with no script [mk, not looked up; Baseline 2024 by memory]. Needs a browser proof in `package-menu.test.ts` and a check of what the package CSS contract assumes about `details.site-menu`.
  - O3: per-site varied script text. Rejected: adds a generator whose only job is to look different.
  - Why the script exists: nav-hierarchy fork cites WCAG 2.1 SC 1.4.13 for the grouped-nav script; no record states it for the menu script [sub]. SC 1.4.13 covers content shown on hover or focus; a click-toggled `<details>` is arguably outside it [mk]. A leaf must read the SC text and the WAI-APG disclosure page before choosing O1.
- Q2. Scope: the grouped-nav script in the same file is the same class. One leaf should cover both.
- Q3. Do the remaining identical strings matter (`site-menu`, `menu-icon`, `menu-label` class names, plus the kept list)? Removing the script alone leaves the markup identical. The renderer-output-signatures lock kept the standard-shaped items; the menu markup was not judged there either.
- Pitfalls: ships only as a new renderer version (`freeze-renderer.ts` refuses overwrite); live sites keep the script until named in an upgrade file, and pick 6a forbids migrating them. `page-measure.test.ts` holds a hand copy of the markup. `dev-render-satellite/SKILL.md` checklist names the scripts. The upgrade path that would roll this out is the one #624 blocks, so G2 lands first for the reporter's network.
- Split: one leaf. External operations: none (Playwright local).

### G4 url-rule: #620 with #617 (website lane)

#617 first, because the flat rule makes its sibling grouping wrong for every local site (F16).

#617 forks:
- Q1. What replaces `sibling_heroes`?
  - O1 (recommended): remove it. Mark a rewrite unit with an explicit field, and add the existing write-review-copy sibling pass to the Selected-page rewrite steps in `parallel.md`. One sibling-repeat owner, already capped at 8 per batch by `page_type`, no section-name assumption, no route-parent assumption.
  - O2: keep it, take each sibling's first content section, group by `page_type`, cap the count. Three new rules in a duplicate of the review pass.
  - O3: skip siblings without `hero` (the reporter's patch). Silent loss of the check.
  - Could break: O1 changes handoff shape and four test files plus `client-voice-spine` fixtures; adds a review dispatch to the rewrite lane (tokens). Practitioner question: does extraction-lane `rewrite` (step 3) ever carry `route` and `path`, so that `siblingHeroes` runs on JSON outputs today.

#620 forks (the operator's rule is fixed: at most 2 segments, no `/services/` prefix, `/<service>/<town>/`):
- Q2. One source. Recommended: one rule file under `.claude/skills/_shared/libraries/` loaded by arch-create-ia and test-audit-deliverable; the 15 prose copies shrink to a pointer or lose the numbers. Cross-skill library paths already exist (test-verify loads a `_shared` library).
- Q3. Does a script check it? `arch-create-ia/scripts/check-keyword-duplicates.ts` already parses the IA rows; a depth and prefix check would sit beside it. That is a new block: needs sheet. Without it the rule stays prose and the audit pack is the only catch.
- Q4. Open points from the report, each one question: category hubs (`category_hub_pages`) location; whether `/services/` survives as a hub page; `/locations/`, `/service-areas/` prefixes (already 2 segments); how national and ecommerce catalogs flatten (ecommerce `department/category/subcategory/product` to 2 segments is the largest change and may need the operator); one counting unit (segments); satellite network in or out (its depth is enforced in `generate-sitemap.ts`, separate system, recommend out).
- Q5. Root slug collisions: `map-unit-types.ts` `URL_RULES` bind `/about`, `/contact`, `/pricing` and so on before TYPE, and duplicate `unitId`s are renamed, not refused. A service named like a root page would be misclassified. URL uniqueness is a prose snippet only.
- Pitfalls: about 700 fixture files contain `/services/`; they are data, not rule, and should stay untouched. `dev-build-astro` prose and `src/data/services/` folder naming assume the prefix (not traced). Existing client sites keep old URLs (fix forward); a rebuilt IA for a live site needs redirects, which is the redirect-continuity extension's job.
- Split: leaf `rewrite-sibling-check` (#617); leaf `url-rule-source` (#620 rule text, one source, audit rule); optional leaf `ia-url-check` (Q3, Q5, after the needs answer). `url-rule-source` waits on `rewrite-sibling-check` only if O2 is picked for #617; under O1 they are independent.
- External operations: under N1, at most one arch-create-ia `claude -p` session on a synthetic local business to show the IA follows the new rule (opus 5.5 medium per the N1 answer). N1 is nearly spent, so name the remaining balance first; without it, proof is the script check on a hand-written IA.

### G5 purchase-failure-report: #628 remainder

- Q1. After a billing decline, continue or stop? Recommended: a failed terminal state whose `error.code` is a billing code stops the run (add to the run-scoped set by code, not by `CF_REGISTRATION_REJECTED` as a whole). Each further attempt is another declined charge on a card the bank just flagged.
- Q2. Put `error_code` in the site message and the `NETWORK_INCOMPLETE` summary. No fork.
- Not checkable: whether back-to-back charges avoid the bank flag. Cloudflare has no multi-domain registration call in the repo's connector notes.
- Pitfall: a `failed` log blocks the site on rerun until superseded; the stop message must name that step.
- Split: one small leaf. External operations: none live (N2 unavailable). Proof: the report's own `registration-status` reply (`state: failed`, `error.code: billing_auth_failed`) as the recorded fixture, anonymized (N6); confirm the consumer repo holds the raw envelope before handoff.

### G6 skills-typecheck: #621, with the #622 residual

- Q1. Coverage shape: O1 (recommended) `skills:typecheck` becomes `tsc -p tsconfig.skills.json` with tests excluded, after fixing about 112 script errors; the fixed list goes away. O2 keep the list and add a "new file must be listed" guard (a second part guarding the first). O3 include tests too (701 more errors).
- Could break: O1 turns a green check red for existing debt, so the fix and the switch land together; 225 errors sit in dev-cf-workers-deploy alone (count includes tests), so size the leaf by a non-test count per skill first.
- #622 residual: wire `check-unit-outcome-proof.test.ts` into a configured script. The closed library-tests chart set the pattern; this is a change to what blocks (needs sheet), same wording as the N4 late item answered yes for library tests.
- Split: one leaf for #621; the #622 wiring is one line and can ride with `portable-tests` or go as new intake to the library-tests pattern. #622 itself closes as fixed.

## Proposed split and order

1. Chart consumer-safe-suite (G1): leaves factory-fixture-source, portable-tests, consumer-verify-scope.
2. Chart live-dilutor-repair (G2): leaves upgrade-audit-scope, swap-deployed-refusal.
3. Chart menu-script (G3): one leaf, after G2 for rollout.
4. Chart url-rule (G4): leaves rewrite-sibling-check, url-rule-source, optional ia-url-check.
5. Direct or one-leaf: purchase-failure-report (G5).
6. One-leaf: skills-typecheck (G6).
7. Close #622 as fixed (`edbc3b57f5`); close the per-site half of #628 as fixed (`e4bc7d8e2c`).

Needs sheet rows (operator): G1 Q1 O1; G2 Q1 O1; G4 Q3; G6 #622 wiring; G4 Q4 ecommerce flattening if A cannot settle it from the operator's rule.

## Not inspected

- Bodies of `needsSwapWrite`, `republish.ts`, the CSP library, `renderer-expectations/*.json`.
- How `src/data/services/` is named in dev-build-astro.
- Whether any consumer-only fact is proven solely by `framework:verify` in a consumer.
- No `.env` file or token value was read.
