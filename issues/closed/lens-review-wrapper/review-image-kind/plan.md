# Plan: review-image-kind

Date: 2026-11-29. Seat: A, plan.synthesis.

## Scope read

Brief done-criteria:

1. `reconcilePolicy` on `img-src 'self'` returns `img-src 'self' <REVIEW_API_ORIGIN>`; on `default-src 'self'` with no `img-src` it appends `img-src 'self' <REVIEW_API_ORIGIN>`; on `img-src 'none'` it returns `img-src <REVIEW_API_ORIGIN>`. For each of the three, `evaluate(policy, 'image-element')` is not allowed before reconcile and allowed after. A policy with neither `img-src` nor `default-src` gets no `img-src` from reconcile and evaluates `image-element` as allowed with `governing_directives: [null]` before and after. Red first on the base commit. Proof: own tests at the contract boundary, including the shared review CSP case table.
2. A review deploy proof holding `image-element` verdicts governed by `img-src`, by `default-src` and by none validates against `deploy-log.schema.json`; an `image-element` verdict with `governing_directives: ["connect-src"]` is rejected. Proof: own test of the deploy-log schema.
3. A served review page whose enforced policy does not allow images from the Lens API origin is refused by the review widget probe with `REVIEW_CSP_REFUSED` naming `image-element`. Proof: own test at the `probeReviewWidget` boundary.

Design bindings honored: decision 2a exactly (fifth kind `image-element`, requirement `{ requiredSource: REVIEW_API_ORIGIN, baseDirective: 'img-src', directiveChains: [['img-src', 'default-src']] }`, schema branch with `governing_directives` one item from `[null, "img-src", "default-src"]`, other properties as the `api-connection` branch; no logic change in `reconcilePolicy`, `evaluate`, `evaluatePolicyOccurrences`, the review wrapper or deploy-core). Case-table cases that used `img-src` as an unrelated directive move that role to `font-src`, and explicit `img-src` cases cover criterion 1. Hand-copied kind lists in tests are rewritten so expected values come from the contract or state the property. All criteria are mechanical with one right answer; no model-choice reading applies anywhere in this leaf.

## Decisions

