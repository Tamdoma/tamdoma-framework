# Design: exact-final-urls

## Binding decisions, verbatim

From issues/chart/redirect-continuity/forks/exact-final-urls.md, "## Taken" (A's pick under full autopilot, 2026-11-12):

- 1: 1a. Decided by 4a (producer first; P1 shows the producer can remove the temporary hop) and 1a (silent production loss before late halts). Rejected 1b: harm found after cutover. Dropped from D's proposal: sharing the final-URL fact with link-final-url (D withdrew).
- Binding avoidance mechanisms: verify judges exactness from `dist/`; slash twins go to the agent; emit skips a form equal to its own target; a rule source equal to a built page fails.
- Change to what blocks (N4 late item): verify stops folding slashes and refuses non-exact `live-route` rows, non-exact internal targets and redirects shadowing a built page.

Correction, 2026-11-12 (A, leaf-review exchange with B, C, D; binds where it changes 1a's mechanisms):
- Verify keeps its own copy of the emitted-forms rule, because `test-verify/subroutines/verify/redirect-continuity.md` says the verifier "must not import emitter generation code"; hand-written expected `_redirects` lines are the agreement test (C, D).
- A terminal file target excludes `.html` files: `/new.html` and `/new/index.html` are not valid targets, their exact final URL is (B, C).
- Emit's form-equal-to-target skip applies only to same-site targets; an `external` row keeps every form (B).
- Emit also skips a twin form that is a static route of the new site, read from `pages_root` (a new emission-phase input), and verify skips expecting a twin form that is a built page's exact final URL; otherwise an old `/blog/` redirected elsewhere would shadow a new `/blog` page with no way forward, since map sources must be inventory sources (D).

The option that answer chose, from the same fork's Question:

- 1a: `verify` derives each page's exact final URL from `dist/` (`x.html` is `/x`, `x/index.html` is `/x/`, `index.html` is `/`) and fails a `live-route` source that is not exact, an internal target that is neither an exact final URL nor a real dist file, a target that is a rule-emitting row's source, and a rule source equal to a built page's final URL; propose marks `live-route` only on exact equality and lists slash twins as unresolved for the agent; emit never writes a source form equal to its own target. Removes verify's slash folding (a mask, N4). Rejected 1b: leave folding and report the 307 at the live check (the harm ships and is found after go-live).
- Pitfalls avoided: a `[slug]` route cannot be expanded from `src/pages`, so the blocking judgment is in verify where `dist/` exists; sites built as directories (`/about/` final) are judged by their own dist layout, not the template's.
- Challenge check: B and C narrowed "target is another row's source" to rule-emitting rows, so `/` as a live route stays a valid target.

From the session signposts (issues/chart/form-delivery/forks/signposts.md, A's picks): 4a (fix the producer first; a removed mask is a change to what blocks, decided by the operator). The N4 late item for redirect-continuity (exact-final-urls verify changes) was answered yes by the operator 2026-11-12 (signposts "Operator answers", verbatim "n4d - yes" and the clarification yes); every criterion ships.

Exclusions, each owned elsewhere: the live request of old URLs after go-live (leaf deployed-redirect-check, blocked by this leaf); inventory sources (leaf supplied-url-inventory); reasons and the fan-in view (leaf reasoned-map); the website href-gate's refusal of internal links to `_redirects` sources (link-final-url leaf website-final-hrefs; verify keeps its own derivation, no shared fact with that gate). EmDash's `redirect-split.ts` builds its own redirects from approved maps and is not changed.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: no model or outside call. Every criterion is proven on synthetic `dist/` trees, maps and `src/pages` folders through the real `verify-redirect-continuity.ts`, `emit-map.ts` and `propose-map.ts` in the existing `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` suite. Criteria 1 to 3 are bug fixes shown red first (folding and any-dist-file acceptance pass them at the base). The platform behavior the decision rests on is the charting probe P1 and the production GETs, not re-run by the leaf. Writer and checker keep two copies of the emitted-forms rule on purpose: `test-verify/subroutines/verify/redirect-continuity.md` says the verifier "must not import emitter generation code" (verifier independence), so verify keeps its own `expectedSources`, and criterion 4's hand-written expected lines are the agreement test both copies must meet. (A,C,D; A's first draft had verify import emit's function, withdrawn)

## Leaf architecture

Owned surfaces: `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` (`builtTargets` becomes the exact-final-URL set and the terminal non-HTML file set; `validateInventoryEntry`, `validateRedirectEntry`, `buildApprovedContext`, `expectedSources`, `isPathLike`); `.claude/skills/dev-build-redirects/scripts/emit-map.ts` (`sourceVariants`, `renderRedirects`, `emitRedirects` and its CLI gain the `pages_root` routes via `collectAstroRoutes`); the extension's emission phase input `pages_root: website/src/pages` and `subroutines/phases/emit-map.md`; `.claude/skills/dev-build-redirects/scripts/propose-map.ts` (`buildProposedMap` route match and its result line); `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` and the `dev-build-redirects` phase text where they describe slash handling; `.claude/extensions/redirect-continuity/extension.md` verification sentence; the fixture suite.

Literal interfaces:
- Emitted forms (emit and verify each implement it): a path-like source gives both slash forms, minus a form equal to the row's same-site target path (an `external` target never removes a form), minus the twin form (the form other than the map's source) when it is a static route (emit, from `pages_root`) or a built page's exact final URL (verify, from `dist/`); a non-path-like source (`/about.html`, `/`) gives itself. (A,B,D)
- Proposal result line gains `slash_twins: [{ source, route }]`.
- Verify error messages name the source and the exact final URL it should use.

States this change alters and their consumers:
- Frozen maps that relied on folding (a `live-route` or target in the non-final slash form) now fail verify. Consumers: the extension's verify phase (blocking boundary). Live consumer maps observed: All American's frozen map targets `/about/` on a directory-built site, which is that site's exact final URL (forks/exact-final-urls.md Findings). Open for the plan: committed fixture maps in the repo that use the non-final form are corrected or recorded.
- `_redirects` loses the form equal to its target and twin forms that are new pages. Consumers: verify's byte-equal and expected-source checks (owned here); the website href-gate in link-final-url leaf website-final-hrefs reads `_redirects` sources; one fewer source only removes a self-redirect.
- Propose stops matching `/about/` to route `/about`. Consumer: the proposing agent, which now drafts those rows (leaf reasoned-map text; the twin list is the fact it reads).
- `[slug]` route patterns: propose still lists them as patterns, and emit cannot expand them, so a twin form that is a dynamic page is emitted and verify fails it as shadowing a built page. Open for the plan: whether emit also skips a twin form matching a route pattern, or the case is left to verify's refusal with the agent excluding the row.
- The fork's clause "a target that is a rule-emitting row's source": the existing chain check over emitted rules catches it for every emitted form; the one form emit skips equals that row's own target, which verify requires to be a live exact final URL, so a target equal to it is a live target by construction (C).
- `src/pages` routes never end in `/`, so `slash_twins` finds only the file-format direction; directory-built sites are caught at verify (criterion 1), and the phase text tells the agent so (C,D).

Dependencies: none. Leaf deployed-redirect-check is blocked by this leaf.
