# Implementation report: sourced-name-allowlist

Serial-solo run (each planned wave holds one unit); no workers.

## Base and head

- Base (`AKROGON_BASE`): `6e35a47d87923b895ca84898d4b6f997bd4bab1c`
- Committed head: `e0a3569830023288f5859337eff22d539135898b`
- Refresh: `git fetch origin` then check — branch already based on `origin/main` tip `6e35a47d8`; no rebase moved the branch.
- Commits: `1b3119335` (planned tests, red-first), `e0a356983` (product + docs).

## Changed files

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — new exported `sourcedProperNouns(geography)`: for each provider `facts[].claim` and `parseRanking(ranking).label`, matches the checker's run shape and emits every contiguous ≥2-token sub-sequence in verbatim and edge-trimmed forms (D2); `buildReviewProperNounAllowlist` unions it (D3).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `properNounAllowlist` computed once: baked list ∪ `sourcedProperNouns(provider_context)` when context non-null; feeds the per-paragraph `unknownProperNoun` scan and the `runReviewPageChecks` ctx (D4).
- `SKILL.md` (:115), `kit/quickref.md` (:34), `subroutines/targeted/page-kind-{about,comparison,home,provider_review,service,topn_list}.md`, `subroutines/targeted/repair-{links,paragraphs,review}.md` — one statement each that names in the brief's provider fact claims and ranking label are allowed (criterion 5).

## Criterion proof

| Criterion | Command | Head | Result |
|---|---|---|---|
| 1–4 (verify boundary: criteria 1, 2, 3) | `bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | `e0a356983` | 57 pass, 0 fail — `check sourced-names-contract: 0` `implementation/check-sourced-names-contract-1792584660440-3453302.log` |
| 1–4 (assembly boundary: criteria 1, 2, 3, 4) | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | `e0a356983` | 48 pass, 0 fail — `check sourced-names-assemble: 0` `implementation/check-sourced-names-assemble-1792584660740-3453389.log` |
| 5 | Diff review: each file named in plan.md carries the statement; see diff `1b3119335..e0a356983` | `e0a356983` | verified by inspection |

Red-first evidence (planned reds, recorded at plan time): `check-sourced-names-contract-1792584514932-3420319.log` (4 red), `check-sourced-names-assemble-1792584518775-3422243.log` (5 red).

## Checks

- `akrogon verify` on committed head `e0a356983` (fresh checkout, `checks.cheap`): **green** — `verify cheap: 0` `implementation/check-cheap-1792584736408-3488825.log`, `verify leaf e0a356983...: green`.
- No `advisory` checks configured. `merge_checks.verify` deferred to merge per protocol.

## Known limitations

- None. All five done-criteria have passing proof or the design-mandated diff-review observation.

## Notes for review

- D2's edge-trimmed form strips leading/trailing non-alphanumerics from run edges only; interior token punctuation (abbreviation periods, commas between tokens) is preserved in the verbatim form.
- `provider_context` non-null adds the union on every page kind, matching the design's note that prep fills it site-wide on review sites.
