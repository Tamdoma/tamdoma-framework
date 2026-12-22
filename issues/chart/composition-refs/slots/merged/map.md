# Merged: map

One consultant return, relabelling skipped. B: address t6h3, session in seats.yaml, 2026-12-16. Tags: A, B.

## Carried points

- C1 (A, B). The gate also resolves every website ref, each list element included, with the build's own reader (`parseWriterSections`) and the shared `resolveRefTargets`. A miss is the existing `unresolved-ref` or `n1-unresolved`. No new rule name, no id grammar. Reason: passing means resolving. Cost: a second lookup per ref.
- C2 (A, B). The build's reader stops stripping "1. " before it makes a heading slug. It is the only slug maker that strips. Without this, "1. Hello" would have no accepted spelling. It also ends two numbered headings sharing one slug. Step titles lose their number elsewhere (item-grammar.ts) and stay as they are.
- C3 (A, B). Landing pages keep their unit refs. Skip when the census flag is given or the writer file is landing copy (`landingCopy`, already computed). Five action-check fixtures and landing-label-coverage.test.ts run landing copy without the census flag.
- C4 (A, B). One kept expectation changes: hooks/tests/composition-spine.test.ts "CLI prints an unmatched writer unit as EVIDENCE". It moves to a real H3 slice. Its old input is the refusal case.
- C5 (A). The gate now needs `bun`. Two tests start it with `node` (thin-composition-gates, landing-label-coverage) and the file's first line says node. All three move to bun, which the docs already use.
- C6 (B, A in part). No author instruction teaches `#list-N`. The gate's EVIDENCE lines print those ids and nothing says they are not refs. One sentence in design-create-compositions/kit/contracts.md, the binding contract: on website pages a fragment names a heading, and unit ids in EVIDENCE lines are not refs. It also says a heading slice works on an unshared source, which the text limits to shared ones today.
- C7 (B). "Resolves" means the ref is not missing. It does not promise the role can turn the copy into a field. A bare `hero` over "- H1: Hi" resolves and still leaves the heading empty.

## A's leaning

C1 to C7 as one leaf.

## Not carried

- N1 (B). Share the extraction page loader (manifest, member choice, body offset) with the gate. Ground: extra moving parts for constructed states. The route mix-up needs a page with slug `home` on /home/ beside another page on /. The offset only matters for a heading literally named "U 7".
- N2 (B). Replace the gate's own website section parsing with the build's sections. Ground: the gate's parser also serves landing and link anchors, so both would stay.
- N3 (B). The same sentence repeated in the validator and both build documents. Ground: duplicate of C6. The contract is loaded with them.
- N4 (A, B). One shared inventory. Ground: large rewrite, each side needs units the other lacks.
- N5 (A, B). A check on the written ref form. Ground: "List 1" is a legal heading, and numbered headings still pass and fail later.
- N6 (A, B). The build learning the gate's ids. Ground: makes a private id scheme public.
- N7 (B). Extra proof cases for a template member, a route shadow and a comment or line collision. Ground: operator words "Make the tests small but meaningful". The family and custom paths share the one lookup.

## Open

- Q1 (B). Two sections with different H3 refs into one source, where one of them also combines another source, pass the gate and stop the build with `N1_SOURCE_UNRESOLVED`, because the build picks the slice from the eyebrow or heading prop and ignores the ref. A different mechanism. To verify, then file as its own report.

## map-rebuttal, 2026-12-16

One return, relabelling skipped. B: address t6h3, session in seats.yaml. Checked with the real commands on nine small pages (slots/charting-cases.ts).

- Defence of N1, wrong page. True. With `homepage` on / and `home` on /home/, the gate reads the second page and passes `hero#other`, and the build stops. Carried in its smallest form: the gate takes the page by route first, then by slug. The manifest lookup stays out: the fixtures have no manifest, so it would need a second path beside it.
- Defence of N1, line offset. True for a heading named "U 7". Carried: the gate passes the same offset the build passes.
- Defence on C3, title alone exempts a page. Not carried. `landingCopy` is the gate's existing mark for landing copy, and it already drops that file's headings from the required copy. Only a website page titled "Landing Page Copy:" would slip. Dissent stands.
- Defence on C6. True. The sentence now says a counter id is not a ref, and a real heading is.
- Q1 confirmed with the real commands: gate 0, build `N1_SOURCE_UNRESOLVED`. A separate rule, filed as its own report.

## Final checks, 2026-12-16

- map-final-check-1 (B, t6h3): F1 true, route first alone lets an unlisted draft win. F2 true, landing copy text behind the metadata mark switched the check off. F3 true, the cut ran twice. All three changed the shape: the writer manifest now names the pages that get the check, and listed pages win. This replaces the census and landing copy exceptions (C3) and the `node` to `bun` moves (C5). No kept expectation changes (C4).
- map-final-check-2 (B, t6h3): F1 true, the manifest's route counts before the page's own. F2 true, the known routes come from the route map. Both adopted and rerun.
- Real projects hold unlisted writer files: tamdoma/website 68 (older copies of case studies among them), clinique-la-roya 6, Buffalo Exterminators 2. N1 is carried in this form.
- Q1 filed as Tamdoma/tamdoma-framework#1075.
