# Implementation report: extraction-coverage-evidence

Base: `e93f59dded1a2524ff48eeaf6857165e8da64ad7` (origin/main at implement end; refreshed twice — `bd7136c9` → `7aa04d70` → `e93f59dd`, no conflicts).
Head: `4525e845778b82568d02cea165d7e64c60399568`.
Mode: serial-solo (one wave, one unit; no workers, no paid calls).

## Changed files

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — D1: `ACTION_PROP` out of the literal loop's `always`; placeholder verdict fires on any literal; `submitBound`+`PROVIDER_MARKERS` exemption deleted (unreachable — markers never match `looksLikeRef`). D3: `suffixOf`, `propsClaiming`, the `price-of` suffix arm, the unnumbered-step-props ban, the `suffixedSteps` walk and multi-image-prop caption pairing removed; unclaimed-end + in-prop `docIndex` + single-image-prop caption-of kept. D4: `binding.outside` validated (`binding-invalid` on non-map or blank producer) and honored by `blank-shown` in the shown loop and the isForm block. Header doc updated.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — D2: `unbound-unit` findings print as `EVIDENCE <line>`; exit 1 only on a non-evidence finding.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — D1: `ACTION_LEAF` removed from `leafRoleOf` and `checkLeafTargets`; leaf values judge by shape. D2: same EVIDENCE partition at print/exit. D4: `synthesize` copies `section.binding.outside` onto synthesized bindings (flows into `valueBinding` via `...binding`). Header doc updated.
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` — inspected; no edit needed (X3: it never literal-checks action values; provenance/UNVERIFIED on `(route, action)` is the kept behavior).
- `dev-build-astro/subroutines/finalize/coverage.md` — Step 4 gains the EVIDENCE contract and the per-page `EVIDENCE-CHOICE <page> choice=<kept|missing> reason=<why> evidence=<targets>` record in `log_path`.
- `design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 12 rule list drops `unbound-unit`, adds the `binding.outside` `binding-invalid` arm and the EVIDENCE-never-HALTs line.
- `design-create-compositions/kit/contracts.md` — `binding.outside` key + value-shape literal rule documented.
- `design-create-compositions/subroutines/build/page-composition.md` — composer instruction for `binding.outside` (B F1), value-shape literal note, stale "multiple props can't establish step order" claim corrected to the kept in-prop rule.
- Test/fixture edits listed under Proofs below.

## Removed or demoted checks (W2 ledger)

| Check | Disposition | Source |
|---|---|---|
| `unbound-unit` blocking | demoted to `EVIDENCE` lines in both CLIs; still emitted by `checkBinding` for library consumers | #644, operator removal approval |
| `price-of` numeric-suffix pairing | removed | V11 P18, no source |
| unnumbered-step-props ban | removed | V11 P18 |
| `suffixedSteps` cross-prop order walk | removed | V11 P18 |
| `pairedImageUnits` caption suffix pairing (multi-image-prop) | removed | V11 P18 |
| `action` prop → link inference (`ACTION_PROP` in `always`, `ACTION_LEAF`) | removed | #643, no source |
| `submitBound`+`PROVIDER_MARKERS` literal exemption | removed (unreachable after D1) | dead code |

Kept: `blank-shown`, `missing-unit`, `unresolved-ref` (declared targets only), `placeholder-target` (widened to any literal), `binding-missing`, `props-misfit`, `n1-unresolved`, `props-unavailable`, `binding-invalid` (+ `outside` arm), unclaimed-end `broken-relation`, in-prop step order, single-image-prop caption-of.

## Proofs (each criterion's command on head `4525e845`)

Planned commands, all through `akrogon run-check` (logs under `implementation/check-*.log`):

