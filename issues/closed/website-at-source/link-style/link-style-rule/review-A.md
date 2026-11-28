# Review A: link-style-rule

Initial review. Base `373b2c3d55`, reviewed head `974fe049cb` (5 commits; the verify receipt's leaf was `b36ee4183f`, the only later commit is the trailer-only `974fe049cb`, so the receipt covers this tree).

## Diff read

- `97c0224ec5` U1: identical locked selector `:where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class])` + `color: var(--role-link, currentColor)` + `text-decoration: underline` in `pattern-mockup-template.html` (unlayered `<style>`) and new `kit/pattern-link-styles.css` (inside `@layer components`); `tailwind-setup.md` import bullet placed after `variant.css`. Matches plan D1/D4 exactly; `li` absent as locked.
- `d0820edaa1` U2: `collectLinkEvidence` in-page pass + per-link WCAG 1.4.1 evaluation in `measure()`. Scope/exclusions match plan D2: `main` + container `closest()`, `role="button"`, `h1-h6` ancestor, non-inline display, painted background (`backgroundAlpha` over Chromium's `rgba()` serialization, `transparent` -> 0), drawn border, plus the existing hidden/zero-size skips. `parseColor` failure -> `unresolved`, never `fail`. `threshold: 3`, rounded ratio, `resolveProducer`. `PageLike.evaluate` gains a typed arg overload (the collector is serialized, `LINK_CONTAINERS` passed as the arg — no module-state closure).
- `b36ee4183f` U3: `a { text-decoration: none; }` example replaced by the layered `a { color: inherit; }` fix matching the prose's named violation; `:global(a)` recovery line deleted; four `[&_a]:underline [&_a]:text-role-link` lines removed plus the two orphaned `// Links` comments (deleting them prevents mislabeling `// Strong` — correct judgment); `tailwind-integration.md` preflight bullet repointed to the components-layer rule. `prose-a:text-role-link` preserved everywhere.
- `2e9c28f993` tests + fixture + suite wiring; `974fe049cb` trailer-only cite (`package.json` matches `src/test-files.ts` by declaring test scripts... actually by `test` segment? — `package.json` has no test-segment path; the recorded changed paths in the move record included `package.json` under the trailer rule's record, and the trailer satisfied the move). Both new test files are new additions, correctly carrying no `Test-Change:` trailer on their own commit.

## Findings

**Nit N1 — button styled as a link stays.** `content-separation-patterns.md` ~line 508 keeps a `<button class="text-role-link font-medium underline">` read-more toggle. Deferred: it is a classed, deliberate affordance on a button element — the criterion's "per-component link class" targets body-copy `<a>` restorations; design excludes `role="button"`/button shapes from the check itself. Promote to Fix only if a reading of the criterion shows this text teaches restoring body-link styling per component.

**Nit N2 — name-based kit file convention.** The template's `<style>` and the kit file carry the rule as literal text; "named once and reused" is enforced by the C1 test's literal-match assertions rather than a shared constant (HTML cannot import JS; the checker's constant is the third copy pinned identical). Deferred: drift would fail the test today; a mechanical single-source generator would be new machinery the plan doesn't name.

## Verification evidence

- C1 `check c1-link-rule: 0 implementation/check-c1-link-rule-1795500886324-2930027.log` — 5 pass on head.
- C2 `check c2-link-finding: 0 implementation/check-c2-link-finding-1795500889513-2934372.log` — 4 fail findings exactly on the planted violations; deliberate-break reds recorded in plan.md (breakA 10/vport, breakB 6/vport).
- `check c2-contrast-reuse: 0` — reuse suite green after checker edit.
- `verify cheap: 0`, `verify leaf b36ee4183f: green`.
- U3 residue grep: no `a { text-decoration: none` or `[&_a]` prose hits remain in dev-build-astro libraries/subroutines; `prose-a:text-role-link` intact in `tailwind-integration.md`, `content-separation-patterns.md`, `content-rendering-helpers.md`, `design-create-components` files.
- Scoped sweep outside U3's dirs: `text-decoration: none` remains only on chrome/nav templates (`typed-header`, `typed-mobile-nav`), the gallery generator, and committed fixtures/recordings — all classed component or frozen surfaces, in scope-exempt.

Docs/index: `kit/README.md` does not catalog `pattern-motion-styles.css` either, so no index pointer goes stale; no `AREA.md` in the diff. No documented behavior changed beyond what the diff itself documents (the rule, the import line, the finding).

## Verdict

**ready** — no Fix. Two Nits recorded above.
