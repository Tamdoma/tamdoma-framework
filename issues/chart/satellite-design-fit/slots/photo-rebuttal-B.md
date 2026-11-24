# photo-as-supplied rebuttal, slot B

Read 2026-11-23 at HEAD `cd021adb3d`. `FW/` = `.claude/skills/`, `LIB/` = `FW/_shared/libraries/`.

## Corrections

- C1. The merge's Q2 evidence says "Escapes and prefixes handled by `cssUnescape(...).toLowerCase()`". Only escapes are. `checkPackageCssContent` compares the unescaped name to the exact string `content`. Consequence if built as merged: `-webkit-filter: grayscale(1)` and `-webkit-backdrop-filter` pass. Fix: strip `-webkit-` from the property name, and prove one prefixed break.
- C2. My own note was incomplete. `backdrop-filter: blur()` is a third gap beside `opacity` and overlays. A full-cover element over a figure blurs the photo. Fix: add it to the leaf's stated gaps. It cannot force a colour, which is #857's complaint.
- C3. The Leaves line says "0 paid launches" with no unproven item. My Q3 edit is a model's choice with no script proof. Fix: the leaf states the new `imagery` wording as unproven.

## Where slots differ

### 1. `filter` carve-outs: I hold `drop-shadow()`. I reject the `.site-logo` selector carve-out

Against C's carve-out:

- The class is not reserved. `LIB/site-design.ts` never names `site-logo` (grep, 0 hits). The designer writes the chrome and every template, so `<div class="site-logo">{{{body}}}</div>` is a legal template. Consequence: `.site-logo { filter: grayscale(1) }` passes the rule and greys every body photo.
- Style attributes have no selector (`declSourceLabel` returns `style attribute`). The carve-out needs a second answer for that source.
- "Targets" needs a definition for `.site-logo *` and `:is(.site-logo, img)`. That is the selector reading all three slots rejected.

The need is real. `THEME_MODES` includes `both`, and one `logo.svg` renders as `<img class="site-logo">` (`site-package-render.ts`), so page CSS cannot recolour it. The answer that needs no carve-out is a logo drawn to read on both schemes, or a surface behind it. `checkSvg` checks only the `viewBox` and mark text, so the artwork is free.

Against A's no carve-out: `drop-shadow()` draws outside the element and never changes a photo pixel. It is the only shadow that follows a `clip-path` shape, and all three slots allow `clip-path` as framing. The allowlist already exists for item 2, so it costs one name. Consequence of A: a clipped photo cannot carry a shadow. This is the lowest-stakes item.

### 2. `backdrop-filter`: I hold `blur()` only

Against A: an element laid over a photo applies its `backdrop-filter` to the photo. `figure.photo-hero::after { content: ""; position: absolute; inset: 0; backdrop-filter: grayscale(1) contrast(1.08) }` renders what #857 rendered (`model-knowledge`). `content: ""` passes `contentValueOk`. Consequence if built as A: the rule refuses the property #857 used and passes the same functions under another name.

### 3. Q3 home: I hold the variety-unit redefinition

Against A (rule line only): the request still arrives as `imagery: <text about photo treatment>`, and `site-design.md` `## Inputs` still says the package resolves every listed reason. A reason the designer must resolve plus a refusal of four properties points at the three open gaps (C2). Only a changed request removes the push. A's line also says new photos route through the photo gate, which the designer cannot do.

Against C (prose in `site-design.md` and `site-design-repair.md`): the header of `FW/design-satellite-homepage/scripts/check-design-instructions.ts` states the contract: the package rules reach the designer "printed once by the context builder from SITE_PACKAGE_RULES — no subroutine carries a copy". Consequence if built as C: one sentence has three homes, and the two unit files already repeat each other.

With the redefinition, the rule line needs no words about reasons.

### 4. `--network` gate: I hold excluded, with a corrected reason

`gateNetworkText` in `LIB/network-text/gate.ts` runs `checkPackageCssContent` on every `writable` site that has a package. The gate has four callers: `check-site-design.ts --network`, `design-prep.ts`, `prepare-rendered-review.ts` and `render-sites.ts`. All import source. Consequence if the photo rule joins it: every live network meets the rule from source at its next review prep and render, before any renderer version move. That is a migration, which 8a gives up. My note said "sites nobody touched". The exact scope is writable sites.

## The "manifest coverage" line

Partly traced. The consumer repo is not on this host.

- `sitePackageHash` (`LIB/site-design.ts`) hashes every manifest-declared file, so a hand edit of `site.css` changes it.
- The capture manifest stores `site_package_hash`. A mismatch makes captures not current (`prepare-rendered-review.ts`) and halts `VARIETY_FINDINGS_STALE` (`verify-rendered-review.ts`, "capture manifest site_package_hash differs from the live package").
- `design-prep.ts` does not react to a CSS edit. It lists a site as owed only on a request, a rebind, moved plan inputs or an unbuilt site.

My inference: site-1 went back to owing a capture and a review, and "manifest coverage" is the capture manifest no longer covering the package. I could not confirm which message the operator saw.

Final position: no change, because binding the review to package bytes is correct. The leaf states the cost: a live package holding a refused property cannot be fixed by hand without a paid re-review.
