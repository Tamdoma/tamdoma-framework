# Fork notes, slot A: declared-facts

HEAD 06df22700d, source read 2026-10-29 (tier better-than-training: inspected repo code). Written before reading any peer file.

## Q1 composition page resolution (#483)

- Pick: one resolver module in `lib/architecture/` used by checks 16, 17, 18 and `verify-composition-coverage.js`. Custom composition: required `page` field → `.page-map.json` entry with that route (normalized like `verify-page-map.js` `normalizeRoute`) → route file (the `src/pages/**.astro` member of `sources`) and `data_file`. Section `component` + `variant` → component map entry (`variant: image` follows `imageVariant`) → `astroComponent`; the Pascal-name guesser `compIdToPascalVariants` is deleted. Check 17 looks for the split in the file that renders the section: the page when the page splits, the resolved `astroComponent` file otherwise. Check 18 keeps its rule (custom route file has no `[` segment) on the resolved route file. A composition whose `page` has no page-map entry, or a component with no map entry, is a named finding, never a fallback to the file name. Reason: page-map is the build's own verified record (the `page-map` gate in the same post-build set checks it against dist); one resolver replaces four copies of the file-name match. Cost: checks now need `.page-map.json` (exists after any kit build since finalize step 12).
- Template composition: members are writer unit ids (`pages[]`); the page-map's collection entries carry the dynamic route file in `sources`. Open for the plan: how a member id joins to its page-map route (writer manifest url) without re-deriving from file names.
- Rejected: widen heuristics (next IA shape breaks again, loop 3); delete 16/18 (X3, loses order and no-dynamic-route rules).
- Evidence: `composition-checks.js` three `relPage === slug` copies plus two `typeLower` route guesses; `verify-composition-coverage.js` `basename` data file and fixed family dirs; `kit/page-map.schema.json`; `page-assembly.md` step 7/8 binding rule.
- Pitfalls: `data_file` in bindings is `src/data/_approved/pages/<slug>.json` while coverage reads `src/data/pages/` → plan checks which path the built page imports and reads the binding, not a folder; fixtures under `scripts/fixtures` keyed by file names → rewritten to carry a page-map; old builds without `.page-map.json` → named refusal (finalize installs the writer).
- Question: none.

## Q2 navigation action entry (#484)

- Pick: navigation-spec-v1 link is `{label, href}` or `{label, action}` with `action` from a closed list owned in `lib/navigation/index.js` (today one value, `consent-open`); `invalidLink` accepts either and refuses both or neither and unknown actions; `collectNavigationClosureHrefs` already skips non-string `href`; typed footer rendering (`libraries/typed-nav-rendering.md`) renders an action entry as `<button type="button" data-consent-open>`; `consent-lifecycle.md` names the reopen control's marker beside `data-consent-accept`. Reason: one place defines action entries, every projection reads it. Cost: a vocabulary of one.
- Rejected: any `action` string skipped (unknown actions ship silently); fragment href (anchor to a missing target, fragment rule in compositions contracts).
- Evidence: `invalidLink`; B's map E1; no framework hit for `consent-open`.
- Pitfalls: other projections (`projectRelatedPageRoutes`, `pageRouteSlug(link.href)`) read `href` → plan lists every reader and each skips action entries; GDPR withdrawal control (Art. 7(3)) not in `simple_banner` → recorded, not this chart unless a peer shows it is needed to judge the entry.
- Question: should consent-lifecycle verify the marked reopen control exists when the spec has one?

## Q3 script execution under consent (#485)

- Pick: the gate reads consent mode and default from the analytics config through the same parse `verify-consent-lifecycle.js` uses; deny-first `simple_banner`: after navigate, `eval` asserts the loader global is absent, then clicks `[data-consent-accept]` through `eval`, then polls as today; `external_cmp`: pushes the declared `consent_update` dataLayer event, then polls; granted default or `none`: unchanged. Missing accept marker on a deny-first site is a named fail. Reason: proves the real post-consent path; no new adapter op. Cost: a few seconds more per run.
- Rejected: skip on consent sites (nothing proves analytics ever loads); seed storage (storage key undeclared).
- Evidence: adapter ops list in the self-test stub; `consent-lifecycle.md` section 3.
- Pitfalls: pre-consent loader request already sent before the absence probe → the absence check reads the network log for a loader line before the click; stub adapter in `--self-test` needs the click eval → fixture cases deny-first pass, deny-first loads-early fail, marker missing fail.
- Question: should the pre-consent absence check live here, making the static loader detection in consent-lifecycle redundant? A: keep both this chart; no deletion without a peer naming what consent-lifecycle catches that this misses.

## Q4 painted background (#490)

- Pick: replace the `parentElement` walk with the browser's paint stack: `document.elementsFromPoint` at the centre of each of the text's client rects, with the measurement page given `* { pointer-events: auto !important }` first so decorative overlays are not skipped; layers are the stack entries below the text element, composited until the first opaque one; rects whose stacks give different colours → unresolved. Existing image, gradient, pseudo and opacity rules stay. Reason: the browser already resolves stacking; one source replaces a wrong derivation. Cost: more evals per element.
- Rejected: out-of-flow → unresolved (honest but turns 203 measurable cases into 203 unmeasured; overlay defects never fail); pixel sampling (anti-aliasing, images, heavy).
- aria-hidden: score it, report `decorative` separately without failing only when `aria-hidden="true"` sits on the element or an ancestor (WCAG 1.4.3 exempts pure decoration). Cost: hides a real defect if authors mark content aria-hidden.
- Pitfalls: text over a section edge → several rects disagree → unresolved; fixed headers at scroll 0 measure top section only → state limit.

## Q5 root route spelling (#491)

- Pick: reader accepts `""` as `/` by deleting the `entry === ""` clause in `readBuildOriginRoutes`; producer unchanged. Reason: covers installed kit copies and existing dist records; one clause removed. Test reads a record written by the kit's own `pattern-build-origin.cjs` shape.
- Rejected: producer change alone (installed copies keep writing `""`); shared reader for text-contrast (different route shape, trailing slash kept; no defect there).

## Q6 split

- Pick: one issue `website-checkers`, five leaves, one per report, no `blocked-by`; each leaf carries all five sources. Reason: independent outcomes, same destination.
