# Brief: mockup-dependency-kinds

## What
Mockup dependency collection classifies each HTML reference by element, attribute and relation before mapping it. Resource loads are dependencies, while page links, canonical and alternate links and form destinations are navigation, which is left unchanged and never required to exist as a file. Import rewriting and closure use the same classification.

## Why
`mockup-dependencies.ts` maps `src`, `href`, `poster` and `action` by attribute name alone, so a correct mockup with `href="./"`, a page link or a canonical URL is refused at selection as a missing dependency (#271).

## Done-criteria
1. A mockup with `href="./"`, relative page links, a canonical link and a form action is selected and imported, and those attributes are unchanged after import.
2. Stylesheet, script, image, `srcset`, `poster`, CSS `url()` and `@import` references still rewrite and resolve, and deleting one referenced file fails naming it.
3. An existing contained extensionless resource enters closure and imports, and deleting it fails naming it. A symlink that escapes the root still fails (A,B).
4. Import rewriting and dependency closure classify the same reference the same way.
