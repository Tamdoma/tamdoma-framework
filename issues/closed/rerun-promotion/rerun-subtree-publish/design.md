# Design: rerun-subtree-publish

## Binding decisions, verbatim

From issues/chart/rerun-promotion/forks/rerun-publish.md, Taken:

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

Signposts carried (issues/chart/rerun-promotion/forks/signposts.md, Taken): 1a silent stale output first; 4a structured records (filesystem entries, `promotion.yaml`) decide, never prose or timestamps; 5a framework code and framework fixtures only, never client `.spec`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: a bug fix, so criterion 1 is shown failing on the base and passing after; each criterion is proven in the existing hooks suites through the real `promoteSharedDeliverableForHandoff`, `validatedPromotionRoots` and posttool completion entry on temporary spec roots; existing promotion and recheck tests stay; no machinery, no outside call; filesystem only.

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/shared-promotion.ts`: the predicate (local `<root>/<rel>` is a directory with an entry; root bookkeeping files excluded only when `<rel>` is empty), `validatedPromotionRoots` (null when the predicate is true), the record-match branch of `promoteSharedDeliverableForHandoff` (subtree replace; empty-`<rel>` record carry then `ensureSharedPromotion`), and computing `<rel>` from `getPrimaryDeliverablePath`;
- `.claude/hooks/posttool/posttool-core.ts` `evaluateVerificationDisposition`: the `shared-promotion-conflict` emit tests the shared record itself;
- the record-match branch of `promoteSharedDeliverableForHandoff` returns an error listing local root entries outside `<rel>` (other than the root bookkeeping files) before any removal, so the block arrives through the existing `shared-promotion-failed` path and its recheck command (C);
- the existing test files where the proof cases land (beside the cases in `.claude/hooks/tests/shared-promotion.test.ts` and `promotion-recheck.test.ts`), chosen by the plan.

Consumers of the changed state: `deliverable-verification.ts` `remappedObligationPath` and `obligationSatisfied` are prefix-based, so obligations under `<root>/<rel>` still resolve at shared after the move (C); `writeForwardingMarker` stays at the root; `recheck-completion.ts` re-enters the same path after a cut-off; `technical-seo-fix.md` reads shared packs (its per-site `promotion.yaml` mismatch is out of scope).

Exclusions: no notice change, no pending-publication state record, no repair of client networks' shared folders, no change to how the promotion root is derived (`[category, name]`); `CanonicalDeliverableRoots` gains `<rel>` from the segments `deriveSharedDeliverableRoots` already splits (C), the per-site `promotion.yaml` mismatch in `technical-seo-fix.md`.

Recovery limit (B): automatic recovery covers a cut-off before the shared-root removal begins, after it completes, and after the rename; a cut-off during the recursive removal of a root-level shared folder can leave a record-less partial shared root, which stays refused with the local payload and carried record kept for the operator.
