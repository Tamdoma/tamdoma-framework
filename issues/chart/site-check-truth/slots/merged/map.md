# Merged: map (site-check-truth, prime-project-name, docs-match-code)

One consultant return, relabelling skipped. Seat B, address t6q4, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-17T22-08-16-105Z_6ba45d50-2ac6-4019-a539-611c776a4242.jsonl, collected 2026-12-17. Tags: [A] slots/map-A.md, [B] slots/map-B.md. Read at origin/main 09af4f9289.

## site-check-truth

### #1078
- P1 [A][B] Already fixed by b0658add66. No fork, no leaf. Close with that commit.

### #1080 finished review record
- P2 [A][B] The reviewer is told to write JSON where the path hook takes dated Markdown only. `findPriorRun` then finds no pair, so nothing is reused.
- P3 [A][B] One trusted stdin write to the same path, not a wider hook rule and not a new location. Cost: one narrow command.
- P4 [B] Not through `run-dir`: it stops on non-repairs gates and repairs records live elsewhere. A's form: a sibling subcommand beside `write-findings` in `gate-repairs.ts` that reads the same handoff and derives `<log_dir>/site-review/site-review.json` itself.
- P5 [A][B] Written once, after Step 4 settles producers, on pass and on fail.
- P6 [A][B] The command refuses a `capture_id` that differs from the manifest beside it, so a wrong ID cannot break reuse in silence.
- P7 [B] Expose the prior cause list to the reviewer, since `findPriorRun` is private.

### #1082 consent per captured page
- P8 [A][B] `captureRoute` opens one `openCaseBrowser` per route and width and always closes it. Light pass unchanged.
- P9 [A][B] Click when a marked accept control is visible, covered action or not. Reuse the visibility rule of `BANNER_VISIBLE_EXPRESSION` (consent-verification.js:24). No text guessing, no forced hiding.
- P10 [A][B] Record the control's visibility before and after, so a click that leaves the bar up is not reported as dismissed.
- P11 [B] Any new probe file joins the judging inputs (site-capture.ts:796), so reuse cannot hide a rule change.
- P12 [B] The procedure says the first tile is before the click and later tiles after.

### #1081 technical values counted as copy
- P13 [A][B] Cause: `classifyLeaf` ends in `copy` for every bound value the vocabulary does not name. No token list, no global spelling rule, no default flip.
- P14 [A] Use `binding.shown`: a literal left out of it is not copy.
- P15 [B] `shown` does not mean visible text: it names actions and omits some collections.
- P16 [B] The role belongs on the owning binding, and only helps if the composer emits it.
- P17 [B] The report gives values, not field paths. Get a sanitized example per mechanism before cutting.
- P18 [A, after the returns] Combines P14 and P16. An optional `binding.settings` list of field paths in the vocabulary's own path form (`items[].icon`, `linkTarget`), naming literal values that only set an icon, attribute, style, schema or behaviour. `data-extractor.ts` reads it as one more role lookup giving `structure`. `candidate-binding.js` refuses a path that does not resolve to a literal, so writer copy (a ref) can never be marked. `kit/contracts.md` and the two composer procedures tell the composer to fill it. Precedent for an optional declared binding field: `outside`.
- P19 [A] Writer copy cannot reach the default on derived pages (`PROP_NOT_IN_ROLE`), so what is misread is composition literals.

### #1083 static server under Node
- P20 [A][B] Support Node and delete the load hook in `verify-first-paint.js`. Root `"type": "commonjs"` is the cause.
- P21 [A] `integrations/lens/package.json` holding `{ "type": "module" }`. One line added, about 18 removed, no importer, fingerprint or fixture path changes.
- P22 [B] One JSON table read by the server and re-exported by the TS module. Cost, in B's words: moving the real dependency in fingerprints and isolated fixture copies.
- Evidence [A] 2026-12-17, full scratch copy of 09af4f9289 with P21 applied: `static-http.mjs` imports on Node 24.21.0, Node 26.13.1 and Bun 1.4.5; `tsconfig.hooks` and `tsconfig.skills` typecheck results and 96 lens and static-http tests are the same before and after; `check-mockup-types.ts --self-test` passes. Nothing under `integrations/lens` uses `require`, `module.exports` or `__dirname`.

