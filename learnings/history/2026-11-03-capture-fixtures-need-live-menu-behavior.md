# Capture fixtures need live menu behavior

Date: 2026-11-03. Judgment lesson from grouped-site-nav, slot B check.repair.

## Case

The group capture test opened two hand-written details elements without the renderer-owned exclusivity script. It passed, while the real emitter closed earlier groups between browser calls. The later all-panel visibility measurement then reported two hidden links on a fitting menu.

## Evidence

Reviewed head: 5a7718a4b0c7c5cddc6fe27320f816171ab024b2.

- Leaf: issues/open/nav-hierarchy/grouped-site-nav, review-A.md F1 and review-B.md F1.
- Red: implementation/check-repair-f1-red-1793667895508-2079722.log, hidden_links 2 instead of 0, using the real site-1 emitter and its script.
- Green: implementation/check-repair-f1-final-1793668056076-2133659.log, fitting, overflowing and hidden-link cases on the real emitter.
- Product repair: 49ec699852 plus f500ed4224 measures one active group at a time.
- Regression: 8bd7fa1fc0 adds the real-emitter capture case in page-measure.test.ts.

The log paths above are relative to the leaf and are read with akrogon log.

## Learning

A state-capture proof must include the production behavior that changes that state. For interactive markup, use the emitter and its sanctioned script before concluding that isolated markup proves the integrated capture. Whether a fixture models the relevant state transitions requires judgment, so no issue is seeded.
