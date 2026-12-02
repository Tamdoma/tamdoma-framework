# Review A: claim-number-reader

Slot A, check.review, 2026-12-01, blind (no contact with B, peer review unread).

- Base: `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`
- Reviewed head: `31ee3de9cc146d390491f5608c9651bfc2f2e5bd` (two commits: test `a790782758`, product `31ee3de9cc`)

## Verdict: ready

No Fixes, no Nits.

## Verification evidence read

- `implementation/report.md` — base/head, refresh record, criteria linkage; consistent with the branch.
- `verify leaf 31ee3de9cc146d390491f5608c9651bfc2f2e5bd: green` — setup 0 (check-setup-1796139912424-2289298.log), cheap 0 (check-cheap-1796139944102-2289298.log). The cheap lane includes `skills:typecheck` and `lint`, so the new code typechecks and lints.
- `check content-weaver-contract: 0` (check-content-weaver-contract-1796139890311-2283338.log) — 95 pass 0 fail, run on the final product code with the unchanged test file.
- plan.md's recorded evidence: base red (5 discriminating tests red exactly as planned), scratch green (95 pass), three mutant demonstrations each killing exactly their target cases. Read back in substance: the planning logs match the claims.

## Diff judgment against plan, criteria and design

- D1/D2 implemented as planned: `NUMBER_PATTERN_SOURCE` is the brief's verbatim arrangement, one `readNumbers` consumed at all six sites. Verified live: `grep` for the plain scan literal in the contract file returns nothing outside the shared source constant; the only remaining `\d` regexes are rank-item integer markers (`^(\d+)\.\s`) — list numbering, not dossier/printed figure scans, correctly out of the design's six-site scope. No colliding `readNumbers`/`NUMBER_PATTERN` names exist in `_shared/libraries`.
- Six sites each consume the reader correctly: dossier-side scans take `.value`; the of-scan builds from the shared source fragment and strips before `Number`; the mask scan uses `index`/`raw.length` for blank ranges; `printedNumbers` pushes comma-stripped `digits` and keeps its letter-adjacency filter against the raw text offsets. The lookahead placement question (brief arrangement vs correction arrangement) is moot — plan probed them observably identical on every input class, and the correction's requirement is satisfied either way.
- Value semantics verified by hand-tracing the regex: comma-free input reads byte-identical to base; malformed groups fall back correctly ("1,8000" → 1 and 8000; "1,2" → 1 and 2 — the pre-existing European-decimal reading is preserved, which matters because tightening it would have been a regression); leftmost-first alternation order cannot prefer a shorter grouped match over a longer plain one.
- `matchAll` reuse of the module-level global regexes is safe: matchAll clones internally (probed in planning, lastIndex stays 0) and all use is synchronous.
- `assertFieldClaimCoverage` consumes `printedNumbers`/`claimSentences` through the same reader automatically; consumers (`assemble-page`, `verify-network`, `home-display`) need no changes and got none — minimal diff, one owned surface, as planned.
- Criteria 1–4 proofs: planned tests green on head; bug-fix red evidence complete. The unchanged regression pins pass at base by construction — plan records this transparently with mutant demonstrations (M1 no-lookahead, M3 comma-space merging, M4 of-scan divergence), each verified as killing exactly its target case. This satisfies the deliberate-break rule for the pins.
- Criterion-4 construction: the mixed-price body is the only non-vacuous construction under the locked semantics — the pre-fix failure on a lone "$1,900" print was the fragment-collision artifact (probed), not a real guard. The conflict is documented as a plan note for review per the design-wins rule; the implementation matches it. The alternative reading (value-mismatch detection for misprints) would be new machinery outside the reader, which the design's standing interpretation explicitly excludes.
- Model-choice review: nothing in this leaf decides by model output; the reader is mechanical with one right answer per string. No model-choice reading applies.

## Fixture and regression sweep (beyond the cheap lane)

`test:satellite-content` runs only in the rest-b merge lane, so I swept for recorded fixtures whose outcomes the changed reading could alter: no comma-grouped digit sequences (`[0-9],[0-9]{3}`) exist in `write-satellite-content/test/fixtures/`, `write-review-copy/test/`, the satellite-network fixture network, or the client-voice-spine satellite-write recording's bodies/briefs/evidence. The one comma hit (`of 15, a count`) is comma-space, not a group. Comma-free input reads byte-identical to base, so heavier-lane outcomes are unchanged. The deliberate semantic tightenings (plain "1800" now demanded against comma claims; fragment collisions gone) are the criteria's own content.

## Docs

Opened `citation-rule.md` and `cross-site-copy-rule.md` (the only docs naming claim bindings): both describe binding/credit semantics only, no number-format claims, nothing the diff contradicts. No documented behavior changed. No `AREA.md` in the diff. No doc is affected — one line as required: no documented behavior changed.

## Checks

Failed checks: none — verify green. No `checks`-command red, no retries needed. No paid runs exist in this leaf, so no paid-evidence comparison applies. Test-Change trailer check is B's duty; the test commit carries the trailer in the correct form for added cases (judged here incidentally as conforming).
