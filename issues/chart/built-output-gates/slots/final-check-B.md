# Final check B

Evidence below is better-than-training, read 2026-11-18 at `def6a2465a`. D means `.claude/skills/dev-build-astro`.

**F1.** Two partial-evidence cases remain. A missing spec in a *bound* directory does not test a missing maps binding: dispatch stops before scanning dist (`D/verification-gates.json:98–103`, `.claude/hooks/tests/gate-route-binding.test.ts:362–371`). Make graph traversal independent of that binding or name the recovery. On audit, Inlinks=2 with only one exported self-link still passes the proposed completeness guard and produces a false orphan. When there is no qualifying external-to-page edge and the count exceeds observed hyperlink rows, record insufficient evidence, not an orphan (T = `.claude/skills/test-audit-technical-seo`, `T/scripts/map-sitemap-membership.ts:160–177,217–225`).

**F2.** The new precedence produces contradictory IDs. The existing ecommerce recording explicitly binds `site-url` without a trailing slash; the injector applies that binding last and hands the resolved graph to the worker. The proposed checker ignores the binding and requires a slash before the fragment. Both graphs cannot pass. Prove the same URL values through injector and verifier, including an explicit override, before promising compatibility without a re-record. Evidence: `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/schema-recommendations.md:413`, `.claude/skills/_shared/scripts/inject-schema-facts.ts:101–115`.

**F3.** “No --dist-root and no --strict” includes a legacy `--dist-dir` invocation. Preserve its named rejection; distinguish an omitted flag from a rejected flag in the new branch. Evidence: `D/scripts/lib/dist-dir.js:20–30`.

F4: none.

**F5.** Importing the kit **observer** does not exercise the kit **listeners**. Those are independently authored in the two layouts. A wrong-target change to the production layout could still leave the browser test green. Build the browser fixture with the actual kit lifecycle registration and mutate that registration for the red proof. Evidence: `D/kit/pattern-layout-template.astro:203–221`, `D/test/mpa-navigation/src/layouts/BaseLayout.astro:178–196`, `D/kit/pattern-motion-observer.js:37–38,78`.

F6: none.

**F7.** Preserve valid empty frontmatter. The current opener consumes its newline and the proposed closer requires another one. Simply substituting that closer then throwing on no match would reject adjacent opening and closing fence lines. Add the empty-block case alongside EOF. Evidence: `D/scripts/lib/architecture/scan-helpers.js:21–24`.

F1 block: Cover the missing binding and partially exported self-only evidence.
F2 block: The renderer and verifier resolve explicit URL bindings differently.
F3 block: Preserve legacy-flag rejection in the new prep branch.
F4 ok
F5 block: Run the actual kit registration, not just its observer functions.
F6 ok
F7 block: Accept adjacent fences before treating unmatched openings as errors.
