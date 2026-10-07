# surfaces: A view (written before reading B)

HEAD 09f8b8047, 2026-10-06.

## What the rules protect
- Rule 20 parity (contracts.md:321, validator:147): visual rhythm between sections. Form. Unreadable text is not its target.
- background field (contracts.md:80): "contrast carrier", paired with surface_foreground tokens proven across base/card/elevated (color-system.md:64). The function is readable text.
- Check 16 Check 3 (composition-checks.js:221-233): string presence in the route file. Proves neither rendering nor contrast. Templates only.
- Rendered contrast is already measured (page-measure.mjs:56-80) and judged in mockup reviews. Built-site coverage unverified at A's depth.

## D1 · Parity
- 1a (recommended): remove BACKGROUND_PARITY HALT and its fixture. Adjacent same surfaces become an agent finding in rendered review of actual pages. The build does not re-alternate automatically.
- 1b: Stopsol fix. Build re-alternates base/card over rendered sections. Mechanical. Can override an approved design that wanted two base sections in a row, and breaks when a component owns its band.
- 1c: composer declares per-condition backgrounds. Combinatorial on 21-page families.

## D2 · Component-owned bands
- 2a (recommended): background accepts a fourth value `component` meaning the approved component renders its own surface. The build passes nothing. Check: rendered text contrast on every built page (template and custom) at 4.5:1 / 3:1 large, reusing page-measure contrast_pairs.
- 2b: open the vocabulary to any Tailwind class. Loses the token contrast proof.

## D3 · Check 16 Check 3
- Remove the route-string test. Rendered contrast replaces it for both page kinds.

## Risks
- page-measure bgOf ignores background images and gradients. Text over image keeps the scrim rule.
- A rendered contrast check on every page costs browser time. Sample per family is not enough because conditionals change neighbours, but contrast does not depend on neighbours, so one page per (component, surface) pair could suffice.
