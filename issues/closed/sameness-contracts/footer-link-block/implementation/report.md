# Implementation report: footer-link-block

Serial-solo run (plan U1 — single wave, one unit). No workers, no sub-briefs.

Base: `09e80803763418b4852c06ad7fbd353df3fb4a66` (origin/main)
Head: `2696ba3fe` — `feat: SITE_PACKAGE_CLIENT_LINK own-block rule for chrome client_link slots`
Test commit: `afe4ca9f0` — `test: own-block rule cases for the chrome client_link slot`

## Changed files

- `.claude/skills/_shared/libraries/site-design.ts`
  - New `CLIENT_LINK_INLINE_TAGS` fact constant (`a, span, small, strong, em, b, i`) in the validator-facts section + `isClientLinkInline` helper.
  - `SitePackageRuleFacts`/`ruleFacts` gained `clientLinkInlineTags`; `SITE_PACKAGE_CLIENT_LINK` rule line now appends the own-block clause rendered from the fact (D4).
  - `checkPackageRender` chrome block gains the own-block check (D1/D2): finds elements with direct text-node children matching `/\{\{\{\s*client_link\s*\}\}\}/`, walks to the nearest non-inline ancestor (parse root counts as non-inline), and pushes `SITE_PACKAGE_CLIENT_LINK` when the block's `rawText` minus slot bindings trims non-empty or when it has a non-inline element child. Runs unconditionally (no link plan needed) per design A–D.
  - Regex split into non-global `CLIENT_LINK_BINDING` (`.test`, avoids `lastIndex` statefulness) and global `CLIENT_LINK_BINDING_ALL` (`.replace`).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — `SITE_PACKAGE_CLIENT_LINK` line resynced verbatim (D4).
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — same resync.
- `.claude/skills/_shared/scripts/check-site-design.test.ts` — new `client-link own-block rule` describe (7 cases), committed in `afe4ca9f0` with `Test-Change` trailer.
- `.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` — new `the published client-link rule states the own-block contract` case; `published ... bindings` synthetic chrome moved `{{{client_link}}}` into `<footer><p>` for own-block validity (D5), committed in `afe4ca9f0` with `Test-Change` trailer.

## Criterion proofs (head `2696ba3f`)

1. Labelled slot fails `SITE_PACKAGE_CLIENT_LINK` — **green**: `akrogon run-check --name client-link-block -- bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts` → 22/22 pass (`check client-link-block: 0`, `implementation/check-client-link-block-1793663347887-65155.log`). Covers plain label, label inside inline wrapper, spaced-binding label, and the renders-empty home-placement variant (design A,C).
2. Loose slot in `<footer>` beside blocks fails — **green**: same run; `text sibling block` (text leg) and `empty non-inline sibling` (`<hr>`, element leg isolated).
3. Slot alone in own block passes — **green**: same run; bare `<p>`, `<span>`-wrapped, and newline-formatted shapes pass with sibling `© {{site.name}}` block present.
4. Rule text + verbatim docs — **green**: `akrogon run-check --name client-link-instructions -- bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` → 9/9 pass (`check client-link-instructions: 0`, `implementation/check-client-link-instructions-1793663350128-66281.log`). Includes verbatim fenced-block agreement for both docs.

Planning reds: `check client-link-tests-red: 1` (6 refusal cases, `Expected: 1, Received: 0`), `check instructions-tests-red: 1` (`Expected to contain: "own block"`).

## Whole-run verification

- `akrogon verify` on head `2696ba3fe5db127a8b173867603660201efe0e62`: **green** (all `checks.cheap` commands).

## Notes / limitations

- The own-block check only runs once `validateSitePackage` reports clean (existing pipeline order), so on a broken package its violation surfaces after structural fixes — consistent with how `SITE_PACKAGE_HEADER`/`RENDER` already behave.
- Slots inside HTML comments or attribute values are ignored by the parser scan (they aren't element text); a commented-out slot still counts as a binding for `SITE_PACKAGE_BINDING` and renders nothing, so footer placements still fail the payload rule.
- Element leg checks direct children only ("child elements" per design text); a non-inline element nested inside an inline child is caught by the text leg via `rawText` if it carries text.
- No env vars, grants, or paid/model stages involved.
