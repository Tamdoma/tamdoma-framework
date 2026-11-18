# Systems notes, slot E

Counts ran at framework HEAD, 2026-11-17. Unmarked claims cite a seed or command. The rest are marked inference.

## 1. Stocks

- S1 checks: 97 `verify-*` files under `.claude/skills`, 8 `verification-gates.json` files, 814 test files, 195 of 218 package.json scripts named for test or verify.
- S2 hand-kept copies of one contract: 45 skills carry catalog key-inputs tables (#667). The wrong `document.addEventListener('pageshow'` string sits in 11 files in dev-build-astro alone (grep), across kit, guides, verifiers and fixtures.
- S3 installed consumers on older state: the 43 seeds name at least 9 consumer repos, most read on release `cdaafb3` copies, several on sites built before the artifact that now blocks them existed (#646, #677, #684).
- S4 lessons: `learnings/LESSONS.md` 271 lines, 209 history files. On 2026-11-17 a learn-issues pass re-filed 11 of them as seeds (#663-#673 group), some dating to September.
- S5 false confidence: tests outside every typecheck (#665), cleanup hooks bun test never runs (#671), proof commands that run zero tests (#669), replay consumers shipped with the test inside (#670).

## 2. Flows

- F1 check inflow: the standard fix for an escaped defect is a new blocking check. Eleven of these 43 seeds are literally "no check notices X." Check outflow is near zero (inference: no seed in the set asks to remove a check, and removal reads as losing safety).
- F2 change rate vs discovery lag: 3,493 commits in 30 days (`git log --since`), 1,367 of 8,383 in 90 days touch `*verify*` or `*gate*` paths. Consumers find defects weeks later on a release copy. The drain works (382 closed leaves), but much of its throughput repairs the check stock itself.
- F3 the ratchet: checks pin their own current form. A test requires `framework:verify:core` to start with `--parallel` (#633). Check 23's regex requires the broken `document` listener (#657). The nav-closure self-test `spec-absent` expects the fail-open pass (#646). Changing the behavior means first defeating its own guard.

## 3. Reinforcing loops

- R1 gate loop: defect escapes, add blocking gate, gate is written against source text or a copied list, it drifts or false-fires, correct work blocks, operator accepts residue or adds an intent-file exception, surface grows, more escapes. Symptoms: #642, #647, #651, #654, #655, #657, #646, #662.
- R2 copy loop: a contract is re-stated in prose, catalogs, templates and examples. Each copy drifts alone, each drift files a seed, the fix adds a cross-check, and the cross-check is one more pattern that can drift. Symptoms: #636-#639, #653, #663, #664, #666, #667, #678.
- R3 consumer-lag loop: a new required artifact ships (build-origin, promotion record, nav spec, gate inputs). Old sites cannot produce it, the walk blocks, the work is done and deployed outside the framework (#676, #677 state this), so the framework loses the run that would have exposed the next defect. Symptoms: #646, #676, #677, #684.
- R4 verify-cost loop: more tests make verify heavier, parallelism compensates, memory fails on consumer machines (#633, four runs, changing failure sets), verify gets skipped or locally relaxed, defects slip, more tests get added.
- R5 whole-file loop: a framework writer owns a whole mixed file, operator content is destroyed or frozen (#675, #681, #636), the operator works around it outside the framework, the file diverges, the next run flags or overwrites it again.

## 4. Balancing loops, and why they under-correct

- B1 residue acceptance should absorb false gates, but it is broken for non-parallel phases (#680) and, inference, its counts read as operator choices, not as a false-fire rate per gate. Wrong signal.
- B2 lessons are written but not drained. A September lesson still "Checkable" in November, converted back into a seed, is the loop admitting it does not self-apply (S4).
- B3 gate self-tests aim at stability, not truth: they assert the literal current behavior, including wrong behavior (F3).
- B4 `framework:update` should drain S3 but only updates framework-owned paths. It never migrates consumer project files (#677) or shared packs (#684). The drain pipe does not reach the stock.

## 5. Root mechanisms

- M1 checks judge a proxy instead of the artifact they claim: source patterns, copied lists, nav residency, a presence test, a crawler count. Explains #642, #647, #651, #654, #655, #657, #646, #662, #682, #683, #669.
- M2 one contract, many hand copies in prose. Explains #636, #637, #638, #639, #653, #663, #664, #666, #667, #678.
- M3 new required state ships with no migration and no degraded mode for the installed base. Explains #646, #676, #677, #684.
- M4 whole-file writers over mixed-ownership files. Explains #675, #681, #636, and #634 inside the framework's own manifest flow.
- M5 one generic mechanism overloaded past its shape: `manifest_path` (#652), unit `path` as one file (#649), hash-current outcomes invalidated by the system's own rewrite (#634).
- The rest are plain bugs or a missing feature (#631, #632, #648, #661, #673, #679, #633). M1-M5 plus these cover the 43 (inference on the split).

## 6. Cuts and simplifications

- C1 cut copied lists; derive them. Role list from `section-shape-contract.ts`, satellite skill list from skill folders, catalog key-inputs generated from subroutine manifests or deleted. Breaks: JS verifiers need a generated artifact to read. Already caught: the repo already regenerates generated files after rebase (LESSONS.md).
- C2 cut source-pattern checks that cannot prove their claim (#647 checks 10 and 13 are the type case). Breaks: some real truncation escapes the build gate. Already caught: render and composition coverage judge the built pages, which is where dropped content is actually visible.
- C3 cut nav-closure's residency model. One dist link-graph function, shared with the sitemap orphan mapper (#683). Intent file stays only as a named exception list. Breaks: nothing checks "the nav spec was followed" as such. Already caught: that claim was never the harm; orphan pages were.
- C4 cut whole-file ownership for `_redirects`, `_headers`, `.env.example` additions: framework owns a marked block, preserves the rest. Breaks: the framework can no longer guarantee the whole file. Already caught: the redirect-continuity verifier and CSP freshness check read the final file and can judge the merged result.
- C5 cut self-pinning tests (F3). Gate tests assert the claim on one correct and one broken fixture, not the literal string. Breaks: less protection against accidental wording change. Already caught: the literal was protecting a defect in all three cited cases.
- C6 make migration part of "done" for any new required artifact: an update step or a named degraded mode ships with it, or it does not become required. This adds one rule and removes M3 as a class.

## 7. Effect on this session

Regroup by mechanism where the mechanism is the work: one chart for M2 (emdash-env-docs, skill-catalog-drift, #653, #678 become proof cases of "one source per contract"), one for M3 (#646, #676, #677, #684), and M1 seeds checked against `issues/chart/framework-proxy-gates`, already handed off, before charting them twice. Plain bugs stay in their baskets.

Signposts question: may a leaf remove a check or copy instead of repairing it, and must a new check name what it replaces? Without that rule, F1 keeps filling S1.