1. `bun test ./.claude/hooks/tests/composition-spine.test.ts` → `check spine-impl3: 0`, 110 pass / 0 fail — C1 (action-literal cases), C2 (CLI EVIDENCE case), C3 (suffix flips + kept unclaimed-end/order), C4 (outside-declared/undeclared/malformed).
2. `bun test ./.claude/hooks/tests/extracted-entries-regressions.test.ts ./.claude/hooks/tests/joint-step-order.test.ts ./.claude/hooks/tests/landing-label-coverage.test.ts` → `check regressions-impl2: 0`, 9 pass / 0 fail — C2/C3.
3. `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` → `check extracted-fixtures-impl2: 0`, all cases — C1 (`pass-action-literal`, `fail-action-link`), C2 (demoted runs pass with `expectEvidence`), C5 (kept-rule fixtures still fail).
4. `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` → `check action-fixtures-impl2: 0` — C1 both directions, `marker-unknown-provider` UNVERIFIED-only, `marker-missing-submit` blank-shown kept.
5. `bun test --isolate ./.claude/skills/design-create-compositions/test/action-function-regressions.test.ts` → `check action-regressions-impl: 0`, 16 pass — placeholder literals on `action` still fire via the widened placeholder verdict.
6. `akrogon guard own-modules` → exit 0.
7. `akrogon verify` → `verify leaf 4525e845…: green` (includes `bun run framework:verify:cheap`; `test:satellite-fixture-network`, red at base in planning, passed on this head — flake, no leaf file touched by that test's path).

## Plan corrections applied (proof-command / expectation rule)

- `composition-spine.test.ts`: the two crossed-prop cases assert `no broken-relation` instead of `toEqual([])` — unclaimed parent rows legitimately emit `unbound-unit` findings; CLI EVIDENCE slug is `services/plumbing`; heading ref needs `@heading` to leave a unit unbound. Committed with `Test-Change:` trailers.
- `joint-step-order.test.ts`: dropped the `broken-relation` needle — synthesized literals leave unbound units (EVIDENCE); `props-unavailable` carries the exit. Trailer committed.
- `marker-missing-submit/case.json`: `unresolved-ref action=formspark` removed — a provider-marker literal is not a declared link under D1. Trailer committed.
- `fail-crossed-caption/fixture.json`: restored to `fail` — the kept single-image-prop caption-of arm catches the cross, not suffix pairing. Trailer committed.
- `landing-full` `data-broken-route`: split into 1 blocking `unresolved-ref` + `expectEvidence` for the unbound link. Trailer committed.

## Model-facing inputs changed (recorded-output rule)

`coverage.md` Step 4 (EVIDENCE read + `EVIDENCE-CHOICE` record), `composition-validator.md` Gate 12 rule list, `kit/contracts.md`/`page-composition.md` binding contract lines. Consumers replaying these are the finalize recordings in `composition-spine` (all green on this head); no recording was re-recorded.

## Limitations / unverified

- Criterion 2's recorded choice: no dev-extract finalize run exists in-repo to exercise `EVIDENCE-CHOICE` on a real run; per the criterion's own clause the choice record is **unproven on a real run** — the grammar is pinned in `coverage.md` and the reviewer reads it there. Function checks of the record (present, keys valid, reason non-blank) have no producing run in this leaf.
- `fail-crossed-caption` semantics: the single-image-prop caption-of arm was kept (V11 P18 removed numeric-suffix pairing only); the fixture documents this.
- `whole-skill-default.md` untouched per design exclusion (architecture-source-checks owns its census halt).

## check.fix (A), 2026-11-17 — F3 handoff

Prior reviewed base `e93f59dded1a2524ff48eeaf6857165e8da64ad7`, prior reviewed head `4525e845778b82568d02cea165d7e64c60399568`. B's check.repair added `346c441f20`/`95373d3744`/`033192c793` (F1+F2). Handed to A: F3 only — #645 seed shapes and a binding-missing CLI case missing from criterion 5. Handoff base `93c15086d7d79605590b456ca42343bf0a435dee` (refresh, no conflicts), handoff head `3e7ecab64c4537a40e260ca60a3166a520087d13`.

### Repair

One commit `3e7ecab6` adds four fixture dirs on the existing extraction runner (`verify-check-extracted-entries-fixtures.ts`, the runner B named):

- `pass-bracketed-cta` — #645 N1: writer `[Dodaj u košaricu]` note, data stores `submitLabel` without brackets → `EVIDENCE form#paragraph-2`, exit 0.
- `pass-literal-heading` — #645 N2: composition binds `heading` literal `Kupnja kod nas`; writer H2 `Kupnja i dostava` unstored → `EVIDENCE trust#kupnja-i-dostava`, exit 0.
- `pass-split-link-desc` — #645 N3: `[label](href): description` lines stored as `{label, href, description}` → `EVIDENCE nav#list-1`, `nav#list-2`, exit 0.
- `fail-binding-missing` — composition section without a `binding` → `binding-missing` exit 1 through `check-extracted-entries.js`.

Deliberate breaks shown red before the commit (uncommitted patches, reverted): `check f3-break-unbound` — restored `unbound-unit` to blocking, the three pass cases red on missing EVIDENCE; `check f3-break-binding` — removed the `binding-missing` emit, the fail case exits 0. (Run logs show the `[FAIL]` lines; the run-check exit code reflects the display `grep`, not the suite.)

### Proofs on handoff head

- `check fix-spine: 0` — 110/0 on `bun test composition-spine.test.ts`.
- `check fix-regressions: 0` — 10/0 (incl. B's F2 reproduction).
- `check fix-fixtures: 0` — full extraction suite incl. the four new cases + action fixtures + 16 action regressions.
- `akrogon guard own-modules` exit 0.
- `akrogon verify` → `verify leaf 3e7ecab6…: green`.

### Still unverified

Criterion 2's `EVIDENCE-CHOICE` model choice on a real finalize run — unchanged, the criterion's own escape.
