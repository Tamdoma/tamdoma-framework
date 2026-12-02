# Review A: repair-allowance-per-walk (initial, blind)

Base reviewed: `18b8df3f7c49952ba2dadf35af40d4cafb001d47`. Reviewed head: `398e8c0df50910c4bccfff863ab06320d09abf3f` (6 commits, 18 files, +715/−31).

## Verification evidence

- `akrogon verify` receipt green on the reviewed head: `implementation/check-setup-1796126390907-1759129.log`, `implementation/check-cheap-1796126414171-1759129.log` — `verify leaf 398e8c0df5: green`.
- Criterion proofs all green on the reviewed head and cited in `implementation/report.md` with the exact commands `plan.md` names (proof-prep 90/90, proof-vrr 32/32, proof-hash 48/48, proof-csd 55/55, proof-instr 21/21, proof-ctx, proof-fnc 8/8, proof-hlp 6/6, proof-copies no hits).
- Deliberate breaks B1–B8 recorded in `plan.md` Implementation notes with per-break logs: B1, B2, B4–B8 red as predicted on the correct test; B3 green with a traced reason (`openCycleSite` is unreachable-violation inside design-prep because `affectedSites` already gates the loop; the per-member necessity is demonstrated by B5 at the boundary where the violation can exist). I verified the trace against `update-cycle.ts` and the loop structure — the judgment holds.
- Proof freshness: all proof runs happened after the final rebase onto `18b8df3f7c`; no test, helper or fixture changed after any of them. No proof-command correction was needed; none taken.
- No paid sessions, no grants used — the leaf has none to use; the record matches.

## Judgment against the brief's done-criteria

- C1/C2/C3 (design-prep per-walk): the tests exercise the real CLI with producer-shaped ledgers, including the spec-gate pass on emitted specs. The implementation matches D4 exactly (loose stamp read, per-site `openCycleSite` id, shared-function gate, per-kind emission, rebind verbatim). Verified.
- C4 (merge routing): see F1/N1 below for the one documentation and one behavior note; the locked outcomes themselves are correctly implemented and the routing preserves base semantics for every no-cycle shape.
- C5: verified by grep — no `repairs_used` comparison against `DESIGN_REPAIR_ALLOWANCE` survives in either script; remaining reads are type checks, bookkeeping writes and the shared function's arguments, which the criterion explicitly allows.
- C6: hash stability proven with the pinned pre-leaf digest `d3b31032…` across null/string stamps and both key positions, sync and async. Verified.
- C7: the agreement rule implements exactly the design's revision gate and per-key stand-down; the deliberate-break fixture case is present and its red was shown at planning. Verified.
- C8: both copy instructions and the example manifest carry the stamp; `site-package-rules-context` sweep stays green, so the rule text lives only in `sitePackageRules()`. Verified — except the sibling step file in the same subsystem carries a now-wrong sentence, F1.

## Fix findings

### F1. `rendered-review-verify.md` step 5 keeps a routing sentence the leaf's own behavior contradicts

- What: the step-5 edit replaced the allowance sentence but left the following sentence unchanged: "A pair involving a site that already spent its repair blocks that repaired site instead of moving the repair to its peer." Under the merged semantics this is wrong for exactly the leaf's new behavior: a member stamped in an earlier cycle with an open walk cycle *has* already spent its repair, yet the leaf's own criterion-4 behavior puts the request on it without blocking anything (the implementation comment in `verify-rendered-review.ts` states the correct rule). The doc now describes a lifetime-poison the product no longer has.
- Realistic source: the leaf's own merge outcomes — the design-prep verify flow produces such pairs in every post-launch walk of a network whose sites carry pre-launch repairs (the exact #951 population this leaf exists to serve); an agent executing the rendered-review-verify phase reads this step file as its instructions.
- Consequence today: the executing agent is told merge blocks pairs the product in fact serves, so it misreads blocked-row files and request envelopes when investigating or reporting a walk — documentation of behavior the leaf itself changed is wrong in the same file the leaf correctly edited one sentence of.
- Hits: the documentation bar (a wrong claim in the doc describing the changed behavior) and the spirit of criterion 8 (worker instructions carrying correct information); the merge step is the natural home of the routing rule the leaf rewrites.
- Suggested repair (small): rewrite the sentence to the implemented rule, e.g. "A pair involving a member that does not hold the allowance blocks its non-holding members instead of moving the repair to a count-holding peer; a member holding only through the walk rule takes the request without moving the spent member's repair." Exact wording is the repair seat's; the truth it must state is the shipped routing.

## Nit findings

### N1. Walk-holder rotation vs count-holder suppression is asymmetric and design-silent

Reproduction: pair [S spent-in-walk (stamp = open cycle), B holding through the walk rule (earlier-cycle stamp)] — B takes the request while S blocks, a second repair for the same design inside one walk. Pair [S spent-in-walk, F fresh (repairs_used 0)] — F is suppressed with S (no request) per the locked O4.5 pin. Two holders are treated differently depending on which arm of the rule they hold by. Why deferred: every outcome is exactly what the locked criteria pin (O4.1 pins the walk-holder rotation; O4.5 pins the fresh-member suppression), the design text never addresses pair rotation, and the loop stays bounded per walk (each member spends at most once per walk). The asymmetry is a consequence of combining the per-walk rule with the preserved base poison, recorded in `plan.md` Implementation notes. Promotion evidence: a design statement of whether pair rotation inside one walk is intended, or a live network showing repeat repairs of one design inside one walk as a real cost.

### N2. `design-prep.ts:790` comment says "the one-repair-per-cycle bound" without saying which cycle

Concern: pre-leaf the phrase meant the manifest's redesign generation; post-leaf the bound is per update-cycle walk. The words are ambiguous where the reader most needs the distinction. Why deferred: `holdsDesignRepairAllowance` carries a precise comment at its definition, and the D6 callsite visibly passes the open cycle id, so the misreading is shallow. Promotion evidence: none needed beyond the next reader confusion; if F1's repair touches prose anyway this is a two-word fix worth folding in — left to the repair seat's judgment, not required.

## Other checks

- AREA.md: the diff contains no AREA.md file; nothing to list. No documented behavior beyond the subroutine/step files and in-code rule list changed; `docs/` and `.claude/docs/` never mention the allowance (grep-verified), so no human doc is affected — matches plan D11.
- No test mocks its unit under test: design-prep and check-site-design cases run the real CLI; merge cases call the real exported function through the real parser.
- No expectation was changed or deleted anywhere in the diff; all test changes are additions (plus the `VALID_SPEC` fixture extension and the lookalike licence-path fixture repair, both with real sources: the emitted spec shape and the current `parseFont` contract respectively).
- `learnings/LESSONS.md` untouched; no lesson claim to verify.
- The lookalike fixture repair (`licence.txt` → `fonts/licence.txt`) matches the current `parseSitePackage` strictness, verified against `site-design.ts` — the cited real source holds.
- The `mergeSites` construction reads the manifest through `parseSitePackage` for already-validated packages and per-member `openCycleSite` from the ledger the script already reads — matches D5 and the K4.3 limitation the plan openly accepts (function-boundary proof, not the full gate path).

## Verdict

`fix` — one Fix (F1), two Nits. Everything else verified.
