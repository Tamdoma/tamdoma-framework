# Leaf draft review, slot B

Paths are under `.claude/skills/dev-build-emdash/` unless they start with `.claude/`.

## emdash-offer-production-hub

- B1. Owned surfaces miss `test/helpers/offer-hub-end.ts`. `startEndHub` there mints its own token from `dev-bypass` and fetches overlay routes from the dev server (`grep -n dev-bypass test/helpers/offer-hub-end.ts`). The end-offer criterion cannot be met without editing it.
- B2. "The hub keeps its returned shape so callers do not change" cannot hold. `waitForRestart(origin)` in `test/helpers/offer-hub-publish.ts` waits for the dev server to restart by itself after route writes, then mints a new token from `dev-bypass`. A `wrangler dev` twin does not rebuild itself, and `waitForRestart` holds only the origin, so it cannot stop, rebuild and restart the server. Callers such as `test/add-offer-sitemap.test.ts` need a new hub member or a changed call. The design should own that interface change or name it as the stop condition.
- B3. Evidence against the unproven token reading: `waitForRestart` mints a fresh token after every restart instead of reusing the first. The design also says the dev start is "the one fill-local already performs". fill-local's token stays in memory (`scripts/fill-local.ts` header), and the hub token comes from the hub's own dev start in `startOfferHub`. So each hub start becomes dev start, mint, stop, build, production start. The brief's cost line says one build per hub start and omits this.
- B4. The proof run "while the full `dev-build-emdash/test/` directory runs beside it" adds 10 to 30 minutes per proof and that directory is red until the other two leaves land. Any heavy file beside it gives the same load.

## emdash-consent-gate

- B5. The bridge contract is written, so the "open for the plan" item is answered and my earlier "no doc" was wrong. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (`external_cmp` row) says the bridge listens on `window`. The fixture's `document` listener is the wrong copy. Criterion 3 should state that, and the fixture files become owned outright, not conditionally.
- B6. Missed consumer: `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` checks the same bridge with `CMP_BRIDGE_LISTENER_PATTERN`, which matches `addEventListener('consent_update'` on any target. After criterion 3 the two checkers of one rule disagree on a `document` listener. Either it joins the owned surfaces or the leaf names it as left open.
- B7. Missed consumers of the gate's server switch: `verification-gates.json` (`script-execution`, blocking, development phase, so real conversions run it), `kit/quickref.md` step 9 ("starts the local site"), and `test/gates/script-dist-binding.test.ts`. The design names only `run-gates.ts`.
- B8. Wrong claim: route-fidelity does not use `mintBrowserRuntime`. It sets `BLEPSIS_RUNTIME_DIR` and `CDP_PROFILE_DIR` under its scratch root (`test/route-fidelity.test.ts` env block). Only `simple-banner.test.ts` calls `mintBrowserRuntime`, imported from `.claude/skills/_shared/libraries/browser-owner/index.mjs`. The spine fix must also keep the short path: `spine.test.ts` chose `bc-sp` because a long runtime dir overflows the 107-character socket limit (comment above line 12).
- B9. Criterion 3's proof, "one case each in the gate's own tests", needs new stub machinery. The gate's self-test replays scripted adapter ops (`ops: ['navigate', 'grant_dispatch', 'poll_eval', ...]` in `verify-script-execution.js`) and has no op that reports whether a listener fired. Name the stub adapter as an owned surface, or prove criterion 3 with the real fixture before and after its listener fix.
- B10. Criterion 1 requires "every stage passed", and stages 2 to 4 sit outside the owned surfaces. The stop clause covers it, but then the leaf can end without meeting criterion 1. State which criteria count as done when that stop fires.

## emdash-directory-lane

- B11. Criterion 3 (directory script passes with `--parallel`) can need edits outside the owned surfaces. Parallel collisions in other test files have no owner: the consent leaf owns only the spine's runtime dir, and this leaf owns only `package.json`, two test files and `import.ts`.
- B12. Wording: `--parallel` runs test files side by side (as in `hooks:selftest`), not cases inside a file. "In-file" will mislead the implementer.
- B13. Criterion 4 covers one string. The same assertion block in `test/acceptance-labels.test.ts` keeps hand-copied collections, block labels and select options, and the English case keeps `Content` and `Blocks`. State whether the criterion covers the field labels only or every catalog value in the file.
- B14. Criterion 3's second proof is weak. `rerun-named-failures.ts` accepts any `(script) <name>` that is in the verify closure without checking `&&`. The `&&` check applies only to the title path (`bunTestScript`). The proof that matters is a failing title in this directory resolving to `test:emdash-conversion`.
