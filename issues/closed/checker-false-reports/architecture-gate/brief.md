# Brief: architecture-gate

## What

The pre-page gate (`verify-astro-architecture.js`) stops failing components built to the rules. Check 8 rejects only `<p set:html={md(...)}>` and accepts `<p set:html={mdInline(...)}>`, and the build rules say the same thing in every place. Check 12 finds a component's map entry whether `astroComponent` is a bare filename, a path under `src/components/`, or that path with the `src/components/` prefix, and reads the whole opening tag, so prose classes are recognised inside `class=` or `class:list` and when a class value contains `>`.

## Why

Tamdoma/tamdoma-framework#452: check 8 matches `md(?:Inline)?\(`, and a fixture locks that, while content-rendering-helpers.md and three other docs prescribe mdInline inside `<p>`; 18 components had to be rewritten. Tamdoma/tamdoma-framework#453: check 12 keys map prose classes by `astroComponent` but looks them up by basename, cuts the tag at the first `>`, and never reads `class:list`; 39 containers failed and 30 were restructured.

## Done-criteria

1. A component rendering `<p set:html={mdInline(x)} />` passes check 8; `<p set:html={md(x)} />` still fails it.
2. content-rendering-helpers.md hard rules no longer say every Markdown value must use `md()`; they state `md()` for block and `mdInline()` for inline contexts, matching rule 4.
3. A component whose `md()` container carries the map's prose classes passes check 12 when its map entry's `astroComponent` is the bare filename, the components-relative path, or the `src/components/`-prefixed path.
4. The same passes when the classes sit in `class:list`, as a string or as a frontmatter constant holding the map's classes (`class:list={[proseClasses]}`) (B F12), and when a class value containing `>` (e.g. `[&>p]:mt-2`) comes before the prose classes; the form with `>` after the prose classes keeps passing (C).
5. Without a map entry, a `contentAreaClasses*` identifier inside `class:list` passes the legacy branch as it does inside `class=` (C).
6. Check 12 still fails a container missing the map's prose classes, including when they appear only in a `class:list` entry that is not certain to apply (an object entry whose value is not the literal `true`, or a `cond && x` expression), while an object entry with value `true` passes (B F12, F17), and does not judge a component against another folder's same-named map entry.
7. Check 13 still requires map-declared markdown fields to render through `md()` or `mdInline()` and still rejects their bare interpolation, for every map path form check 12 accepts (B F13).
