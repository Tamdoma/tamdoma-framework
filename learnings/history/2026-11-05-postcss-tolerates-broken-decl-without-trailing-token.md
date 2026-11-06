# PostCSS accepts a broken declaration shape its error tests assume fails

## Case

pinning-postcss-reader plan.synthesis, 2026-11-05: criterion-4 fixtures used
`body { color: }` as the "unparseable stylesheet" input. `postcss.parse`
returned it unchanged — `body { color: }` parses cleanly as a decl with a
`}`-terminated value — and only the same text with a trailing `\n` threw
`CssSyntaxError` (`Unknown word`, 1:16). A fixture that only proves "the
input is what I think" would have silently become a parse pass.

## Evidence

`bun -e` probes during plan.synthesis and check.review: `postcss.parse("body
{ color: }")` → OK; `postcss.parse("body { color: }\n")` → `Unknown word`
1:16; `postcss.parse("a { p: v } } extra")` → `Unexpected }` 1:12 (the shape
the landed tests use). The first red run (`check lib-pinning-red`) failed
with `found` empty for the `<style>` case for the same reason — `nav {
color: }` parses.

## Learning

A "must fail" fixture needs the failure verified against the real parser
before it proves anything: tolerant parsers accept shapes a human reads as
broken (empty values, stray terminators) and only reject at a later token.
Probe the exact input on the installed parser version; a stray `} } extra`
tail rejects unconditionally and reads better than newline-dependent
behavior.
