# Implementation report — action-function-checks

Base: `08a6c3a0de7de59c3dccbacaabbee0e68f7523a0` → head `78c730620` (6 commits).

## Deviation record

Worker delegation was attempted first (three detached worktrees at
`08a6c3a0d`, briefs `implementation/brief-1..6.md`): every spawned worker
returned with zero tool calls claiming no filesystem access; one retry with
explicit tooling failed identically. Per protocol the seat implemented
inline in the leaf worktree in wave order. No other deviations.

## Done criteria → proof

1. **No placeholder/unresolved action target passes.** New rules
   `placeholder-target` (tokens + `example.*` hosts) and fragment-aware
   `unresolved-ref` in `candidate-binding.js`. Proof: action-check fixtures
   `placeholder-token`, `placeholder-bare`, `placeholder-host`,
   `broken-internal-link`, `broken-fragment`, `real-fragment` — all pass.
2. **Call/email action matching the business source passes.** `--phone`/
   `--email` flags drive `contact-mismatch`; absent flags skip silently.
   Proof: `contact-match` (exit 0), `phone-mismatch`, `email-mismatch`.
3. **Fully wired form delivery passes structure + provenance.**
   `checkActionSection` `form-provenance` matches the rendered action
   against `forms.yaml` (exactly one entry, `source_ref` resolvable under
   `--intake-root`). Proof: `provenance-ok`, `provenance-mismatch`.
   Zero provider calls — Gate 13 checks the ledger, not the endpoint.
4. **Unproven delivery is delivery-unverified, not unwired.** Missing
   `--forms-config` prints `UNVERIFIED … delivery-unverified` (record,
   exit 0). Proof: `provenance-unverified`, `form-unwired`. For
   `form-unwired` the seat also fixed an over-check in `checkBinding`: the
   form-pair `blank-shown` loop fired on every action/submit prop in Props;
   it now gates on required/shown/bound so an optional unwired pair is clean.
5. **Conditional actions checked where their condition applies.** Proof:
   `conditional-required` (action-missing, `condition-resolved` suffix on
   the page where sources exist), `conditional-optional` (absent page
   skipped, present page clean).
6. **Terminal rule gone; evidence-based placement passes.**
   `kit/contracts.md` rule 17 deleted (18/19/21 unrenumbered), replaced by
   the action-function rule; validator Gate 10 is geo-only; new Gate 13;
   `cta-terminal-negative`/`conditional-cta-negative` fixtures deleted;
   `early-form-positive` (terminal form, no cta), `hero-action-positive`
   (action in hero, no closing CTA), `policy-positive` (no CTA) pass.
7. **Landing wireframe conversion-path checks untouched.** Zero edits under
   `arch-design-landing-wireframe/` (`git diff 08a6c3a0d..HEAD -- that dir`
   empty).
8. **No HALT regression.** `bun run test:composition-rules` all PASS;
   `test:canonical-section-coherence` PASS; `test:hero-check` PASS;
   deliberate breaks verified (mutated ctaHref→TODO exits 1; aggregation
   break test covers verifier sensitivity).

## Changed files (reason)

- `scripts/lib/candidate-binding.js` — placeholder tokens/hosts, fragment
  resolution (`#frag`, `/route/#frag`, `#top`, absent map lenient),
  `contact-mismatch` rule, `resolvePropValues` export, form-pair
  required/shown/bound gate.
- `scripts/lib/action-check.js` (new) — `checkActionSection`:
  `action-missing` (cta-role, `condition-resolved` target suffix),
  `form-provenance` (0 or 2+ entries, unresolvable `source_ref`),
  `unverified` for wired forms without forms.yaml.
- `scripts/check-candidate-bindings.js` — `--phone --email --forms-config
  --intake-root` flags, fragments map from writer heading slugs,
  `UNVERIFIED` lines, exit 1 only on findings.
- `kit/contracts.md`, `kit/quickref.md`, `subroutines/build/page-composition.md`,
  `subroutines/build/template-composition.md` — CTA-terminal guidance
  replaced by the action-function rule; checklists updated.
- `subroutines/finalize/composition-validator.md` — Gate 10 geo-only;
  Gate 13 (Action Function) added; report and checklist updated.
- `scripts/verify-composition-rules-fixtures.js`,
  `scripts/verify-canonical-section-coherence-fixtures.js` —
  `validateCtaTerminal` and `CTA_TERMINAL_MISSING` removed.
- `test/aggregation.test.ts` — break target swapped to
  `geo-surface-multiple-negative`.
- `kit/fixtures/composition-rules/` — 2 false fixtures deleted, 3 positives
  added.
