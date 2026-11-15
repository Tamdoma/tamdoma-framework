# Merged opening map: mirrored-seeds-617-630

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md (all blind, HEAD bd0c54cfd7). Tags name the slots that wrote the line.

## State at HEAD

- #617 reproduces: `batch-size-fit.ts` `siblingHeroes` throws `SIBLING_HERO_MISSING` when a route-parent sibling has no `hero` section; B reproduced it through the real `rewriteBatchItems` with a `product-detail` sibling (A,B,C,D). The framework's own section libraries rarely name a section `hero` (`hero-centered`, `product-detail`, `feature-grid`) (D). `sibling_heroes` is read only by `write-batch/SKILL.md` (repeat no passage, plus a verbatim log of every sibling text) (A,B,C,D). write-review-copy already has a sibling-repeat pass grouped by `page_type`, but `parallel.md` section Selected-page rewrite does not run it, and the website lane reviews selected pages only (B,D).
- #618 reproduces for consumers: `release-strip.fixtures.ts` `workflowStep` reads the live `.github/workflows/release-branch.yml`, which `RELEASE_DROPS` strips; B ran the unchanged function on a scratch consumer-shaped copy: ENOENT (A,B,C,D). The temp leak is wider than reported: 10 fixture files under `admin-factory-update/test/` call `mkdtempSync` with no `finally` (C). `finally` cannot cover SIGKILL, so the size of what can leak is the real control (B,C).
- #619 is red in the framework main checkout (A,B,C,D): 1 fail, 26 files, all under `issues/`. It passes in lifecycle worktrees because they are sparse (`!/issues/`), which is why merge checks stay green (D).
- #620: old rule text live at HEAD in the named files (A,B,C,D); no code enforces depth or the `/services/` prefix (D). `map-unit-types.ts` `URL_RULES` bind `/about`, `/contact`, `/pricing` before type and rename duplicate unit ids instead of refusing; URL uniqueness is prose only (D).
- #621: `skills:typecheck` is a fixed list (130 files) (C,D); `tsc -p tsconfig.skills.json` fails on TS2688 before checking anything (A,B,C). With `--types bun`: 813 errors, about 112 in non-test scripts (D). With the list's flags over all tracked skill `.ts` outside `fixtures/`: 777 errors in 146 files (A).
- #622 is NOT fixed for a fresh checkout (C; A and D wrongly called it fixed, B wrongly called the revision an ancestor). All four recordings bind `re_derived.revision` `97d9a9ebb51d`, which is on no branch and not an ancestor of HEAD (A verified: `git merge-base --is-ancestor` false). The pin test passes here only because the dangling object exists locally; a depth-1 fetch of HEAD fails it (C). The rubric blob at `97d9a9ebb51d` equals HEAD's and `971da2a614` (an ancestor) carries it (C; A verified blob `c3b6e4e188` at all three). The test file runs in no `package.json` script, which is how the broken binding merged (C,D). Each merge rebase re-dangles a commit binding (label-lines needed two re-binds on 2026-11-13: c7eed6702e, edbc3b57f5) (A).
- #623 reproduces: one fixed inline script in `packageMenuHtml` (A,B,C,D); a second, longer fixed script for grouped nav in the same file (C,D). `test/package-menu.test.ts` asserts Escape-close with refocus and focus-leave-close (B,C). Production input is the frozen renderer bundle, so the change ships as a new renderer version (B,D).
- #624 reproduces (A,B,C,D): withdrawal written before `loadSwapContext`, ideas only for never-deployed sites; the order is deliberate for never-deployed runs (C). `audit-core.ts` halts on any `challenge` row; closed chart dilutor-liveness locked challenge as terminal with no bypass (2026-10-18) (D). `render-sites.ts` `renderSites` runs every per-site check after every render and breaks the site loop on the first failure, so sites 9 to 15 never rendered (D). `admin-satellite-republish` opens a live site's cycle entry with a deployed baseline and no ideas (B,C).
- #625 reproduces by code (A,B,C,D); B proved the parser boundary on a spaced path; the gate prints the full path. No other `\S+` capture of a printed path found (C).
- #627 reproduces in the framework main checkout whenever the tree is dirty (A,B,C,D). `createReplayConsumer` builds from `git archive <revision>`, so the dirty refusal is stricter than the archive needs; the live-tree reads after extraction (`TRAP_SOURCE`, `rewriteInjectors`) must be audited before relaxing it (C). The refusal protects capture provenance (B).
- #628 main ask delivered: blueprint `route: default` since e4bc7d8e2c, one `purchase-domains.ts` run per network (domain-lane purchase-command, e54aa9f3dd) (A,B,C,D). Open residual: `CF_REGISTRATION_REJECTED` is not in `RUN_SCOPED_HALTS`, so after a billing decline on site 1 the run still POSTs sites 2 to 5 against the same card (C,D). `error_code` reaches the halt context but not the site message or the `NETWORK_INCOMPLETE` summary (D). Charges stay POST-then-poll per site; nothing shows all-POST-first helps the bank (B,C).
- #629 reproduces for consumers (A,B,C,D); B fed the real builder's output to `planUpdate`: both reserved refusals. The updater's refusal is correct and stays (B,C).
- #630 reproduces by code, passes here (bun is `/usr/bin/bun`) (A,B,C,D). `project-wrangler.fixtures.ts` already builds a stripped PATH from `path.dirname(process.execPath)` (C).
- No open leaf covers any of the 13 (A,B,C,D). Only this door holds open charts.

