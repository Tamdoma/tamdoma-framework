# Review A: review-page-contracts

Base: `92c08936e48657d5876b21bd13b4aef49ac3ebe9`. Reviewed head: `fcc5cff32f7886c3cf9bea1a40f8cfa4e02df07b`. Debate off; no positions/rebuttals exist (expected).

## Verification evidence

- `bun test ./.claude/skills/write-satellite-content/test/` → 14 pass, 0 fail, 127 expects (rerun by reviewer).
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (only pre-existing test-audit-backlink-portfolio warnings). `bun run hooks:typecheck` → clean.
- Criterion-1 grep `reviewRating|review_rating_value|#reviewer|REVIEWER_POOL|name-pools/reviewers` over both skills → no hits, exit 1.
- No `AREA.md` files in the diff.
- Docs: `docs/reference-index.md` names no review/providers page; the changed behavior is documented by the in-diff skill docs (SKILL.md, process.md, per-site.md, post-weave.md, page-kind-*.md), which match the code. Upstream mentions (arch-define-entity, arch-differentiate-satellite-anatomy) describe site_type and provider_name only; no documented behavior changed there.
- Dispatch ordering confirmed in source: page write → review checks → manifest + refusals written → aggregated `POST_WEAVE_CHECKS_FAILED` throw. Matches D7.
- `mapping.json` provider_review cell and forbidden list match D1-D2 verbatim; LocalBusiness exception path moved to `payload[*].about`.
- Report's manual arch run records real provider URL `https://www.sunwardair.example/` in `about.url` (criterion 1 report line present).

## Findings

Nits:

- N1 — `loadProvidersDossier` validator strictness: evidence entries for names not in `providers` pass (the check enforces no duplicate evidence names plus every provider covered, not a bijection), and `google_review_count` accepts non-integer numbers though the design says `Sourced<integer>`. Inert today — stray evidence is never read — but the loader accepts dossiers outside the design's literal shape.
- N2 — `assertSourcedNumbers` accepts a printed number when any dossier value with the same printed form has its URL present; the number need not be attributed to the correct provider. This is the D7 algorithm as specified, but it widens the recorded "qualitative claim" limitation to numeric misattribution (e.g. printing Valley Comfort's 4.6 as Sunward Air's rating passes if the valley-comfort URL is footnoted).
- N3 — Dispatch allowlist is built with `buildReviewProperNounAllowlist(geography, undefined)`; the handoff carries no persona, so multi-word persona credentials fail `UNKNOWN_PROPER_NOUN` through dispatch. Already recorded in the report's known limitations; confirmed real, not hidden.
- N4 — `runReviewPageChecks` closes over `refusals` declared later in the function body (TDZ-safe since calls happen after declaration), and `postWeaveFailures` duplicates data already in `refusals`. Cosmetic.

No Fix findings. All seven acceptance criteria verified: templates/mapping/slots cleaned per D1-D3, arch `providers_path` input and dossier token rule per D4, self-contained validator per D5, dispatch threading per D6, three post-weave checks on written bytes per D7, docs/fixture per D8, resolver/map per D9, tests per D10.

## Verdict

`nits`

---

## Re-check after check.fix (repair head `5da9e1975`)

Inspected only the repair diff `fcc5cff32..5da9e1975` (content-weaver-contract.ts +8, review-page-contracts.test.ts +30/-3).

- N1 resolved: `evidenceNames.length !== names.length` now rejects stray evidence entries (bijection enforced); `Number.isInteger` check rejects non-integer `google_review_count`. Two new tests cover both rejections.
- Dead `seeded.review.author.name` token removed from `TOKEN_VALUES`; no review template references it (render tests still pass).
- N2, N3, N4 unchanged; no new blocking finding introduced by the repair.

Rerun evidence: `bun test ./.claude/skills/write-satellite-content/test/` → 16 pass, 0 fail, 129 expects; `bun run hooks:parity` → 17 pass; `bun run contracts:verify` → ok; `bun run hooks:typecheck` → clean.

Verdict: `nits` (unchanged).

---

## Merge record (slot A)

- Rebase target: `origin/main` @ `9d1879553`. Prior reviewed head: `5da9e1975`. Resolved head: `1dc500e10` (+ merge commit `4c3f513f8`).
- Conflicts: `preflight.md` (upstream layout-plan-retirement dropped `layout`, ours added `providers dossier` — kept both). Semantic conflict: upstream `writer-handoff-no-layout-key.test.ts` pinned required inputs to 8 keys; updated to 9 with `providers_path` + `providers.json` fixture (design's predicted combined list).
- `git range-diff 92c08936e..5da9e1975 9d1879553..1dc500e10`: only the preflight conflict hunk and upstream context shifts; repair commit applied clean.
- Post-rebase checks: `bun run hooks:parity` 17/17, `bun run contracts:verify` ok, `bun run hooks:selftest` 1544/1544, `bun test ./.claude/skills/write-satellite-content/test/` 18/18, `bun run hooks:typecheck` clean.
- Push: `9d1879553..4c3f513f8 HEAD -> main` fast-forward.
- Lesson written: `learnings/history/2026-09-22-sourced-number-value-keyed-misattribution.md` + LESSONS.md line (N2), left for operator commit.
