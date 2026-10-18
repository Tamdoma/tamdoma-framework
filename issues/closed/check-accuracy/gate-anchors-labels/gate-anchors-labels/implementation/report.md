# Implementation report: gate-anchors-labels

Serial-solo run (one wave, one unit). A implemented `plan.md` Wave 1 directly.

## Base and head

- Opening base: `916a0e59b` (refreshed during this pass)
- Refreshed base: `bfa6c4fbb` (`origin/main`); rebased 1 leaf commit, no conflicts
- Committed head: `08cabd87a` (implementation commit), on top of test commit `ca2dd8925` (carried from plan.synthesis)

## Changed files

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` —
  `isLandingCopyMarkdown` export + contract-driven label levels
  (`landing-page-copy.template.md` `^#{1,6}` → `{1,2,3}`); `buildInventory`
  accepts `landingCopy` and stamps `role: 'label'` on contract-level headings;
  `unbound-unit` skips `role: 'label'` units.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` —
  `--mockup <html>` flag (INVALID_INPUT on template compositions and missing
  files); quoted `id="…"` values join `fragments` for the composition's route
  and the resolved writer route; writer files carry `landingCopy` into
  `buildInventory`; header comment updated.
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` —
  writer file detection via `isLandingCopyMarkdown`, `landingCopy` into
  `buildInventory`, `auditCoverage` skips `role: 'label'` units.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` —
  Gates 12/13 invocations gain `[--mockup]`; binding line names
  `manifest.yaml` `units[].mockup_path` (custom only; null → omit); Gate 12
  rule 3 states the landing-copy label rule; Gate 13 flag list gains
  `--mockup`.
- `.claude/skills/design-create-compositions/kit/contracts.md` — fragment rule:
  `#frag` targets resolve on writer heading slugs plus bound-mockup `id`s.
- Four `landing-*/case.json` files — A's expectation correction: the CLI
  derives the page token `home` from `page: "/"`, not the writer slug;
  observed output `"home hero unresolved-ref hero#paragraph-4 ..."` on the
  committed head. Cited in the commit's `Test-Change:` trailers.

## Proof results

| Criterion | Command | Commit | Result |
|---|---|---|---|
| 1–4 (action-check fixtures, incl. 21 pre-existing) | `akrogon run-check --name criterion-1 -- node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` | `08cabd87a` | green — `check criterion-1: 0 implementation/check-criterion-1-1792270961461-825130.log`; all 26 cases PASS |
| 5 (recorded composition spine) | `akrogon run-check --name criterion-5 -- bun test ./.claude/hooks/tests/composition-spine.test.ts` | `08cabd87a` | green — `check criterion-5: 0 ...`; 71 pass, 0 fail |
| 6 (extracted-entries inventory) | `akrogon run-check --name criterion-6 -- bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` | `08cabd87a` | green — `check criterion-6: 0 ...`; `landing-labels` PASS |
| cheap (checks) | printed `checks.cheap` command verbatim | `08cabd87a` | green — `check cheap: 0 implementation/check-cheap-1792271041906-869667.log` |
| verify receipt | `akrogon verify` | `08cabd87a` | `verify leaf 08cabd87af33…: green`; `check-cheap-1792271082030-946070.log` |

Wall times: all runs under ~10 s (spine file 995 ms; the 1215 s estimate was
the whole `bun test ./.claude/hooks/tests` suite, not this file).

## Correctness note

`landingLabelLevels` reads every contract heading level (`{1,2,3}`), not only
`{2,3}` as the plan prose guessed; the H1 title is included harmlessly —
level-1 headings never appear inside section markers. `fragments` keeps
label slugs in the anchor map (unchanged, per locked merge design).

## check.fix repair pass (2026-10-17)

B's check.repair landed two commits: reproduction test
`e9584a557`/rebased `8a4bc1eec` (`.claude/hooks/tests/landing-label-coverage.test.ts`)
and fix `2622f0250`/rebased `b4dd17153` — uncovered label containers no
longer suppress their children's `unbound-unit`/`auditCoverage` findings.
Handed to A: H1 — the `landing-labels` extracted-entries fixture's
`hero.body` dropped the `Button:`/`Click Trigger:` labels the writer
paragraph carries, so the repaired coverage loop reported
`unbound-unit hero#paragraph-3`.

A's repair commit `5935087d8`: the fixture entry body now carries the
paragraph's full normalized text including the field labels; the positive
case stands without weakening body coverage (`Test-Change:` trailer cites
check.fix H1 / review-B F1).

### Refresh

- Rebased onto `origin/main` `fabb2d1be` at pass start; 4 commits, no
  conflicts. Prior reviewed base `bfa6c4fbb`, prior reviewed head
  `08cabd87a`; handed-off base `fabb2d1be`, handed-off head `5935087d8`.

### Proofs on the repaired head

| Criterion | Command | Result |
|---|---|---|
| 1–4 | action-check fixtures | `check criterion-1: 0 check-criterion-1-1792271564284-1237142.log` |
| repair F1 | `bun test .claude/hooks/tests/landing-label-coverage.test.ts` | `check repair-proof: 0 check-repair-proof-1792271564570-1237702.log` |
| 5 | composition-spine | `check criterion-5: 0 check-criterion-5-1792271567961-1239030.log` |
| 6 | extracted-entries fixtures | `check criterion-6: 0 check-criterion-6-1792271561596-1235556.log` — `landing-labels` PASS after the correction |
| cheap | printed checks command | `check cheap: 0 check-cheap-1792271595685-1239549.log` |
| verify | `akrogon verify` | `verify leaf 5935087d8dcc9c…: green`; `check-cheap-1792271628794-1259134.log` |

All six criteria green on head `5935087d8`.

## Known limitations

- Landing detection binds the contract's `Landing Page Copy:` H1; files
  rewriting the title get no label roles (labels keep demanding binding).
- `--mockup` binds one file per custom composition; multi-mockup mapping is
  out of scope (matches `page-planner`'s single-mockup contract).
- `check-extracted-entries`'s `auditCoverage` needs no H3 exemption to pass
  (children collapse under the parent), but the role marks every contract
  label level for consistency.
- Unverified criteria: none. All six have green proof on head.
