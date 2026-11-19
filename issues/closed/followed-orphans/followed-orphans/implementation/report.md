# Implementation report: followed-orphans

Serial-solo run (plan wave = 1 unit, config `implement: subagents` → serial-solo, no workers, no sub-briefs). Slot A, 2026-11-18.

## Changed files and reasons

- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` — the leaf's whole product change. Added `canonicalKey` (fragment-strip + `new URL().href`, http/https only), `isSourceBlocked` (`nofollow`/`none` tokens in any `Meta Robots *`/`X-Robots-Tag *` column), `followIndex`/`robotsColumns` collection, the canonical-keyed walk graph (`internalByKey`, `hyperlinksToDestination`, `hyperlinkRowsBySource`, `redirectsBySource`), BFS seeded by the crawl start plus every internal page whose destination-keyed raw Hyperlink row count is below `Inlinks`, `cause` on `orphans[]` (`no_inlinks`/`nofollow_only`/`unreachable`), `source_robots: "not_captured"`, and the partial outcome (`orphans: []` + one `data_not_available` finding) for missing `Follow` or unmatched start. `appendGap` gained an optional `extra` evidence record (plan D6). `LINK_REQUIRED_COLUMNS` unchanged.
- `.claude/skills/test-audit-technical-seo/docs/consumer-design-notes.md` — the `sitemap_membership` sentence now names `cause`, `source_robots`, and the partial outcome (the only prose surface the leaf owns).
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` — committed at `fb375439f` in plan.synthesis, before product code, with `Test-Change` trailer. New `followed-orphans walk` describe (8 tests) plus `cause`/`source_robots` assertions on existing tests.

## Base and head

- Refresh: `git fetch origin` + `git rebase origin/main` — already current; base `a7062d76dbecbdbe44855729464efbd46a31a6fb` (= `AKROGON_BASE`), no rebase needed, no conflicts.
- Committed head: `91a889b35` `fix(followed-orphans): judge sitemap orphans by followed-link reachability` (test commit `fb375439f` precedes it).

## Commands run (kept output)

- `check fo-implement-tests: 0` — `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` on `91a889b35`: **18 pass, 0 fail, 125 expect() calls** — the criterion proof for all six done-criteria (plan.md Verification table).
- `akrogon verify` on committed head `91a889b35c5b5dd378065de63f15218f25396fdb`: **green** (the `checks.cheap` receipt check.review requires).
- Prior plan-pass logs cited in `plan.md`: `check followed-orphans-tests-before2` (8-fail red at base), `check fo-green-recheck` (18 pass), violation logs `fo-violation-{follow,seed2,fragment2,robots3,noindex,start,nofollow-col,source-robots}` (each condition case shown red by a temporary mapper edit, reverted before commit).

## Done-criteria → proof

| Criterion | Proof | Result |
|---|---|---|
| 1 nofollow-only / unreachable causes | `a member reached only through a Follow=false row…` — 4-entry address→cause map | pass on `91a889b35`; red at base (`tests-before2`) |
| 2 reached/start/hub not orphans | `the crawl start, a member behind a followed chain…` — 6 kept addresses absent from orphans; `hub/` in `link_export_incomplete` | pass; violation `fo-violation-seed2` shows `hub-post/` orphan when seed dropped |
| 3 slashless + unmatched start | `a manifest site without the trailing slash…`, `a start matching no internal Address…` | pass; violation `fo-violation-start` red |
| 4 missing `Follow` | `a link export without a Follow column…` + `the completeness preflight accepts…` (real `check-ingest-input-completeness.ts` on a `triage-rule-edges` scratch copy minus `Follow`, exit 0 `{complete:true}`) | pass; violation `fo-violation-nofollow-col` red |
| 5 `source_robots` | `with no robots column…` — `not_captured`, Follow-alone judging | pass; violation `fo-violation-source-robots` red |
| 6 committed bundles unchanged | g2b + triage-rule-edges pinned address sets + `source_robots` absent + new `internal-all-robert` gap test | pass on `91a889b35` |

## Count lines / grants

No `grants[]`, no `produces[]`, `env: []`. Zero paid or live launches — no count lines required.

## check.fix — F1 repair (2026-11-18)

Finding (review-B F1, handed to A): the criterion-4 preflight case transformed the committed `triage-rule-edges` export with `/,"(true|false)",/`, which removed data cells but left the `"Follow"` header — the preflight ran on an input still declaring the column, so the case could not catch a regression requiring `Follow`.

Repair: extended the same transform's alternation to `Follow`, so the scratch `all_inlinks.csv` drops the header and its data cells (header 16→15 columns, `Follow` index −1, verified by `parseCsv` on the transformed file). Expected outcome unchanged: exit 0, `{"complete":true}`.

- Before commit: `91a889b35` (test commit `fb375439f`)
- Repair commit: `c31055b75` `test(followed-orphans): remove the Follow header in the preflight case` (Test-Change trailer citing review-B F1)
- Proof rerun on `c31055b75`: `check fo-checkfix-tests: 0` — `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`, 18 pass 0 fail
- `akrogon verify` on `c31055b753d2431ae995a3ba3def6330e6464dd9`: **green**
- Refresh after repair: `origin/main` still `a7062d76dbecbdbe44855729464efbd46a31a6fb`, no rebase needed.

## Known limitations / unverified criteria

- No criterion is unverified; all six pass on the committed head.
- `HTTP Redirect` traversal has no dedicated synthetic case (redirect edges only match in `startMatched` and mid-walk); g2b's one redirect row (`apps.elfsight.com`, external) exercises the loop harmlessly. Recorded, not a gap: the design binds the mechanism and the cost of a fixture outweighs its coverage.
- Deliberate simplification: BFS uses `queue.shift()` on a plain array — O(n) shifts per frontier; at export scale (~9k rows) this is linear-enough and keeps the code minimal.