- `test/verify-action-check-fixtures.js` + `test/action-check-fixtures/` —
  new 16-case CLI-boundary suite (4 shared component stubs).
- `package.json` — `test:action-check`, `test:e2e:action-activation`, both
  wired into `framework:verify`.
- `.claude/hooks/tests/composition-spine.test.ts` — stage-9 describe
  (checkActionSection + flagged CLI + placeholder/fragment negatives);
  incidental `example.com` destinations swapped for `.test` hosts (the new
  rule defines them placeholders); consumer-cwd regex generalized.
- `fixtures/composition-spine/stages.json` — stage 9 → `real`.
- `fixtures/composition-spine/scripts/capture.ts` — `CONSUMER` →
  `consumer-action`; stage-2 objective replaces the terminal requirement
  with approved-evidence ordering.
- `fixtures/composition-spine/recordings/stage-2/` — re-captured via
  `capture.ts --stage 2` under the new contracts (the recorded composer
  emitted the new Gate-13 "Action Function" report section itself).
- `.claude/skills/dev-build-astro/test/action-activation/` — new browser
  e2e (Astro fixture + serve + Playwright): link activation, fragment
  scroll, native form validation + focus order, provider interception
  (zero external requests), tel/mailto values.

## Commands run

| Command | Result | Wall time |
|---|---|---|
| `bun run test:composition-rules` | all fixtures PASS | ~1s |
| `bun run test:canonical-section-coherence` | PASS | ~1s |
| `bun run test:hero-check` | PASS | ~2s |
| `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` | 16 cases PASS | ~3s |
| `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` | 71 pass / 0 fail | ~1s |
| `bun run test:e2e:action-activation` | 5 Playwright tests pass, traces produced | ~1 min incl. build |
| `bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2` | stage-2 re-captured | ~2.5 min (live claude run) |
| `AKROGON_BASE=08a6c3a0d bun run hooks:parity` | 0 fail | ~2s |
| `bun run contracts:verify` | ok (2 pre-existing warnings on anti-ai-smell.md) | ~1s |
| `bun run hooks:typecheck` | clean | ~4s |
| `bun run hooks:selftest` | 2984 pass / 0 fail / 6 todo (pre-existing blocked lanes) | 125s |
| `bun install --frozen-lockfile` (flocked) | no changes | <1s |

Deliberate-break evidence: mutated `ctaHref` literal `TODO` on the recorded
composition → CLI prints `plumbing cta placeholder-target …` and
`drain-cleaning cta placeholder-target …`, exit 1 (shown in U1 session
output). Aggregation test proves verifier sensitivity to corrupted
`expectedHalt`.

## Known limitations

- A literal action dropped in a non-`cta`-role section stays invisible to
  the script layer by design — `finished-site-review` (merged) owns agent
  review of rendered actions. Documented in plan.md.
- `contact-mismatch` needs `--phone`/`--email`; absent business data skips
  the rule (per plan D6).
- Unknown-route fragments pass unproven (no route to assert anchors
  against); same-page and known-route fragments are asserted.

## Next

`akrogon phase action-function-checks check.review --slot A` →
`check-issue` review in slots A and B.

## check.fix repairs (A, 2026-10-09)

Handed-to-A items from `review-B.md` `check.repair` entry:

- **A-F1 (phone formatting, plan decision):** repaired in commits
  `5d915cb`-range `test(actions): NANP phone formatting must not mismatch`
  (failing test first: `phone-format-match` case exited 1 with
  `contact-mismatch` on `(555) 010-0100` vs `+1 (555) 010-0100`) then
  `fix(actions): normalize NANP country code in contact comparison`
  (`1ca5f2c0f`): `normPhone` is digits-only; an 11-digit value starting
  `1` drops it. `+44`-style prefixes stay strict per B's conflation
  constraint. Plan.md implementation note records the D6 refinement.
  After: all 17 action-check cases pass.
- **B-F5 (browser proof gaps):** repaired in
  `test(actions): complete browser proof per D13` — fragment test now
  scrolls past a 3000px spacer and asserts `scrollY` change +
  `toBeInViewport`; new structure/focus-order test (required attrs,
  invalid-then-valid focus chain); forms.yaml provenance test reads the
  fixture ledger; `run.js` writes
  `test-results/action-activation-report.json` with
  `delivery: "delivery-unverified"` + artifact paths. 6/6 Playwright
  tests pass.

Proof after repairs: action-check suite 17/17, composition-rules PASS,
canonical-section-coherence PASS, hero-check PASS, spine 71/71, e2e 6/6,
hooks:parity 0 fail, contracts:verify ok, hooks:selftest 2984 pass / 0
fail / 6 pre-existing todo (126s).
