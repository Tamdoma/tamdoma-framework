# Plan: forms-declaration-scope

Slot A synthesis, `debate: no`. Synthesizes `brief.md` and `design.md` against the live surfaces:
`subroutines/finalize/forms-declaration.md`, `subroutines/prep/offer-reservation.md`,
`.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`, and the two output sensors
(`deliverable-verification.ts:95-130`, `validate-handoff-schema.ts` route-output parity).

## Decisions

- **D1 forms.yaml is always written; empty means `forms: []`.** `forms-declaration.md` Step 1 loses
  the "absent or empty → write nothing" rule: an explicit empty `form_entries:` block proceeds to
  Step 2, which starts a new `$schema: forms-config-v1` document with `forms: []` and writes it
  once (`generated` updated; merge keyed by (`action`,`source`) is unchanged, so prior entries
  stay). The `outputs_written` forms.yaml entry and the validation checklist line gain the
  `forms: []` and `MISSING_INPUT` literals the new test suite pins.
- **D2 An absent `form_entries` block fails by name.** The subroutine halts
  `HALT: MISSING_INPUT form_entries` before any write — neither forms.yaml nor offers.yaml is
  touched (criterion 3). `page-assembly-finalize.md` Step 6 already guarantees the block is always
  emitted (explicit `form_entries:` when no batch returned entries), so an absent block is an
  upstream defect the declaration must not absorb.
- **D3 offers.yaml leaves `outputs_written`; its write stays join-mode.** Removing the offers.yaml
  entry is the whole scope fix: the deliverable-verification sensor builds obligations from route
  `outputs_written`, so an unbound run is no longer obligated to write it (criterion 4). No
  conditional-output syntax exists and none is added. The write itself is already gated on
  `offer_slug` inside Step 3, and the `deliverable_dir` window still admits it on offer runs.
  `prep/offer-reservation.md` declares the file (the reservation phase obligation), so the offer
  route's obligation coverage is unchanged.
- **D4 Open-for-plan resolved: one route entry; the offer step splits on `offer_slug`.** The
  `finalize/forms-declaration` route (both blueprints' `development-forms-declaration` phase)
  stays a single subroutine; the `offer_slug` input is the join discriminator. Alternative
  (two route entries) would force one entry to carry an unwritable obligation — rejected, same
  reason the design rejected conditional outputs.
- **D5 Runner changes move the no-form case to the selected behavior.** In
  `run-formspark-build-wiring-proof.ts`: the declare-leg objective line (`:1247`) instructs
  "always write forms.yaml; an explicit empty block writes forms: []; a missing block fails";
  the `real-landing-noform` case drops `no-forms-yaml` for `forms-yaml-empty` (`readConsumerYaml`
  non-null, `forms` array length 0) and gains `declare-output-clean`
  (`declareSensorProblems` empty) + `declare-log-result` (`result: done`) so criterion 1's
  "passes both output sensors" is observed, not implied. `real-site-repeat-empty` gains
  `no-offers-yaml` (`offers.yaml` absent in its workspace) for criterion 4's negative half.
  The case header comment is updated to the new expected shape. No other case changes.
- **D6 New test file removed inside consumers before sessions.** `deleteCaptureTest` removes both
  `CAPTURE_TEST_REL` and the new
  `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` inside each
  case's consumer (lesson 2026-10-08: live capture children read assertion files; the consumer is
  archived from HEAD).
- **D7 Synthetic suite + registration.** Committed tests live in
  `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (bun:test):
  a doc-contract pass pinning `forms: []`, `form_entries`, `MISSING_INPUT`, `offers.yaml`,
  `form_key`, `key_env` literals, a frontmatter parse asserting only forms.yaml is declared and
  `prep/offer-reservation` still declares offers.yaml, and an executable model of Steps 1-3
  proving empty-block write, prior-entry preservation, absent-block halt-by-name with zero
  writes, and bound-offer form_entries replacement. `package.json` gains
  `test:sb-forms-declaration` (`bun test` on the file) added to `framework:verify:cheap`,
  matching the sibling suite pattern.
- **D8 Criterion 5 records at leaf head.** Re-run
  `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env .claude/workflow/scripts/run-formspark-build-wiring-proof.ts --case real-landing-noform`
  and `--case real-site-repeat-empty` on the leaf's final commit; each `report.json` (meta
  `consumer_revision` + `run_at_utc` + `command`) is copied under
  `implementation/evidence/real-<case>/` in the leaf folder.
- **D9 No new credentials.** `akrogon status forms-declaration-scope` shows no `Missing:` lines
  and `env_names` is empty; both cases are read-only at the provider (repeat-empty runs under
  `CALL_LOG_READ_ONLY`, landing-noform asserts zero requests total).
- **D10 Brief/design conflicts: none found.** Design cites stale line numbers (`:1151`, `:1626` —
  actual `:1247`, `:1722`) but names the same seams; the substance is followed, noted for review.

## Read-first paths

- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — `outputs_written`
  `:21-24`, Step 1 empty rule `:55`, Step 3 join write `:60-72`, checklist
- `.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md` `:165-186` —
  collector always emits the `form_entries:` block (empty when no batch returned entries)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` `:28-31` — offers.yaml
  declared output
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` — declare leg `:1233-1250`,
  `deleteCaptureTest`/`CAPTURE_TEST_REL` `:2206-2210`, `real-landing-noform` `:1646-1728`,
  `real-site-repeat-empty` `:2349-2446`, `real-offer-chain` `:1738-1874`
- `.claude/hooks/infrastructure/deliverable-verification.ts` `:95-130` — route obligations from
  `outputs_written`
- `.claude/hooks/validation/validate-handoff-schema.ts` `:286-371` — route output parity vs
  `deliverable_dir`
- `.claude/hooks/pretool/declared-output-window.ts` + `hook-state-tracking.ts:161` — write
  authority is `deliverable_dir`, independent of `outputs_written`
- `.claude/skills/_shared/schemas/forms-config.md` — required fields `$schema`, `generated`,
  `forms` array
- `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` — fixture-model + doc-contract
  precedent this leaf's suite mirrors
- `issues/chart/forms-wiring/forks/empty-declaration.md` `## Taken` — locked behavior

