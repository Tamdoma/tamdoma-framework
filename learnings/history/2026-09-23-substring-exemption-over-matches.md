# 2026-09-23: substring exemption match over-exempts

## Case

`run-fixtures.ts` `detect()` exempts an `overused-font` finding when the matched `font-family` value `includes(exempt)` for any family listed in the fixture's `client-fonts.json`. A client family that is a substring of an overused name (e.g. `Aria` vs `Arial`) suppresses the finding without being the listed family.

## Evidence

design-facts-only review-A nit N2, head `64843ba83`: `exemptFonts.some((exempt) => family.includes(exempt))` on the lowercased `font-family` capture; fixtures 15/16 pass because `Inter` is an exact substring, but no token-boundary check exists.

## Learning

Exemption lists matched by substring accept any name containing the listed token. Split the captured family list on commas and compare trimmed entries for equality (or word-boundary match) so only the recorded family exempts. Applies to any fixture harness that suppresses findings by name.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/970
