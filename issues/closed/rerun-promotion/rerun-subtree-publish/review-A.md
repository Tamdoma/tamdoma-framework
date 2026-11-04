# Review A: rerun-subtree-publish

Base `2b844bbd1f`, reviewed head `9299b25c6f`. Verification evidence: `akrogon verify` green on `9299b25c6` (implementation/report.md), run-check `rerun-tests-impl2` 29/29, `shared-promotion-suite` 9/9, `hooks-typecheck` 0.

## Scope checked

Whole initial diff against plan D1–D9, brief criteria 1–6, design exclusions. Surfaces: `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/hooks/tests/promotion-recheck.test.ts`. Read-first docs followed: `handoff-schema.md` Shared-Owned Output stays generically true; `.claude/hooks/AREA.md`, `docs/reference-index.md`, `integrations/seo-spider/docs/test-guide.md` name nothing the diff stales — no documented behavior changed. No AREA.md in the diff. No `Test-Change` trailers to judge for A (B's duty anyway); test commit trailer present and cites the addition.

Traversal checked: `validatePathSecurity` refuses `..` in every `outputs.*` value at dispatch (`path-security.ts:52`), and `.`-only `rel` segments collapse inward via `path.join` (T-`rel='.'` blocks as stray, never escapes); `decideSpecPath` independently blocks `..` in `.spec/` paths. No escape reachable.

## Findings

### F1 — Fix: stray-entry block misses the re-run shape with no new output inside `<rel>`

Source: done-criterion 5 (scenario the criterion names, blocks as its outcome). Brief: "A re-run whose local root holds an entry outside `<rel>`, other than `promotion.yaml` and `promoted-to.txt`, blocks completion naming that entry, and nothing is moved." The condition is "local root holds an entry outside `<rel>`" — the criterion does not require `<rel>` to hold output.

The stray scan (`localEntriesOutsideRel`, error at shared-promotion.ts in the record-match branch) runs only inside `localSubtreeHoldsOutput(roots) === true`. A re-run whose local `<rel>` is absent or empty while the local root holds `stray-dir/` (a worker that wrote outside its declared subtree, then produced nothing — or wrote before halting) takes the predicate-false repair path: verification remaps to the stale shared subtree, passes, promotion returns `alreadyPromoted`, completion passes with the stray silently stranded — the defect class the criterion names ("not stranded silently").

Consequence today: completion passes on a stray output that should block; the stray stays local forever, next re-run carries it again. Reachable: `full-crawl-analysis` writes `<site-slug>/` (creates the dir) but can equally leave a root-level artifact when a step misdirects output; the empty `<rel>` shape is exactly the halted-rerun case final-check C3 documented.

No test covers this shape: the missing case is a re-run with `stray-dir/` at the local root and `<rel>` empty or absent, expecting a block naming the entry. Fix moves the stray scan ahead of the predicate split in the record-match branch (strays exist whatever the predicate says) and adds the case on the existing fixture.

### N1 — Nit: first promotion with stray local entries publishes them into the shared root

`ensureSharedPromotion` renames the whole local root on first promotion; an undeclared sibling entry beside `<rel>` is published to shared, not merely stranded. Same mechanism family as F1 but the criterion is re-run-scoped and the design scopes the stray refusal to the record-match branch ("local entries outside `<rel>` are refused by the promotion step" in the design's leaf-review text names that branch). Deferred: proving it a defect needs a decision on whether first promotions inherit the stray refusal — a scope question for the fork, not a code bug under locked design. Promote to Fix if the fork/design names first promotions in the stranded-output clause.

### N2 — Nit: `localEntriesOutsideRel` names deeper-ancestor strays without their ancestor context

The error joins `path.relative(localRootPath, ...)` so `a/extra` at `rel=a/b` reports as `a/extra` — correct and nameable. Concern only: a stray named `promotion.yaml` inside an ancestor dir is flagged payload/stray depending on level; root-only bookkeeping rule is consistent, just worth knowing during debugging. No consequence today; stated for the repair seat's awareness.

## Verification status

No `checks` failure, no advisory run, no grants used, no env consumed. `akrogon verify` receipt: green on the reviewed head. Diff inspection found no skipped planned test; `check rerun-tests-impl2` ran on content identical to the committed head.

## Verdict

`fix` — one Fix (F1) and two Nits.
