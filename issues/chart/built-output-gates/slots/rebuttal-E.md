# Rebuttal E: built-output-gates

Disagreements only. Evidence read 2026-11-18 at head `def6a2465a`.

## F1 orphan-evidence

Q1 O2 changes the property. Both reporters define the defect as zero inbound links from another page (#646 "zero inbound internal links", #683 "no inlink from any other page", INTAKE.md, operator tier). Reachability from `/` is a different finding, and O2's intent-file entry points put a declaration back in as evidence, which is mechanism 1 again. An unreachable mutually linked cluster is real but belongs to crawl-depth reporting, not this gate.

Q3 O3 rests on `Inlinks` equalling the hyperlink row count, shown on one real export (C). Nothing in the merged notes establishes that equality across Screaming Frog versions or crawl configs, and a count minus self-rows mixes whatever the count means with row units. O1 needs no count semantics because the rows are already parsed (`map-sitemap-membership.ts:180-188`, practitioner). Preserving the recorded bundle's output is not evidence for O3: that bundle carries `Inlinks` with no hyperlink rows, which is internally inconsistent input. The output change under O1 is a recording cost to name in the leaf, not a reason to keep the count rule.

pick: Q1 O1, Q2 O1, Q3 O1

## F2 schema-identity

O2's cost is understated, including in my own map. It creates a second owner of the site URL (D's point), and its producer doc edits touch recorded model-facing inputs: the schema-spine producer recordings ran `planning/ecommerce-schema-recommendation` as a route target (`.claude/hooks/tests/fixtures/schema-spine/recordings/producer-ecommerce/output/log.md:11`, practitioner). O1 needs no doc edit because the renderer already resolves `[site-url]` from the site, and `readUrlPolicy` already returns that site to verifiers (`file-route/index.js:100-126`, practitioner).

O1 as merged is missing one piece from O2: a used non-URL token bound nowhere still produces per-route `SCHEMA_MISSING_ID` lines carrying the literal bracket pattern (my #660 scratch run, section 1 of map-E). The parser refusal for used-and-nowhere-bound tokens should carry into O1. Also, Q2's "`[current-url]` from the route" must mean the Q1 policy pathname joined to the site, not the plan key, or #655 returns inside the token value.

pick: Q1 as merged, Q2 O1 with the parser refusal kept

## F3 pre-page-gate

O2, my map's pick, does not fix the documented command: it passes no `--dist-root`, and `parseDistRoot` returns `DIST_ROOT_MISSING` before any check runs (`lib/dist-dir.js:24-26`, practitioner). O1 edits `pre-page-gate.md`, a hashed recorded input with no grant covering its re-record, so it is not executable inside this chart. O3 gets the same pre-page run without touching the recorded input, and its `--strict` branch keeps the post-build failure real.

pick: O3

## F4 check-19-layers

F4: none

pick: O1

## F5 lifecycle-target

Q2 O2's cost is understated. The current regex requires the listener, `persisted` and an `init(` call inside a bounded text span in the layout (`motion-check.js:49`, practitioner). Rewriting `document` to `window` keeps rejecting valid shapes, such as a named handler or D's mount helper, and text still cannot prove dispatch: the Chromium probe in the merged notes is runtime evidence, which is what the e2e reads. The consumer-layout gap under O1 is real, but the regex never proved behavior there either, since the broken document form passed it. Separately, D's single mount function overclaims in Q1: the typed header binds pageshow for menu state, not motion, so its listener stays a second copy either way.

pick: Q1 as merged, Q2 O1

## F6 page-data-set

F6: none

pick: as merged

## F7 fence-reader

F7: none

pick: as merged

## Leaf split

F3 and F4 should be two leaves, against the C,E grouping that includes my map. The merged mechanism list already separates them (3 timing, 5 source-text), their owned files differ (`dist-dir` gating and composition checks against `css-checks.js`), and each has an independent pass/fail pair. One leaf per mechanism (7a) decides it.
