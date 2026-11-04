# Merged map: rerun-promotion (#541)

Sources: A's reading, slots/map-B.md, slots/map-C.md, 2026-11-04.

## How it works today (A,B,C)

`deriveSharedDeliverableRoots` (shared-promotion.ts) maps a deliverable path to the root `deliverables/<category>/<name>` and ignores deeper segments (B F3, A). For #541 the handoff's `deliverable_dir` is `.../deliverables/seo/technical-seo-audit/facemedstore-com/`, so the promotion root is `seo/technical-seo-audit`, which can hold several sites. When the shared root exists with a `promotion.yaml` naming this local root, `promoteSharedDeliverableForHandoff` checks obligations against shared, writes `promoted-to.txt` and returns `alreadyPromoted`; it never reads the new local files (A,B,C). Before that, `evaluateVerificationDisposition` (posttool-core.ts) uses `validatedPromotionRoots` to remap every obligation and placeholder scan to the shared root, so the re-run's own files are never verified (B F2, C F2). `ensureSharedPromotion` refuses any existing shared root. Promotion runs after verification; failures emit `shared-promotion-failed` and block (A).

## Q1. A passing re-run finds a same-origin shared root and new local output. What happens?

- O1a replace the whole shared root with the local root, carrying `consumers` forward (C pick). Break later: with per-site subfolders under one root (A, B F3), replacing the root erases sibling sites' packs that only exist in shared.
- O1b visibly block completion, name both paths, leave the move to the operator (B pick). Cost: every re-run of a shared phase needs a hand move, today's workaround.
- O1c (A) replace only the handoff's deliverable subtree inside the shared root (`shared/<rel>` from `local/<rel>`, `<rel>` = the deliverable path below the root), keep siblings and `promotion.yaml` (with `consumers`), then write the marker. Cost: one more path computation; the old subtree is gone (no recovery, `.spec/` is gitignored, C).
- Rejected by both: warn but record success (B O1c); keep `.previous` copies (C O1c).

## Q2. What counts as "local holds new output"? (B,C)

- O2a any entry other than `promotion.yaml` and `promoted-to.txt` (C pick); B O2a the same predicate, used to block. Filesystem entries only, never log wording or timestamps (B,C, signpost 4a).
- O2b compare file sets and hashes (B O2b): more code, proves equality not newness.

## Q3. Which files does verification read on a re-run? (B,C agree)

The same predicate decides before verification: when local holds output, `validatedPromotionRoots` returns null and verification reads the local files; marker-only local keeps today's shared remap (interrupted-rename repair). One predicate in shared-promotion.ts, two consumers.

## Q4. Shared root without a readable or with a foreign record (B,C agree)

Keep refusing; the bare-root test stays. The reporter's record-less state stays blocked until the record exists.

## Q5. Visibility (C)

C: emit `shared-promotion-replaced` and name promoted or replaced in the completion notice (`emit` goes to stderr, hidden at exit 0). (A) open: with replace, the intake's expected result ("shared holds the new output") holds, so a notice may be redundant.

## Fog both name

The reported run "passed with no warning", yet every existing-shared-root branch blocks or writes the marker; the run may have taken a skip route (no handoff, or ownership resolved `workspace`) (C Q1, B Q3). Not needed to build the fix; recorded.

## Where slots differ

- Q1: C replaces (whole root), B blocks; A proposes subtree replace.
- Q5: C adds a notice; A doubts it is needed.
