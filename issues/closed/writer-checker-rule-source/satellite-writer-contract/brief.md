# Brief: satellite-writer-contract

## What

The satellite page writer's mechanical guidance says what the scripts enforce, once, and reaches the create writer and every repair writer. Five things change together, because they change the same sentences.

Three refusals are retired, each at every call site, with its finding code, its remedy and its mandatory wording:

- `methodology_note_missing`: a ranked page no longer needs the exact methodology label. Explaining how the ranking was made stays as advice.
- `rank_item_link_forbidden`: a link already approved for the page (a recorded provider profile, an assigned dilutor) may stand inside a numbered rank item.
- `raw_url_in_text`: a web address written as plain text is no longer refused, in a page body and in home display text. It becomes writing advice.

The script owns the draft slug. The writer writes none. Assembly stamps the slug from the brief, and the finalizer picks an unassembled draft's brief by its file name.

The citation text is corrected to the rule the claim check runs. The hub text says every child page is linked and leaves the count and the words to the writer. The cross-site copy rule keeps one statement and loses its two restatements.

The leaf then runs one paid recorder invocation on the fixture unit `site-2/water-heater-installers`, under the grant in `readiness.yaml`: a real writer creates that ranked page from the new guidance, and real assembly, finalization and verification accept it. No real page repair by a model is tested. After the run the leaf re-renders site 2's recorded build and reruns the fixture consumers.

From `weave-recorder-session-limit` this leaf consumes the recorder's `--max-sessions` argument and the renewed grant literal. The paid run cannot start without them.

A paid run that fails, or stops at its session limit, is not run again. The leaf stops and the operator decides.

## Why

This is the one place in the content lane where a writer that does as told is refused today. The citation text in three page kinds tells the writer to credit a provider profile where the check wants the source's own host. The hub text says "linked exactly once" where the check asks only that every child is linked. The writer is made to copy a slug the script already knows, and a mismatch is a refusal. The operator decided on 2026-11-11 that three refusals do not earn their place: they block honest pages for a preference, and each paid repair they cause buys nothing a reader would notice. Kept, by the same decision: every check on invented numbers and names, on the client link's place and count, on link targets and on ranking order.

## Done-criteria

1. A ranked page that explains its method in its own words, with no fixed label, is assembled and verified. Nothing in scripts, documents or remedies still names `methodology_note_missing`.
2. A numbered rank item that holds a recorded provider profile link or an assigned dilutor link is assembled and verified. Still refused, inside a rank item and outside it: an extra client link, a client link in the wrong place, a provider's own website, a wrong provider target, an unplanned outbound link and a missing assigned dilutor.
3. A page body with a plain-text web address is assembled and verified, and the rendered page holds no link for that address. Home display text with a plain-text address passes the display check and renders with no link for it, and a real link in display text is still refused. (A,B)
4. A draft with no slug is assembled, and its final evidence carries the unit's slug. The real finalizer accepts both an old saved draft that carries a slug and a draft that carries none, with no migration. A draft that carries another page's slug gets the unit's slug. Saved evidence that belongs to another page is still refused by verify as `evidence_slug_mismatch`.
5. For each branch of citation credit the writer text names (a figure from a provider's Google profile, a fact from another source, a figure in a heading), one honest example written from the text alone passes the real claim check and one planted break is refused. Digits inside a provider's name still need no binding, and a figure outside the name still does. A linked page-level Source line is still accepted. (A,B)
6. A hub page that links every child, one of them twice and one with words that differ from the child's title, is verified. A hub page that leaves one child out is refused as `hub_child_link_missing`.
7. The context built for the create writer of each page kind this leaf touches, and for each page repair kind, holds the citation text, the hub text where the kind has children, and the cross-site copy rule once each. No document, quickref or remedy demands a methodology label, forbids a link in a rank item, forbids a plain address, tells the writer to write a slug, says a child is linked exactly once, or restates the cross-site copy rule. Reviewer instructions demand none of the retired rules.
8. Every skill and route this leaf does not name gets the same context as before, byte for byte.
9. One real recorder run on the unit `site-2/water-heater-installers`, under the leaf's grant and at the leaf's commit, completes: a real writer creates the page from the new guidance, and real assembly, finalization and verification accept it. The model-facing inputs that changed are the ranked page's instruction document, the shared citation and copy-rule text, the draft contract without a slug, and the repair documents. The sessions run one after another because each one's input is the output of the one before, inside the recorder's single scratch consumer. The report states, from the recorded body and evidence, which of the changed rules the fresh page exercised. The third-party credit and the heading credit are called freshly shown only if that body exercises them.
10. After the run, site 2's recorded build is re-rendered at its recorded renderer version and frozen time, only the renderer expectations that moved are re-recorded, and the fixture's consumers pass at the leaf's final commit: the fixture network run, the renderer expectations, the renderer suite, the content suite, the recorder's tests and the recording replay. No recording is edited by hand.
