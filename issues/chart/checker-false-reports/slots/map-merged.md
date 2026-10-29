# Merged map: checker-false-reports

Sources: map-A.md, map-B.md, map-C.md. HEAD 867f672f9, 2026-10-28. All six defects exist on HEAD (A,B,C). B and C reproduced each one by running the real code in scratch (T1); A read code (T3 equivalent).

## Evidence corrections

- E1 (#449): link units do NOT keep their paragraph as `container`. `assignContainers` (candidate-binding.js) overwrites it with the current heading (B,C probes). A's map was wrong here.
- E2 (#453): `findComponentMapEntryForFile` matches components-relative and bare forms only. It does NOT match `src/components/...` (B probe; C's claim that it does is contradicted by B's run and by its code: `relPath` is relative to the components dir). The design contract (design-create-components/kit/contracts.md) shows bare and components-relative forms (A).
- E3 (#453): three failure modes, all probed (B,C): basename lookup; `>` inside a class value breaks the walk-back and the cut at the first `>`; `class:list` never matches `class\s*=` in the legacy and variable paths. Also a same-basename collision (C). Check 12 has no fixture or self-test anywhere (C).
- E4 (#455): wider than reported: a ref to an array prop with inline `itemFields` also misfits by construction (C). check-extracted-entries already discards ref-binding misfits and re-judges real data values (A,B,C). No per-field binding form exists; a nested object is read as a literal and skips claims (B,C).
- E5 (#452): the wrong rule is locked by `fail-nested-mdinline` + self-test in `test:sb-arch-selftests` (B,C). Four docs prescribe the mdInline-in-`<p>` form (A). Hard rule 1 in content-rendering-helpers.md ("every set:html receiving Markdown MUST wrap it in md()") contradicts rule 4 (B).
- E6 (#458): conditional: only when `src/data/_approved` is absent (A,B,C). Sink path is a `const` in arch-create-analytics-config config-schema.yaml, pinned by analytics-config-contracts.test.ts (A,B,C).
- E7 (proof homes): every `.claude/hooks/tests/*.test.ts` runs under `hooks:selftest` (A, package.json). Composition tests that call checkBinding live there (composition-spine, landing-composition). `test:check-extracted-entries` (rest-b), `test:sb-arch-markdown-fields` (rest-c), `validators:verify-render-coverage-fixtures` (rest-b) all pass on HEAD (B,C).

## System view (A,B,C)

One rule kept in two places, with the fix landing in one (#448, #455), a fixture locking the checker side of a writer/checker disagreement (#452), a checker reading a contract by its own assumption (#453, #458), and no fixture holding the input shapes consumers actually send.

## Decisions

- D1 #448: one exported scheme rule (`:\S`) in candidate-binding; check-extracted-entries imports it and deletes its copy (A,B,C). href/media props stay always-checked; `javascript:`/unsupported schemes stay rejected (B,C).
- D2 #449: where the paragraph-to-links tie comes from.
  - O1 stop `assignContainers` overwriting link containers, then add an all-links-covered rule in `auditCoverage` (C). Cost: changes a shared inventory field that heading-containment claims and checkBinding's unbound-unit skip read; blast radius across composition, landing and extraction suites.
  - O2 leave inventory alone; in `auditCoverage`, parse the paragraph's own markdown links, require each to match a covered link unit by label and href in order, and require the text outside the links to be separators/whitespace only (B; A's rule shape).
  - Both: negative cases with real words around the links and a missing link must still fail (A,B,C).
- D3 #452: check 8 matches `md(` only; fixture flips to pass; a `<p set:html={md(...)}>` fail case stays (A,B,C). Hard rule 1 wording reconciled with rule 4 (B; C says no writer change needed).
- D4 #453: lookup through one shared helper plus a quote/brace-aware opening-tag read plus `class:list` recognition (A,B,C). Differ on the `src/components/` prefix: accept it in the helper (B) vs refuse as off-contract (A). C did not address it (relied on E2's wrong claim).
- D5 #455: shape misfit judged only for literal bindings; ref bindings keep membership, resolution, claims, dangling and shown checks (A,B,C). Include the array-itemFields twin (B by rule, C explicitly).
- D6 #458: skip exactly the contract sink path, unmatched real page JSON still halts (A,B,C). Path source differs: read the schema const at runtime (A), literal path plus an agreement test reading the schema (B), data-root-relative literal (C).

## Pitfalls (A,B,C unless tagged)

- Fix lands in one copy again: D1 deletes the copy.
- #449 rule masks dropped prose: separator-only leftover plus negative fixture.
- #452 flip deletes the only negative: keep the md() fail case.
- #453 basename fallback mis-assigns a same-named nested component (C): path match first, basename only for bare declarations.
- #453 "prose" substring false-pass: test with multi-token class values (B).
- #455 abstention becomes a hole: literal misfit stays proven at composition and extraction (`fail-props-misfit` stays green).
- #458 basename skip under `_approved`: match the exact path.

## Leaf split (differs)

- A: 4 leaves by checker file: binding-checks (#448, #455), link-paragraph-coverage (#449), architecture-gate (#452, #453), analytics-sink-skip (#458).
- B: 6 leaves, one per issue.
- C: 5 leaves: #452+#453 together (same file and self-test), the rest one each.
- All: no dependencies; file overlap is merge coordination only.