- D1: `REVIEW_REQUEST_KINDS` gains `'image-element'` as the fifth and last array entry, and `REVIEW_CSP_REQUIREMENTS` gains the locked row exactly as designed. Position last: the wrapper parity test compares `verdicts` (in `REVIEW_REQUEST_KINDS` order) against `Object.values(expectedEffectiveDirectives)` (insertion order), and JavaScript object key order is stable across spread overrides of an existing key, so kind order and table order must agree; last placement matches both. The `satisfies Record<ReviewRequestKind, ...>` clause makes a missing or misspelled row a typecheck failure. No logic change anywhere: `reconcilePolicy` and `evaluate` iterate the table, so the row alone reaches the wrapper (byte-copied contract), deploy-core and the probe.
- D2: the deploy-log schema gains the `image-element` branch as the fifth `oneOf` member: `request_kind: { const: "image-element" }`, `governing_directives` `minItems: 1`, `prefixItems: [{ enum: [null, "img-src", "default-src"] }]`, `items: false`, all other properties byte-copied from the `api-connection` branch. Position among `oneOf` branches is semantically irrelevant (each branch keys on its `const`).
- D3: case-table `img-src`-as-unrelated-directive moves to `font-src` in exactly the three cases the design names — `multiple-enforced-policies` (policy B), `comma-bearing-meta-source-path`, `already-reconciled` — preserving each case's original meaning (an unrelated restrictive directive passes through untouched). `font-src` is the design's named example and is governed by no review chain. `already-reconciled` additionally becomes a true fixpoint again: input and output are `allowedPolicy; font-src 'none'; img-src ${REVIEW_API_ORIGIN}` — verified stable under the patched contract at planning (simulation below). `comma-bearing-meta-source-path` carries the same trailing `img-src ${REVIEW_API_ORIGIN}` fixpoint shape so the comma-bearing `font-src` source passes through unchanged (no duplicate-source append: `widenedSources` already sees the origin), keeping the case's meaning an input-equals-output meta parse.
- D4: three new case-table entries cover criterion 1's explicit-`img-src` surface: `image-element-img-src-self` (`img-src 'self'` widened in place to `img-src 'self' ${REVIEW_API_ORIGIN}`), `image-element-img-src-none` (`img-src 'none'` becomes exactly `img-src ${REVIEW_API_ORIGIN}`, the `'none'` dropped), `image-element-img-src-beats-default` (`default-src 'self'; img-src 'none'` — `img-src` widened in place before any appended directives, proving chain precedence). The default-without-`img-src` scenarios are covered by the existing `default-only-self` and `default-only-none` cases, whose outputs gain the appended `img-src` directive. All three new cases carry `connector: { headerPolicyCount: 1, expectedAllowed: false }`: the raw input policy refuses image loads, so the probe loop refuses it (on its input, before any reconcile).
- D5: the `specificDirectives`/`elementDirectives`/`unrestrictedDirectives` constants gain `'image-element': [null]` (the shape most outputs have), and cases whose reconciled output contains an `img-src` directive use inline spreads `{ ...specificDirectives, 'image-element': ['img-src'] }` — reassigning an existing key keeps insertion position, so `Object.values` order still matches `REVIEW_REQUEST_KINDS` order. Governing values were verified by simulation on the patched contract at planning (below): output policies govern `image-element` by `['img-src']` exactly for `default-only-self`, `default-only-none`, `explicit-element-overrides`, `already-reconciled`, `comma-bearing-meta-source-path`, and the three new cases, `[null]` everywhere else.
- D6: the two remaining `img-src` appearances outside the case table stay: `lens.test.ts` `permits commas inside one policy` uses `img-src` purely as a parse subject (no evaluation, no reconcile), and `deploy-core.test.ts` line 11202 feeds `default-only-none`'s *input* to the browser capture test — input policies are unchanged by this leaf, so both are untouched.
- D7: documentation: `integrations/lens/README.md` `## CSP Requirements` gains the fifth table row (Image element, `img-src` → `default-src`, the API origin) and "four required request kinds" becomes "five". No other doc names the kind set (checked: `dev-cf-workers-deploy` SKILL.md and `kit/quickref.md` name only the `REVIEW_CSP_REFUSED` halt code; the CSP docs in `arch-create-analytics-config` and `test-audit-technical-seo` describe production-contribution request kinds, a different concept).
- D8: proof commands: `bun test ./integrations/tests/lens.test.ts` and `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, file level, each through `akrogon run-check` — the same shape the charting baseline and sibling leaf used. No `merge_checks` or whole-suite addition the brief does not name; the configured `checks` command `cheap` is the implement-end gate as usual. No paid launch, no live call, no browser: contract, schema and probe are all deterministic local boundaries (signpost 5a).

## Open-for-the-plan answers

The design's one open question — list every other reader of `ReviewCspVerdict` or `request_kind` and confirm each accepts a fifth kind — answered by live grep of the worktree:

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — type-only import, `verdicts: ReviewCspVerdict[]` in `VerifiedReviewProof`; the union gains a member, no consumer breaks.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — iterates verdicts generically (`every(allowed)`, `failing_request_kinds` collection); no closed enumeration.
- `.claude/skills/dev-cf-workers-deploy/test/review-evidence-types.ts` — type assertions on probe shapes, no per-kind logic.
- `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` — `Record<ReviewRequestKind, ...>` forces the new key into every constants object (compile-enforced once the contract type exists).
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` — imports the canonical contract verbatim at install time; no own copy of kind data.
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` (`REVIEW_ORIGINS`, `reviewGrantFindings`) — scans every directive of production policies for review origins; its `request_kind` values are production-evaluation kinds (`'image'`, `'script'`, …), a different concept, unaffected. Production CSP stays without any Lens origin: this leaf changes neither `REVIEW_ORIGINS` nor `reviewGrantFindings` (design, checked live).
- Hooks tests (`analytics-config-contracts`, `client-handover`, `csp-compiler`, `csp-headers-*`) and the csp-spine fixtures use production-contribution `request_kind` values, unrelated.
- The only closed enumerations of the kind set in the repo are the deploy-log schema (D2) and the hand-copied test literals the design orders rewritten (below). No other reader exists.

## Interface needs

- No new package, no new env input, no new proof machinery: bun test, Ajv (`scripts/libraries/json-schema.ts`) and the existing fixture infrastructure exist at `AKROGON_BASE`; proof commands are plain file-level `bun test` invocations.
- `akrogon status review-image-kind` shows no `Missing:` lines and `env_names` is empty; every proof is local. Nothing paid, no operator blocker.
- New literal interfaces (locked by design): kind name `image-element`; requirement row as in D1; schema branch as in D2.

## Read-first list

- `integrations/lens/review-csp-contract.ts` — the contract: `REVIEW_REQUEST_KINDS`, `REVIEW_CSP_REQUIREMENTS`, `reconcilePolicy`, `evaluate` (the only product TypeScript).
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — `$defs.reviewCspVerdict` closed union (the only other product file).
- `.claude/skills/dev-cf-workers-deploy/test/review-csp-cases.ts` — the shared case table.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — wrapper parity test (lines ~1700-1745), probe tests (~1939-2099), schema tests (~2196-2276), the verdict-count literal at line 2152.
- `integrations/tests/lens.test.ts` lines 62-248 — the contract boundary tests.
- `integrations/lens/README.md` `## CSP Requirements` — the affected doc.
- `issues/chart/lens-review-wrapper/forks/review-fixes.md` `## Charting proofs` 2 — the logo URL proof motivating the kind.
- `issues/config.yaml` — checks: `cheap`; no merge_checks addition.
- `learnings/LESSONS.md` — applied: `bun test` paths carry the `./` prefix; leaf artifacts written to the registered checkout's issues tree (this file); no `as unknown` casts on fixtures.

