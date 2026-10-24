# Fork notes C: logo-favicon

Blind, main 042d4644d, 2026-10-21. Tiers: T1 code read directly at main; T2 chart records (taken forks, merged map, carries, satellite-favicon chart).

## Q1. Reopen the favicon lock

Pick: 1a, reopen in this direction only. This moves me from my map position, for a stated reason: what I rejected in the map was deriving the favicon from the logo, which migrates recorded marks. 1a derives the header logo from the recorded favicon mark. The favicon record, catalog, assignment, and audit keep every guarantee the lock was written for (permanence under favicon-identity Q2 2a, network uniqueness, satellite-favicon-pin records). Only the destination words "separate from its logo" reopen.
- Reason: 1a deletes the primitive-logo problem instead of improving it. The header becomes a mark that is already network-distinct, recorded, and drawn to read at small sizes, plus the business name as real HTML text in the profile's heading font. HTML text in a chosen font will look more finished than an SVG wordmark template, and it cannot clip or mismatch the name beside it. The duplicated name (wordmark image plus adjacent name string, T1 below) goes away by construction.
- Cost: every header shares one composition, tile plus text. Header distinctness then rides on mark shape (24 per letter), profile heading font, and the header_nav variant, instead of four logo compositions. That is a real narrowing, accepted because the four compositions were not producing perceived distinctness at 2rem anyway (#344's complaint). Cost also includes retiring the satellite use of the logo-template pipeline, and every page now references the mark asset (pitfall below).

Rejected:
- 1b keep the lock and enrich template logos: keeps spending on the weakest surface. The generator is a seed pick over 8 families sharing 4 compositions (T1), with wordmark text in generic SVG fonts (T2, merged map). Richer primitives raise the ceiling from "primitive" to "less primitive generated logo", keep the name-duplication fix as separate work, and leave the operator's "favicons unrelated to logos" complaint answered by shared colour only, which reads as no answer at the human gate.

Evidence:
- T1 `scripts/render-page.ts:221-222`: the header brand is `<img class="site-logo">` followed by the business name as text, so a wordmark logo prints the name twice.
- T1 `design-bootstrap-image-slots/scripts/generate-logo.mjs:8-15`: logo is a seed pick of family, composition, and temperament delegating to shared templates. Read 2026-10-21 and in the map exchange.
- T1 `.claude/shared/favicon-marks/catalog.ts:8` and `scripts/favicon-assign.ts:348`: the mark is drawn at a 96px canvas; the header displays the logo at 2rem (32 CSS px, `templates/styles.ts` `.site-logo`). The mark has three times the pixels it needs at header size, and its letter is drawn at 45% of canvas (`draw.ts` letter target). My map objection that one mark rarely reads at 16px and 2rem applies to shrinking a logo down; this direction enlarges a small-size mark by 2x in CSS terms, which is the safe direction.
- T1 `scripts/favicon-assign.ts` header: recorded recipes are redraw-verified before the bundle runs and drift halts before output moves, so the mark the header shows cannot silently diverge from the recorded favicon.
- T2 satellite-favicon CHART and catalog Q5 5a (carries): the lock's operative parts are distinct recorded marks per site and an audit that fails reuse. 1a changes neither; it adds a second consumer of the same recorded mark.

Pitfalls:
- Every page referencing the mark asset multiplies the satellite-favicon-pin failure mode (a built page linking a favicon file that is missing). Removed by fixing the asset form before the leaf: if the header reuses `/favicon.png`, every render mode that emits pages must write it, including prepare and preview paths that today use a relative logo preview (`site-dist.ts` prepare assets, T1). If the bundle emits its own mark asset from the recipe, that asset is hashed like the logo today and prepare works, but drawing code and its font enter the frozen bundle. The fork does not ask this; see unasked.
- Pinned sites keep the old template logo under their recorded renderer (Q16) while upgraded sites switch to mark plus text. Mixed networks during upgrades are normal under Q16, but the upgrade note must say the header brand changes, since this is the most visible single change in the chart.
- Mark colours come from the favicon recipe, drawn against one token scheme. Under `theme_mode: both` the header surface changes with the visitor's scheme while the mark file does not. Removed by checking the mark's recorded colours against both header surfaces in the profile acceptance captures, or by giving the header mark its own surface chip. Needs a leaf answer.
- `logo.svg` is one of the bootstrap SVGs with stamp coverage (`site-dist.ts` BOOTSTRAP_SVGS, T1), and JSON-LD is embedded as read from the schema phase (`render-page.ts`, T1), so anything upstream that references a logo image URL keeps referencing the old asset if generation stops. Removed by inventorying logo.svg consumers (header, prepare preview, any schema or og-card reference) in the leaf before generation is retired for satellites.

Unasked:
- Asset form: does the header reuse `/favicon.png`, or does the bundle emit a hashed SVG redrawn from the recorded recipe? The two have opposite failure modes (missing file in some render modes, versus draw code and font inside the freeze) and the fork picks neither.
- What retires, exactly: satellite use of `generate-logo.mjs` only, or the shared logo-templates too? Other consumers of design-bootstrap-image-slots outside satellites are not named in the fork.