## Cross-cutting

- X1 Six reports (#618, #619, #625, #627, #629, #630) surface in production because `write-satellite-content/SKILL.md` section Verification runs `bun run framework:verify` inside a consumer mid-blueprint; five other SKILL.md files name it for "the framework migration" only (A,D). The core stage alone ran 521 s in one merge log (D). The tests also fail in the framework itself (#619, #627 in the main checkout; #625, #630 on developer machines), so they need fixing either way (A,D).
- X2 #617 and #620 couple through `routeParent`: with flat service URLs every root page becomes every other root page's sibling (C,D). A #617 fix that stops grouping by route parent removes the coupling (B,D).
- X3 Every change to what blocks is the operator's (signpost 4a): removing `framework:verify` from a phase, removing `SIBLING_HERO_MISSING`, a run-scoped billing halt, typecheck coverage, wiring the pin test, any liveness skip, a URL check (A,B,C,D).

## Options and slot positions

- #618/#629 fixture source: one harness helper builds the fixture framework repo from framework-owned paths minus the updater's `reservedPaths` (A,C,D); recorded old-release inputs with current updater code (B). Skip in consumers rejected: hides the update path (A,C,D). Changing `RELEASE_DROPS` rejected (B,C).
- #618 workflow check: source-only, exercised where the workflow exists without a silent return (B); skipped visibly when absent, the #460 precedent (D); embed workflow text in a synthetic repo (C).
- #619: `':!issues'` pathspec (A,C,D); explicit live roots (B, as the narrower alternative).
- #627: test builds from a clean scratch source, driver refusal kept (A,B,D); drop the refusal after auditing post-archive reads (C).
- #625: read to end of line (A,B,C,D). #630: absolute bun path in the shim (B); `path.dirname(process.execPath)` added to PATH (C); filtered `dirs` (D).
- Consumer phases running `framework:verify`: remove (D); keep and fix tests now, removal as an operator row (A); decide explicitly (B,C).
- #622: re-bind to an ancestor with the identical blob, free (C); refuse a bound revision not reachable from HEAD (C); wire the test into a script, needs sheet (C,D).
- #621: fix the project config, then glob (B,C,D); glob minus a shrinking list of today's failing files (A); size by non-test count first (C,D).
- #617: remove `sibling_heroes` and run the existing write-review-copy sibling pass in Selected-page rewrite (D; B's O2); bounded comparison material grouped by page type (B O1, C); skip hero-less siblings rejected as silent loss (B,D) or accepted with the review pass named (C).
- #620: one rule source read by IA and audit (B,C,D); keep the existing uniqueness rule (B); satellite out (B,C,D); `/services` hub question and catalog flattening need answers (A,B,C,D).
- #623: native `<details>` only, naming the lost keyboard behavior (A,C,D); keep behavior outside one fixed literal (B); native popover (D, model knowledge, needs a browser proof); both scripts in scope (C,D).
- #624: renderer-only rebuild skips liveness when `dilutors.json` is unchanged since the last passing audit (A,D); narrow deployed-site swap through the republish cycle entry (B,C); refuse before writing on deployed sites (A,B,C,D as part); render all then halt naming all failures (C,D).
- #628 residual: a billing-coded failure stops the run, keyed on the code (C,D); carry `error_code` into messages (D).

## Split adopted (A, under autopilot; see CHART.md)

1. mirrored-seeds-617-630 (this folder): framework tests pass wherever they run: #618, #619, #622, #625, #627, #629, #630.
2. purchase-decline-stop: #628 residual.
3. live-dilutor-repair: #624.
4. menu-script: #623.
5. rewrite-sibling-check: #617.
6. skills-typecheck: #621.
7. website-url-rule: #620.
