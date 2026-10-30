# Review A: consent-script-execution

Base `bacdbf1eb5`, reviewed head `db9805045` (4 commits, 43 files). Diff inspected in full: gate change, stub/consent fixtures, doc lines, EmDash test config.

## Evidence

- `akrogon verify` green on `a0f2d13265` (receipt; report cites it).
- `check selftest-green: 0` — all 15 cases pass on head, including the six new consent cases; base-red log `check-selftest-base-red-1793270554816-1644118.log` shows `banner-deferred-pass` failing `containerGlobal=false loaderRequest=false` on the ungranted gate = #485 reproduced.
- `check emdash-gate-tests: 0` — dist-binding + base-url tests green.
- `check simple-banner-live: 0` — real blepsis/Chrome run against a deny-first `simple_banner` EmDash build, 58.6s, verdict `script-execution: pass` (the plan's live rerun trigger fired since grant eval expressions are new).
- `check consent-lifecycle-selftest: 0` — verifier untouched and green.

## Criterion mapping

- C1: `banner-deferred-pass` asserts pass + `consent {mode, grant:{step:'click [data-consent-accept]', result:'clicked'}}` + checks, ops order `grant_click` before `poll_eval/poll_net`; base red recorded. Covered.
- C2: five sub-cases each have a fixture case: firstpaint pass, `SCRIPT_EXECUTION_CONSENT_ACCEPT_MISSING` with `grant.result='missing'` and no polls in ops, external_cmp pass with `coverage:'bridge'`, bridge-fail naming the consent step in `reason`, `SCRIPT_EXECUTION_CONSENT_MISSING` with `ops: []` (never reaches the browser). Covered.
- C3: unchanged-path cases keep expectations (`reason: true` presence-only where the base asserted presence); `gtm-pass`/`ga4-pass` gain only `consent.mode` assertions; EmDash wrapper verdicts proven by the two gate tests + live simple-banner run. Covered.
- C4: `consent-lifecycle.md` section 3 declares window `consent_update` + `event.detail` keys and the `[data-consent-accept]` grant path. Covered.

## Findings

### Nits

- N1: `consent-lifecycle.md` new sentence says "a bridge attached to a different target ... fails the gate". `document.addEventListener('consent_update', …)` does receive `window.dispatchEvent` (document is an event-path ancestor of window), so the example overstates the fail condition — only a listener on a non-path target (e.g. a DOM element or `document.body`) misses it. Doc wording nit: the declared contract (window listener) is satisfied, and the only emitted shape that would break is one no produced site uses; evidence to promote would be a real site whose bridge binds `document.body`/an element. Deferred: wording only, no behavior.
- N2: `.claude/skills/dev-build-emdash/verification-gates.json` `script-execution` description still describes the pre-consent contract (no mention of the `privacy.consent` requirement or grant path) while the sibling dev-build-astro description was updated. Doc drift nit: the EmDash description was already looser ("drives it through the browser adapter") and the wrapper surfaces the verifier's named fails verbatim at runtime; promote if a consumer reads the description as a contract and hits `SCRIPT_EXECUTION_CONSENT_MISSING` unexpectedly.
- N3: `consent.coverage: 'bridge'` is recorded on `external_cmp` runs even when no bridge exists (bridge-fail fixture asserts exactly that). Matches plan D5/test expectation as coverage *type*, but a reader could misread it as bridge *presence*. Deferred: label semantics, asserted by the plan's own test.
- N4: `SCRIPT_EXECUTION_STUB_OPS` is a process-wide file; `runFixture` clears it per case so sequential cases are exact, but a future parallel self-test would interleave ops. Deferred: self-test is serial today; promote if cases ever parallelize.

No Fixes. No operator actions. No lessons applied or removed.

## Verdict

`nits`