## Interfaces used

- `runBlueprintBuildLeg(bc, { caseName, spec, planted, objective, readOnly })` → `declare` leg
- `realCase(name, handler)`, `check(assertions, name, cond, detail?)`
- `declareSensorProblems(bc, caseName)`, `phaseLogResult(bc, contains)`,
  `readConsumerYaml(root, rel)`, `consumerExists/consumerRead`, `hasBuiltFormDeclaration`
- `FORMS_YAML_REL`, `deleteCaptureTest`, `CAPTURE_TEST_REL`
- bun:test runner; `package.json` `test:sb-*` script slots; `framework:verify:cheap` chain

## Waves

Serial-solo: every wave holds one unit. W2 needs W1's doc and runner edits landed before the live
assertions can pass.

| Wave | Unit | Owned paths | Shared test resource | Depends on |
|------|------|-------------|----------------------|------------|
| W1 | U1: declaration doc, runner edits, suite registration | `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`, `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`, `package.json` | none | — |
| W2 | U2: live recording of both cases | `implementation/evidence/real-*/report.json` (leaf folder only) | trusted consumer pool, real provider reads | U1 |

## Verification — criterion → observation map

| # | Criterion | Proof | Size | Rerun trigger |
|---|-----------|-------|------|---------------|
| 1 | Fresh site, explicit empty block → valid `forms: []`, sensors pass, zero requests | suite test "an explicit empty block on a fresh site…" (`$schema`, `generated`, `forms: []`) + frontmatter-declaration test; live `real-landing-noform`: `forms-yaml-empty` + `declare-output-clean` + `declare-log-result` + `zero-requests` | seconds (suite); hours (live) | forms-declaration.md, collector emit format, runner edits |
| 2 | Existing forms.yaml + empty block keeps every declaration | suite test "…keeps every prior declaration" + live `real-site-repeat-empty`: `prior-forms-yaml-preserved` + `declare-output-clean` | seconds; hours | merge rule or empty-block handling |
| 3 | Missing block fails by name, writes nothing | suite test "a log with no form_entries block fails by name and writes nothing" (`halt` contains `form_entries`, neither file written) + doc literal `MISSING_INPUT` | seconds | subroutine failure contract |
| 4 | No `offer_slug` → no offers.yaml, sensors pass; offer route still updates it | frontmatter test (offers.yaml absent from `outputs_written`, still declared by `prep/offer-reservation`) + suite bound-offer test (bound `form_entries` replaced, other offer untouched); live `repeat-empty`: `no-offers-yaml` + `declare-output-clean`; live `offer-chain` `offer-b-form-entries` stays green on this run's consumer machinery | seconds; hours | outputs_written, Step 3 gating, reservation doc |
| 5 | Real declaration session at leaf head shows 1, 2, 4 with revision, date, command | two `--case` runs at final commit; `report.json` meta (`consumer_revision`, `run_at_utc`, `command`) + the assertion names above, evidence copied into the leaf folder | hours | once per final product state |

Planned-criterion command: `akrogon run-check --name decl-scope-tests -- bun test ./.claude/skills/dev-build-astro/test/forms-declaration/` and, post-implementation, `akrogon run-check --name sb-forms-declaration -- bun run test:sb-forms-declaration`.

Restart boundaries (slow-run leaf): each `--case` invocation is one restartable unit; the runner's
`wipeCaseResidue` resets the consumer root before re-run. Unit tests run before and after W1;
live runs happen only in W2.

## Docs touched

- `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md` — product doc (the change itself)
- `package.json` — `test:sb-forms-declaration` script + `framework:verify:cheap` slot
- No human doc affected: `kit/ownership-record.md` names the phase only, `forms-config.md` already requires `forms` as an array (possibly empty).

## Red-run evidence (plan.synthesis, 2026-10-18)

`akrogon run-check --name decl-scope-tests-red2 -- bun test ./.claude/skills/dev-build-astro/test/forms-declaration/`
→ `check decl-scope-tests-red2: 1`
(`/implementation/check-decl-scope-tests-red2-1792292167246-3855187.log`) — 4 pass, 2 fail,
intended red:

- `the declaration doc pins…` — `subroutines/finalize/forms-declaration.md` missing literal
  `forms: []` (and `MISSING_INPUT`): Step 1 still skips the empty block (D1, D2)
- `only forms.yaml is a declared output…` — `outputs_written` still declares
  `/.spec/workspaces/[workspace]/deliverables/development/offers.yaml` (D3, criterion 4)

The four model tests pass on fixture inputs (they encode the target contract); the two doc
assertions fail on today's product and go green only when the doc changes land.