## prime-project-name (#1084)
- P23 [A][B] Name fixed at quote time, stored on the quoted batch, read back at submit, shown in the quote. A disk round trip must prove `parseBatch` keeps it.
- P24 [A] One required `project_name` in the quote request for every source, written by the phase.
- P25 [B] The script builds it from facts it already has: `PBN - <client.name>` from the network config, `Website - <canonical host>` from the sitemap. Direct Mode has no certain identity, so its Prime quote must supply who it is for.
- P26 [A][B] More than one batch gets a part number. No date, no append, no lookup by name.
- P27 [B] A quoted batch stored without a name is refused at submit and needs a fresh quote. Sent and confirmed history loads unchanged.
- P28 [A][B] Monkey and none stay as they are. No live project is created.

## docs-match-code
- P29 [A][B] #1085: three text edits, no fork. The renderer line points at the resolved version instead of quoting one. The lease line separates the refresh from the checks that refuse. The services line goes.
- P30 [A][B] #1079: lists and language are already fixed. Profile lookup language stays. Close that part.
- P31 [A][B] #1079: no provider-free route is built. Decline it with the reason.
- P32 [B] State the DataForSEO requirement before the phase starts, at blueprint:1795.

## A's leaning
P3 to P6, P8 to P12, P18, P21, P25 with P26 and P27, P29 to P32.

Leaves: review-record (#1080), review-consent (#1082), literal-settings (#1081), lens-module (#1083), prime-project-name (#1084), docs-match-code (#1085, #1079). No dependency between them.

## Not carried
- P7: the reviewer can already read the prior file that P3 makes exist. A new output is an extra part the report does not ask for.
- P14: duplicate of the better P18. It cannot reach one field inside a list item.
- P17 as a gate on cutting: P18 does not depend on which values the site holds. The limit is stated instead: existing compositions keep reporting until they are recomposed (signpost 5a).
- P22: more moving parts than P21 for the same result.
- P24: the script already reads both names, and a typed label can be wrong.

## Positions that differ
P7, P14 and P17 against P18, P21 against P22, P24 against P25.

## Rebuttal: map-rebuttal (2026-12-17)

Seat B, address t6q4, relabelling skipped, return slots/map-rebuttal-B.md. Nothing disputed on P4, P21, P22, P24 to P32.

- [B] against P18: a literal can be a visible label, so "literal" is no proof of a setting. Partly carried. The vocabulary lookup runs first, so a field the vocabulary calls copy can never be marked. What is left is a custom label the composer marks wrongly. That is the composer's own judgment and stays as dissent.
- [B] against P18: one path can hold two different values, and `section.props` also feeds page data. Carried. Checked at `extract-template-family.ts` `applyPropsPassthrough`. A setting now matches by path and value, and resolves against binding literals and `section.props`.
- [B] P17 stays a scope gate until the site shows paired examples. Not carried. Ground: with path and value taken from the composition itself, the rule does not depend on which fields the site has. Stands as dissent.
- [B] against P9: the first match may be hidden, and a layout box is not visibility. Carried, with `checkVisibility` as in page-measure.mjs `EXPR_FIRST_SCREEN`.
- [B] against P10: an in-flow bar moves the action without covering it, so layout must be measured again after dismissal. Carried.
- [B] P7: an interrupted run leaves no bound pair. Not carried. Ground: the reviewer reads the causes before capture, while the pair is whole (finished-site-review.md Step 1). After an interrupted run the next one judges every page again, and Step 3 still reads sanctioned causes from `sanctions.yaml`.
