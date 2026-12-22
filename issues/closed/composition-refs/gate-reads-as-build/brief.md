# Brief: gate-reads-as-build

## What

The composition binding gate (`check-candidate-bindings.js`) reads a website page the way the page-data build reads it. It takes the page from the writer manifest and looks every content ref up with the build's own section reader. A ref the build cannot find now fails the gate. Headings that start with a number get the same slug on both sides. The composition contract says which fragments a website ref may name.

## Why

Tamdoma/tamdoma-framework#1071. A composition bound list lines as `hero#list-1`, the gate passed it, and the page-data build stopped with `PAGE_DATA_MISFIT`. The two sides number lines differently, slug "1. Hello" differently, and can open different writer files.

## Done-criteria

In each criterion "the build" is `extract-template-family.ts --check` on the same composition, writer folder and manifest.

1. For a page the writer manifest lists, the gate refuses `hero#list-1` over a list line, and refuses `hero#paragraph-1` inside a ref list whose other element is valid. It prints `unresolved-ref` with that ref and exits 1. On the base revision it exits 0 for both, while the build reports `MISSING_CONTENT_SOURCE`.
2. Refs to `## 1. Hello` written as `hero#1-hello` and `hero#1-hello@heading` pass the gate and the build. On the base revision the build reports `MISSING_CONTENT_SOURCE` for them. A heading `## List 1` bound as `hero#list-1` passes both, and so does a bare `hero`.
3. The gate checks the page the manifest names. With a listed `home` page and an unlisted draft that claims the same route or the same slug, refs to the listed page's headings pass and refs to the draft's headings fail. This holds when the route stands only in the manifest, or nowhere. With a listed `homepage` on `/` and a listed `home` on `/home/`, the `homepage` composition for `/` passes with refs to `homepage` headings and fails with refs to `home` headings.
4. A link to the route of an unlisted writer page still passes.
5. Landing page checks give the same results as on the base revision, with and without the census flag, including `#paragraph-N`, `#ordered-step-N` and `#table-row-N` refs.
6. The composition contract states, the same way in each place that gives the ref forms, that on website pages a fragment names a heading's slug (a unique H3 when sections share the source). It also says that a counter id printed in an `EVIDENCE` line, such as `#list-2`, is not a ref.
