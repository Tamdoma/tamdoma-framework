# Review A: sourced-name-allowlist

- Base: `6e35a47d87923b895ca84898d4b6f997bd4bab1c` (`AKROGON_BASE`)
- Reviewed head: `e0a3569830023288f5859337eff22d539135898b`
- Commits: `1b3119335` (planned tests, red-first), `e0a356983` (product + docs)

## Evidence

- `check sourced-names-contract: 0` `implementation/check-sourced-names-contract-1792584660440-3453302.log` — 57 pass on `e0a356983`: criteria 1, 2, 3 at `runReviewPageChecks` with `buildReviewProperNounAllowlist` output.
- `check sourced-names-assemble: 0` `implementation/check-sourced-names-assemble-1792584660740-3453389.log` — 48 pass on `e0a356983`: criteria 1, 2, 3, 4 at `assemble-page` main.
- `verify cheap: 0` `implementation/check-cheap-1792584736408-3488825.log`, `verify leaf e0a356983...: green`.
- Red-first: `check-sourced-names-contract-1792584514932-3420319.log` (4 red), `check-sourced-names-assemble-1792584518775-3422243.log` (5 red), both on `1b3119335` before product code.

## Judgment

Criteria coverage matches the plan: `sourcedProperNouns` reads only fact claims + `parseRanking(ranking).label` (D1); the two-form sub-sequence enumeration satisfies the brief's three written forms and keeps the criterion-2 negative (D2, verified green both checkers); builder union covers prep and verify (D3); the assembly union is computed once and feeds both consumers (D4); checker rules unchanged (D5); every criterion-5 doc line updated (D6). Design exclusions held: no checker unification, no link-strip change, no per-page-subject scoping, no `issues/` paths on the branch.

No AREA.md in the diff. Doc claims match the shipped behavior; no dead pointers.

## Findings

### Fixes

None.

### Nits

- N1 `page-kind-home.md` `about-snippet` and `page-kind-service.md` `service-description` name provider fact claims but not the ranking label, while the sibling composition lines in the same files name both. A writer reading only the step line could wrongly exclude a label name; the composition line in the same file covers it. Deferred: the full rule is stated on the same page and in SKILL.md/quickref; promoting evidence would be a writer that dropped a label run on the strength of the step line alone.
- N2 `sourcedProperNouns` emits verbatim entries with unmatched interior punctuation (e.g., an unmatched `(` inside a claim's run); such entries can never match. Harmless dead entries bounded by fact size; promoting evidence would be a real claim producing a stray entry that wrongly admits a body run.

## Verdict

ready

Last operation: review-A.md written, verdict recorded below.
