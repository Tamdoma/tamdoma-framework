# Brief: built-fragment-targets

## What

#748 item 2. The existing link gate checks that a link's fragment names an element on the page it resolves to.

- `dev-build-astro/scripts/lib/link-resolution.js` `resolveHref`: its `ok` outcome carries the resolved page pathname (exact built page, or a `200` rewrite's terminal page), additively; other outcomes unchanged.
- `dev-build-astro/scripts/verify-href-gate.js`: a fragment-only href (other than `#`, empty and `#top`), which `hrefTarget` returns as `skip`, is checked against the current built page (A,B; leaf-review-B LR7); for a same-site href whose outcome is `ok` and resolves to an HTML page, a fragment whose id is absent from that page fails `HREF_TARGET_MISSING:<page>:<href>:missing-fragment`, with a grouped line keyed by the href and `resolved` = target page pathname plus `#id`, so a cross-route dead id groups across pages and a same-page one groups per page (A,D; leaf-review-D P10). `#`, an empty fragment and `#top` pass; a fragment on a non-HTML built file passes; a text directive (`:~:text=`) is not an id, so a pure directive passes and `#section:~:text=term` needs `id="section"`; the fragment is percent-decoded before comparison. Ids come from a sibling export of `lib/link-resolution.js`; `pageAnchors` keeps returning hrefs (A,D; leaf-review-D P9).
- `dev-build-astro/subroutines/phases/post-build-gate.md`: the `href-gate` description and a remediation row for `missing-fragment`: restore the target where its owner should render it (the composition, when its section shows no form) or fix the link at its origin; link-target ids are server-rendered.

Observable outcome: a cta linking to `#inspection-form` on a page whose hero renders no form fails the gate.

## Why

#748: 32 Buffalo pages linked to `#inspection-form` whose form never rendered; composition finalize passed because it joins every id the component specimen could render, and no built-output check reads element ids. The old repair row ("replace each named href with its final URL") would send this fix to the data and the finding would return.

## Done-criteria

1. #748 Done when: a fragment link to a missing id fails href-gate, same-page (`#missing`) and cross-route (`/about#gone`), each with its stated grouped line. Proof: a `fragment-targets` case in `bun .claude/skills/dev-build-astro/scripts/verify-href-gate.js --self-test`, failing on main.
2. An existing id, `#`, an empty fragment and `#top` pass; `#main` with no `id="main"` fails; a fragment on a built PDF passes; a `200` rewrite whose terminal page has the id passes and one without it fails; a slash variant still fails `variant-of` only; a pure text directive passes; `#section:~:text=term` passes with `id="section"` and fails without it; `#caf%C3%A9` matches `id="café"` (A,B,D; leaf-review-B LR8, D P11). Proof: the same self-test.
3. The nav-closure gate keeps its verdicts with the lib change. Proof: `bun .claude/skills/dev-build-astro/scripts/verify-nav-closure.js --self-test`.
