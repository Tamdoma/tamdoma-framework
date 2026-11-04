# Re-run publication

## Question

1. A passing re-run of a shared-owned phase finds a same-origin shared root and new local output. What happens? 1a (rec) replace only the handoff's deliverable subtree inside the shared root; 1b visibly block and leave the move to the operator; 1c replace the whole shared root.
2. What decides "new local output" and which files verification reads? 2a (rec) one predicate in shared-promotion.ts scoped to the handoff's subtree, used by both `validatedPromotionRoots` and the promotion step; 2b a root-wide "any entry" predicate; 2c file hashes.
3. Shared root with no readable or a foreign record? 3a (rec) keep refusing.
4. Add a promoted/replaced word to the passed notice? 4a (rec) no; 4b yes.

### Carries

Signposts (forks/signposts.md, Taken): 4a structured records decide; 5a framework code only; removing over adding. Intake #541.

## Findings

Merged: slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, slots/map-rebuttal-C.md.

- (A,B,C) `deriveSharedDeliverableRoots` keeps only `deliverables/<category>/<name>`; for #541 the root is `seo/technical-seo-audit` and sites are subfolders (C: `technical-seo-audit.md` and `backlink-portfolio-audit.md` blueprints write `<site-slug>/`). better-than-training, inspected 2026-11-04.
- (A,B,C) the record-match branch of `promoteSharedDeliverableForHandoff` checks obligations against shared, writes the marker and returns `alreadyPromoted` without reading local files; `validatedPromotionRoots` makes verification read the stale shared copy (B F2, C F2).
- (C R4) `writePromotionMetadata` writes `promotion.yaml` at the root, one level above the site folder, so the reporter's "missing record" was most likely at `shared/deliverables/seo/technical-seo-audit/promotion.yaml`; the intact-record branch then matches the report exactly. Recorded for the close, unproven.
- (C R2) the same branch blocks a first run for a second site under an already promoted root ("missing required artifacts"); subtree replace promotes it.
- (C R3a) `deliverable_dir` can equal the root (handoff-schema.md Shared-Owned Output, brand-tokens default), so the subtree may be the whole root holding `promotion.yaml`.
- (B R1) verification also checks handoff outputs and obligations outside `deliverable_dir` (`collectObligations`, `runDeliverableVerification`); those could be stranded.
- (B R2, C R3b) a root-wide predicate would pin verification to local for every later site once one run leaves output, and break interrupted-rename repair of another site.
- (B R3) removing shared then renaming leaves a window with no published subtree; (C R3c) a cut-off there leaves shared `<rel>` missing and local `<rel>` present, which the same path finishes on recheck.
- No external operation: filesystem only (B,C).

## Taken

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Subtree replace. With `<rel>` the handoff's `deliverable_dir` below the promotion root: when the shared root exists with a record naming this local root and local `<root>/<rel>` holds output, remove shared `<root>/<rel>` and move local `<root>/<rel>` into its place, keeping sibling folders and `promotion.yaml` (with its `consumers`); when `<rel>` is empty (deliverable is the root), remove every shared entry except `promotion.yaml` and move every local entry except `promotion.yaml` and `promoted-to.txt` in; then write the forwarding marker as today. Remove and move stay two steps; a cut-off between them is finished by the same path on recheck. A local shared-owned output or obligation outside `<rel>` that verification checked is not stranded silently: completion blocks naming it (B R1). Decided by signposts 1a (silent stale output first) and function over form: the intake's expected result is "shared holds the new output". Rejected 1b (keeps today's hand move on every re-run), 1c (erases sibling sites, C withdrew it). Standing dissent (B): accepts 1a only once R1-R3 are proven in code and isolated fixtures; carried as done-criteria.
- 2a. One predicate in shared-promotion.ts: "local `<root>/<rel>` exists with an entry other than `promotion.yaml` and `promoted-to.txt`"; when true, `validatedPromotionRoots` returns null for this handoff so verification reads the local files, and promotion replaces; marker-only local keeps today's shared remap and repair. Reason: one rule, two consumers (systems thinking). Rejected 2b (B R2, C R3b), 2c (more code, proves equality not newness).
- 3a. Keep refusing a record-less or foreign shared root (bare-root test stays). Reason: 4a, ownership unproven.
- 4a. No notice change. Reason: removing over adding; with replace the shared copy is the new output. Rejected 4b (C offered it as optional and does not insist).

Corrections after the focused final-shape check (slots/rerun-publish-final-check-B.md, slots/rerun-publish-final-check-C.md), A's, 2026-11-04:
- Empty `<rel>` (deliverable is the root), replacing the entry-by-entry move (B R3, C 1 found the same unrecoverable cut-off): copy the shared `promotion.yaml` over the local root's `promotion.yaml` so `consumers` survive, delete local `promoted-to.txt`, remove the shared root, then run today's first-promotion path (`ensureSharedPromotion`), which renames the whole local root. Every cut-off lands on an existing path: before the removal the replace re-enters; after it the shared root is absent and the first promotion keeps the local record (pinned by `promotion-recheck.test.ts` "recheck preserves a promotion record written before the rename"); after the rename the marker repair runs. Taken from C over B's pending-publication state record, because it adds no new state (removing over adding). Non-empty `<rel>` is one remove plus one rename; a cut-off leaves shared `<rel>` absent and local `<rel>` whole, and the same path finishes.
- Predicate (B R4, C 3): local `<root>/<rel>` is a directory with at least one entry (`readdirSync`, not `existsSync`); `promotion.yaml` and `promoted-to.txt` are excluded only when `<rel>` is empty; for non-empty `<rel>` any entry counts.
- Diagnostic (C 2): the `shared-promotion-conflict` emit in `evaluateVerificationDisposition` tests the shared record itself, so a same-origin re-run whose local verification fails is not told its record does not match.
- Recorded only (C 4): `technical-seo-fix.md` reads and appends `promotion.yaml` per site folder while the record lives at the promotion root; this fix neither fixes nor worsens it.
These change the mechanism, so the leaf-review exchange doubles as their focused check (named in its brief).

Leaf-review corrections (slots/leaf-review-B.md, slots/leaf-review-C.md), A's, 2026-11-04: the corrected mechanics checked against the code by C; recovery limit stated (B R6): a cut-off during the recursive removal of a root-level shared folder can leave a record-less partial shared root, which stays refused with local payload and carried record kept for the operator, with no new state to cover it (removing over adding); repair-path wording follows the root-only bookkeeping predicate (B R5); local entries outside `<rel>` are refused by the promotion step before any removal, from the filesystem, instead of threading ownership through obligations (C 1); `<rel>` comes from the segments `deriveSharedDeliverableRoots` already splits (C 2).
