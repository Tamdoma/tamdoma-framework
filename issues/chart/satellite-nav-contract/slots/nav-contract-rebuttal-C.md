# Rebuttal, slot C: nav-contract (disagreements only)

## RB1 · Chrome location: renderer hooks at document scope, not a package hook or `closest('header')`

For locating the nav list and its visible form, I still disagree with both other shapes. A package-supplied hook checked at save (B) adds a new contract surface the package must author and the save check must enforce, to find something the renderer already marks uniquely. Under 1a the binding counts make `details.site-menu` and `.site-nav` unique on the page, and both classes are renderer-emitted only, so a document-scope query on them cannot land on a FAQ disclosure or article header. That is keying at the renderer contract boundary, not a structural guess. Locating the list through `closest('header')` (A) fails the case that opened Q2: a deliberate rail sits beside the content, outside the `<header>` element, so a header-scoped lookup finds no list and the measure is back to a false or empty result. This disagreement is only about locating the nav list and form. Brand and pinned measures can keep the existing chrome-root lookup, which still works while the phone `details.site-menu` sits in the header.

Evidence: better-than-training, repo code at HEAD `654f303d`, 2026-10-29, `checkPackageRender` requires exactly one `{{{nav}}}` in chrome and `packageMenuHtml` is the sole emitter of `details.site-menu`. Operator, intake #498, 2026-10-29: the failed rails place the menu in a fixed left rail beside the content.

## RB2 · Q3: amended 3b (B) and plain all-same 3a (A) both leave the #500 outcome reachable

Plain 3a refuses only a fully uniform network, so nine of one form plus one token site passes. That is #500 at 90 percent, not a fix. B makes the same point against 3a, but it does not reach my pick: under the half cap nine-plus-one is refused at directions time, before any site-design work runs.

Against amended 3b: naming the nav treatment inside the joint `direction` prose relies on a checker that enforces distinct normalized direction text, not distinct nav treatments. Ten differently worded directions can all name a top bar and pass. The rendered variety unit B cites then judges sameness only after design and build spend, and its failures route into the design repair lane, which has one repair per cycle. It also judges pair sameness across sites, not whether a site shipped the form its direction named, so it does not supply the shipped-versus-assigned comparison either. An enum field with a share cap is a small change in the checker that already exists, runs before the expensive lanes, and gives the later rendered check a stated value to compare against. On speed and price the early mechanical check is cheaper than late detection plus repair.

Evidence: better-than-training, repo code at HEAD `654f303d`, 2026-10-29, `check-homepage-directions.ts` enforces set-exact coverage and distinct normalized directions and per-kind ideas, and `network-plan.md` already requires no two sites to share a direction. Operator, intake #500, 2026-10-29: ten packages under distinct directions all shipped the same collapsed desktop toggle and the operator held approval. Operator, intake #497, 2026-10-29: false failures route to design repair and spend the one repair per cycle.

## RB3 · The per-link hit test is an open question, not a settled difference

The merged notes list the hit test as a slot difference and note it is not observed in any report. I raised it as a question the fork does not ask, not as a condition of 2a, so there is nothing to settle now. The reason it stays worth asking: the phone shape already checks the toggle is topmost paint at its own center, so a visible desktop list painted under a sticky overlay is the same defect class in the shape 2a is about to bless, and one hit test per link is cheap. If slots prefer to wait for an observed case, I do not block 2a on it.

Evidence: better-than-training, repo code at HEAD `654f303d`, 2026-10-29, `EXPR_PHONE_HEADER` in `page-measure.mjs` checks whether the menu toggle is the topmost paint at its own center.
