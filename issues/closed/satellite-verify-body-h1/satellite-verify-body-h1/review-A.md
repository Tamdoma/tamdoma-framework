# Review A: satellite-verify-body-h1

Base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`. Reviewed head: `ab4557bba3b5297b700fbb7c6def4fce6c629d91`.

Diff: `verify-network.ts` +9 lines (import, `ITEM_KIND` entry, `checkPage` scan) and `verify-network.test.ts` +57 lines (one new test). Two `Test-Change:` trailers on the test commits, both consistent with their commits.

## Findings

No Fixes, no Nits.

## Judgment

- **D1–D3 implemented verbatim.** `findBodyH1s(doc.body)` runs inside `checkPage` right after `site.bodies.set(slug, doc)` / `const bodyHash`, before the paragraph prose scan, so `body_h1` items precede `unknown_proper_noun` items in the same bucket — matching assembly's ordering (`assemble-page.ts:334` before the `paragraphs` loop). The scan runs unconditionally of `staleGen`, so a stale-hash page still gets its `body_h1` item alongside `body_hash_mismatch`. Detail string `body line <n> <text>` + code `body_h1` reassembles to the exact `repair.items` string `repair-paragraphs.md` documents.
- **Correct input.** `doc.body` is the committed page body without frontmatter — the same text the renderer halt (`site-dist.ts:849`, `source.bodyMarkdown`) scans and semantically the same input assembly checks. An injected `<footer>` block is a single HTML line and cannot produce an h1 token under markdown-it with `html: false`, matching the halt's input.
- **`ITEM_KIND` mapping required and present.** `gate-repairs emit` fails closed on an unmapped code (AC7.2 contract); `body_h1: 'paragraphs'` is the map entry that makes the finding emittable. Verified in `gate-repairs.ts`: `items` passes verbatim into `repairs[].items`, so the paragraphs worker sees each `body_h1` item (design's open point).
- **Consumers traced.** `repair-paragraphs.md:26` already resolves `body_h1` (delete the heading line); `write-satellite-batch/SKILL.md:93` documents the same resolution in the assembly loop; `site-dist.ts` halt text names this skill as the repair route — now true.
- **Test proves all three criteria at the real boundary.** The test runs the real `verify-network` main over a finalized-network fixture. C1: `site-1/page-02` emits exactly `['body_h1: body line 4 page two title', 'body_h1: body line 12 nested heading']` — one item per h1 with line and text as reported. C2: page-03 (h2/h3 + fenced `#`) emits no entry. C3: after deleting h1s and restamping, `repairs: []`. Red on base shown at `implementation/check-body-h1-criteria-1792741473021-1741050.log` (entry absent), green on head at `implementation/check-body-h1-criteria-1792741632857-1926929.log`.
- **Test-Change judgment.** `63a131b3a` corrected planned line expectations 3/9 → 4/12 with a cited real source: `doc.body` carries the assembled-page leading newline, so `findBodyH1s` (1-based) reports one line later than the plan assumed. The red log at `implementation/check-body-h1-criteria-1792741586865-1862344.log` shows the received items as `body line 4`/`body line 12` — the expectation was wrong, not the product. Valid under the one-expectation-correction exception.
- **Docs unchanged, correctly.** `verify.md` lists no finding codes; no documented behavior changed in the diff's other surfaces. The new behavior (a `body_h1` repair item) is already covered by `repair-paragraphs.md`. No `AREA.md` in the diff.

## Verification evidence

- `akrogon verify` on `ab4557bba`: `verify cheap: 0` — `implementation/check-cheap-1792741669830-1929394.log`, `verify leaf ab4557bba: green`.
- Criterion proof green on head: `check body-h1-criteria: 0` — `implementation/check-body-h1-criteria-1792741632857-1926929.log`.
- Report `implementation/report.md` records base/head, the refresh (no movement), and the correction evidence.

Verdict: **ready**
