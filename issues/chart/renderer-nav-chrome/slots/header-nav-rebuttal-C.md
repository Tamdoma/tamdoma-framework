# header-nav rebuttal: C

D1. Agree with B. A weighted seeded pick gives no floor: at one in five per site, ten sites have a 0.8^10 chance, about one in nine, of no static header at all, and `seededAssignment` (`variant-assignment.ts:134-147`) knows nothing about peers. The contact-page leaf already allocates (field profile, layout) pairs per site in the planner with peers reserved first, so the header behaviour quota rides the same allocation and adds no new mechanism.

D2. Hold `<details>`. MDN (developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog, accessed 2026-09-28): "If a `<dialog>` is opened using the `open` attribute, it is non-modal", and a modal needs `showModal()`, which is JavaScript. With JS off the menu never opens, and the review fails the page on `js_off_visibility.text_chars_delta` (`rendered-satellite-review.md:66`). `<details>` opens with JS off, gives the button, Enter and Space natively, and the APG disclosure pattern needs no focus containment. Escape stays the one small script. Simpler, and it passes the review that exists.

D3. Agree with B. One per-site chrome artifact from the content phase holds nav labels and every chrome string, so the renderer reads one file and the check compares one file. Limit: verify checks that artifact against `03-ia/sitemap.json`, one label under 22 characters for every page whose parent rule is `/`, and halts naming the route that lacks one.

D4. Hold the mechanical check, on the artifact from D3. Equality of normalized authored strings across two sites is a fact, not a judgment, and the artifact schema marks functional labels (skip link, Menu, Close) as shared so they are excluded. That is one function next to `pairwiseResults` (`audit-core.ts:1468-1476`). The review's P2 keeps the judgment call on the menu pattern from the open-menu captures. Agent reading of repeat candidates adds a step for a question a string compare answers.

No line misstates my file.