## Waves and units

One implementation unit: U1 `image-kind` owns `integrations/lens/review-csp-contract.ts`, `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` and `integrations/lens/README.md`, implementing D1+D2+D7. The three test files are already committed at plan time; nothing else changes. Sibling leaf `review-html-no-store` owns `kit/lens-review-worker.mjs` and `test/media-range.test.ts` — disjoint, verified live. Every wave holds exactly one unit, so the run is serial-solo: implement-issue's rule has A implement the plan itself with no workers.

U1 verification: both proof commands green (whole files, so all pre-existing cases stay green beside the new ones), then `akrogon verify` at implement end per the standard flow.

This is not a slow-run leaf: every proof is a local deterministic suite measured at 0.15s and 28s, no live or paid stage exists, so no restart boundaries are needed; a rerun of either proof command is cheap and complete. No paid-test budget applies: nothing in this leaf launches a model or outside call.

## Criterion proofs

### Criterion 1 — reconcile and evaluate for the image kind

- Mechanical behavior proven at the contract boundary by two new tests in `integrations/tests/lens.test.ts` (`image-element` reconcile/evaluate matrix and chain precedence, below) plus the shared case table `test/review-csp-cases.ts` iterated by the existing wrapper parity test and connector probe test in `deploy-core.test.ts`. State before: each input policy (plain `img-src` variants, `default-src` without `img-src`, chain-absent). State after: exact reconciled output strings and before/after `evaluate` verdicts as the criterion states, verified by simulation at planning. Product failure it catches: #939 — a review-served page whose `img-src` blocks `<API origin>/public/partners/<id>/logo` (the missing kind leaves `img-src` unreconciled, the logo 200s nowhere, alt text shows).
- Commands: `akrogon run-check --name lens-contract -- bun test ./integrations/tests/lens.test.ts` (contract tests) and `akrogon run-check --name deploy-core-review -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (table-driven parity and probe iteration). Sizes: lens 0.15s, deploy-core 28s measured at planning. Rerun trigger: any change to `review-csp-contract.ts`, `lens-review-worker.mjs` install path, or the two test files.
- Red at planning: natural red on the base contract — `evaluate(policy, 'image-element')` throws because the requirement row is absent, and the metadata assertions fail; the table-driven tests mismatch on governing-directive count (5 expected vs 4 produced). Recorded below; violation-shape reds for wrong implementations recorded below per the condition rule.

### Criterion 2 — deploy-log schema branch

- Mechanical behavior proven by extending `review CSP verdict schema binds request kinds to canonical directive chains` in `deploy-core.test.ts`: a single proof built by real `evaluatePolicyOccurrences` over three occurrences holding `image-element` verdicts governed by `img-src`, `default-src` and `null` validates against `deploy-log.schema.json`, and the same evidence with an `image-element` verdict carrying `governing_directives: ["connect-src"]` is rejected. Boundary: the real Ajv schema validation the deploy pipeline uses. Product failure it catches: a deploy proof written with the new kind rejected by the schema (or a wrong-directive verdict accepted) — the proof persistence layer of every review deploy.
- Command: same `deploy-core-review` run. Size and trigger as above.
- Red at planning: positive half naturally red (no `image-element` branch in the base schema). Negative half (`connect-src` rejection) is already rejected at base only because the kind itself is unknown; its discriminating red is the wrong-enum violation edit recorded below.

### Criterion 3 — probe refusal naming image-element

- Mechanical behavior proven by a new test in `deploy-core.test.ts`: stubbed fetch serves correct script placement with enforced `content-security-policy: img-src 'none'`; `probeReviewWidget` rejects with `DeployHalt` code `REVIEW_CSP_REFUSED` and `failing_request_kinds` exactly `'["image-element"]'` (a one-element literal by construction: nothing else in that policy can fail). Boundary: the real `probeReviewWidget` over its real fetch/parse/evaluate path, the exact function the criterion names. Product failure it catches: the deploy gate accepting a review page whose CSP blocks the partner logo — the shipped-site failure of #939.
- Command: same `deploy-core-review` run. Size and trigger as above.
- Red at planning: natural red — the base probe evaluates no image kind, the probe resolves, the test's own terminal error fires. Recorded below.

### Decision-condition check (per plan rule)

- D1 chain order against criterion 1's precedence condition (`img-src` governs before `default-src`): the precedence case `image-element-img-src-beats-default` plus the lens test `evaluate(parsePolicy('default-src ${RAO}; img-src \'none\''), 'image-element')` fail on the violation. Shown red at planning by temporary edit reversing the chain to `[['default-src', 'img-src']]`, discarded before the test commit. Red output recorded below (V2).
- D1 `requiredSource` against criterion 1's exact-output condition (outputs carry `REVIEW_API_ORIGIN`): every exact-output assertion fails on the violation. Shown red by temporary edit substituting `REVIEW_SCRIPT_ORIGIN` for the row's `requiredSource`, discarded before commit (V1).
- D1 `baseDirective` against criterion 1's `default-src` append condition (the appended directive is named `img-src`): the `default-src 'self'` append assertion fails on the violation; same violation shape as V1's row corruption — the row is a single locked literal interface pinned wholesale by the metadata test, so one representative wrong-row edit covers the wrong-row decision class; recorded as covered by V1 with this reasoning.
- D2 schema enum content against criterion 2's rejection condition (`connect-src` not in the image enum): shown red by temporary edit adding `"connect-src"` to the branch enum, discarded before commit (V3).
- D2 schema `items: false` against criterion 2's closed-tuple condition (one item exactly): no done-criterion condition states it; the closed-tuple shape is the locked literal interface, pinned by the branch's verbatim copy from the `api-connection` pattern; a violation is reachable but breaks no stated criterion condition — traced, no case. The existing invalid-chain cases already cover sibling branches' shapes.
- Criterion 3's naming condition (`failing_request_kinds` carries the kind): traced — the collection mechanism `failingVerdicts.map(v => v.request_kind)` is shared by all kinds and already proven green on base for four kinds; the new kind's reachability into the failing set is the criterion test itself, shown red naturally. No separate violation shape exists that corrupts naming for one kind only.
- The chain-absent condition (no `img-src` appended, `[null]` before and after) is reachable only by evaluation logic, not by row data: a wrong row cannot produce it, since absent chains skip widening by construction (the `governing === undefined` early return). Traced; the criterion matrix test covers the state itself.
- No decision involves freshness windows, retries, cross-invocation state or loops; reconcile and evaluate are pure single-pass functions, the probe's retry loop is pre-existing and unchanged. No count-over-passing-cases evidence is used anywhere.

## Test red recordings (planning)

Tests committed at plan time as `9a3e689bcd` on the leaf branch, before any product code. Baselines before test edits: `check baseline-lens: 0` (`implementation/check-baseline-lens-1795909488342-1802997.log`, 86 pass 0 fail) and `check baseline-deploy-core: 0` (`implementation/check-baseline-deploy-core-1795909520398-1804127.log`, 467 pass 0 fail).

### Natural red at base — criterion 1, contract boundary

`check lens-contract-plan-red: 1` (`implementation/check-lens-contract-plan-red-1795910371266-2368089.log`) — exit 1, 84 pass 4 fail, exactly the predicted four:

- `Lens review CSP contract metadata`: `REVIEW_CSP_REQUIREMENTS['image-element']` is `undefined` and the kind is absent.
- `parses ordered directives ...`: the expected `image-element` verdict object is never produced.
- `reconciles image-element exactly as the criterion states`: `evaluate(parsePolicy("img-src 'self'"), 'image-element')` throws at `review-csp-contract.ts:213` — `requirement` is `undefined` for the unknown kind.
- `evaluates img-src before default-src for image-element`: same throw.

### Natural red at base — criteria 1, 2, 3 at the deploy boundary

`check deploy-core-plan-red: 1` (`implementation/check-deploy-core-plan-red-1795910401941-2368432.log`) — exit 1, 463 pass 5 fail, exactly the predicted five:

- `review wrapper CSP literals and reconciliation stay in parity`: table expectations hold 5 governing entries per policy against the base contract's 4 verdicts, and outputs lack the appended `img-src` directives.
- `review wrapper reconciles every enforced header and meta policy`: the served-header assertions use the updated `default-only-none`/`comma-bearing` expected outputs the base wrapper cannot produce.
- `review widget probe refuses an image-blocking enforced policy naming image-element`: the probe resolves (no image kind exists), so the test's own terminal error fires — `a policy refusing image loads from the Lens API origin should have halted the review probe`. This is criterion 3's red-first reproduction of #939 in probe terms.
- `review widget probe evaluates every header and meta policy from the shared cases`: the new connector cases refuse/allow against base verdict sets missing the kind.
- `review CSP verdict schema binds request kinds to canonical directive chains`: the positive image proof construction already yields zero `image-element` verdicts at base — natural red for criterion 2's missing branch.

### Violation-shape reds — temporary edits, discarded before the test commit

- V1 (wrong `requiredSource`, `REVIEW_SCRIPT_ORIGIN` in the row): `bun test ./integrations/tests/lens.test.ts -t "reconciles image-element"` — 1 fail, the matrix test's `toMatchObject` on `required_source: REVIEW_API_ORIGIN` fails at line 159 with the diff on `required_source`/`allowed`; covers the wrong-row decision class (source, base directive and kind name are one locked literal row pinned wholesale by the metadata test). Reverted with `git checkout`.
- V2 (chain reversed to `[['default-src', 'img-src']]`): `bun test ./integrations/tests/lens.test.ts -t "evaluates img-src before default-src"` — 1 fail, governing becomes `['default-src']` with `allowed: true` against the expected `['img-src']`/`false`. Reverted with `git checkout`.
- V3 (schema branch present but `"connect-src"` wrongly in the enum, correct contract row in place): `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "review CSP verdict schema binds"` — 1 fail at line 2327: `Expected: false, Received: true` — the connect-governed verdict validates under the wrong enum. Both temporary files reverted with `git checkout`; the committed tree contains test files only.

### Output strings verified by simulation

Before writing the table, the patched contract was exercised in a scratch copy (`/tmp/review-img-sim`, deleted after): every `expectedOutputPolicies` string in the committed table matches the simulated reconcile output byte for byte, including append order (`script-src`, `style-src`, `connect-src`, `img-src`), in-place `img-src` widening before appended directives in `image-element-img-src-beats-default`, the `'none'` drop, the `already-reconciled` fixpoint stability, and the governing-directive values (`['img-src']` vs `[null]`) per case.

## Docs checklist

- `integrations/lens/README.md` — edited: fifth row in the CSP requirements table, "four" → "five" (D7).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — read; names no kind set, no edit.
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — read; names only halt codes, no edit.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md` — read; "every required Lens request kind" is generic, stays true, no edit.
- `docs/reference-index.md`, `.claude/guides/testing.md` — no CSP kind content, no edit.
- No agent doc enumerates the review request kinds.

## Notes for review

- Brief-vs-design conflict: none found.
- TypeScript caveat: the test commit (before product code) intentionally does not typecheck — the case table keys `image-element` into `Record<ReviewRequestKind, ...>` and `lens.test.ts` reads `REVIEW_CSP_REQUIREMENTS['image-element']` before the contract type has the key. `bun test` is unaffected and runs the intended red. No typecheck gate runs on the intermediate commit; implement end typechecks green with product code in place. This mirrors the sibling leaf's accepted red-test commit shape.
- The `image-element-img-src-beats-default` case's probe connector row adds no discriminating value on the input policy (script/connect refuse either way); its value is the parity-test output shape. It is kept because the probe iteration is the cheapest place the case already runs.
- Browsers and live deploys stay unproven per signpost 5a; the wrapper parity test covers the served-header path through the installed wrapper over fake `ASSETS`, which the design (B) accepted as sufficient.
- `upload-review-rejection.test.ts` boots the wrapper but asserts no CSP behavior; the `upload-review-miniflare` fixture carries no CSP (checked live) — unaffected.

## Implementation notes

(none yet)
