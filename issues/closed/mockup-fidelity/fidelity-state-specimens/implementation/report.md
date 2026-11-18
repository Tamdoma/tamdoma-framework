# Report: fidelity-state-specimens

## V18-corr verdict (S4)

**P6 check "one data-section per file": removed — no source.**

The check was `verify-mockup-fidelity.js`'s per-file hard exit `ERROR: multiple
data-section markers found in component` (the "framework contract" comment cited
no contract). Under signposts W1/W2 the check is classed unnecessary:

- `design-create-components/kit/contracts.md` (Component Spec Format, lines
  ~140-158) and `libraries/naming-convention.md` bind only the
  `comp-section-`/`comp-block-`/`comp-` → `data-section` name mapping and the
  wrapper's inner-root rule. Neither says a component file holds one marker.
- `component-build.md` says `data-section` attributes must match component IDs —
  a mapping rule, not a count rule. The same mapping enforces multi-marker
  files correctly per key.
- No operator words, outside standard, provider limit, schema or literal
  contract names the rule. The real defects it once guarded are still caught:
  duplicate `data-section` keys across markers error ("duplicate data-section
  keys across components"), dynamic `data-section={...}` errors, a file with no
  marker is skipped, and a key absent from the mockup surfaces as a finding.

Formerly failing case now passing: `fidelity-pass-multi-section-file` fixture —
one Astro file with `data-section="hero"` and `data-section="extra"`, both
mockup-declared and matching, passes strict mode (green run `check c1-green2`).

## Criterion 1 — multi-specimen wrappers (K5)

`verify-mockup-fidelity.js` keeps the root tag match and the `missing root`
error for zero descendants. Multiple descendants sharing `data-section="<root>"`
inside one `comp-wrapper` are state specimens: the built component passes when
it fully matches any specimen (same tag; padding-stripped class comparison
producing no error — strict-equal or multiset-equal). A no-match compares
against the first tag-matching specimen, or the first specimen when no tag
matches, and the tag-mismatch line names the specimen count. The `ambiguous
root` error text is deleted.

Fail-first case from #641: `fidelity-library-wrap-synth` `comp-block-duo` (two
tag-divergent specimens, build matches specimen two) went from
`ambiguous root "duo" (2 matches)` to silent; `fidelity-library-multi-specimen`
adds the same pass shape plus `comp-block-absent` (two specimens, no built
component) failing through `Missing component`; the `Duo.astro`
materialize-and-break test proves a no-match still errors
`Library authority: tag mismatch` with no `ambiguous` text.

## Open for the plan: report readers of the ambiguous-root code

Only `internal-gate-function.test.ts` `expectIncludes`/`expectExcludes` reads
the verifier output in-repo, updated through the fixture descriptors.
`issues/seeds/641-…` names no consumer parsing the message; the
`Library authority:` prefix and `missing root` text are unchanged. No
`fidelity-gate.md` or `SKILL.md` prose pins the deleted string.

## Review note (brief/design)

`design-create-components/kit/contracts.md` shows a single inner root per
`comp-wrapper` in its format example. Issue #641's own read holds it is a
format example, not a binding count rule; the leaf does not own that file, so
the example is left unchanged. If the producer wants to document state
specimens, that contract file is the place.

## Checks

- Test commit: `d80c876f86` (fixtures + mutation test, Test-Change trailers;
  rebased from `45de2b04d8`, same tree).
- Product commit: `8b0cad0c8c` (rebased from `c73fd9bae3`, same tree).
- Red proof at planning: `check c1c2-red-fail-first` (exit 1) — four new/updated
  tests fail on base via `ambiguous root` and `multiple data-section markers`;
  all 9 untouched fidelity tests pass on base.
- Green proof: `check c1-green2` (exit 0) — 13/13 fidelity tests pass,
  including both wrap fixtures, both new fixtures, both mutation tests and the
  recorded fidelity replay.
- Refresh: base `bd7136c98c` → `7aa04d702b` (origin/main), head `c73fd9bae3` →
  `8b0cad0c8c`; clean rebase, no conflicts.
- Post-refresh criterion proof: `check post-rebase-fidelity` (exit 0, all 20
  tests in `internal-gate-function.test.ts`) on head `8b0cad0c8c` — covers
  criteria 1 and 2 proofs under the changed-inputs rerun rule.
- `akrogon verify` on committed head `8b0cad0c8c`: `verify leaf
  8b0cad0c8c4da4faa893caeaee0deaa3d3f599c8: green` (`checks.cheap`:
  `bun run framework:verify:cheap`).
- Report-verdict grep: `grep -n 'data-section per file' implementation/report.md`
  → this file's verdict line (criterion 2's human-read artifact exists).

## check.fix repair (2026-11-17): B F1

B's finding: every multi-specimen fixture expected `fail` for its other cases
(`absent`, `mini`, mockup-lane mismatches), so a first-specimen-only selection
(`const authority = roots[0]`) passed the entire fidelity suite — the positive
"matches specimen two → exit 0" outcome had no proof. B reproduced it live:
pick-first diagnostic left 13 fidelity tests green
(`check b-review-pick-first-proof`, exit 0 run of the diagnosis).

Repair: new fixture
`fidelity-library-multi-specimen-pass/fixture.json` — `expectStatus: "pass"`,
only the `duo` wrapper (specimens `<div class=a>`, `<section class=b>`; build
matches specimen two), `expectExcludes` `duo`/`ambiguous`/`multiple
data-section`. Added under the check.fix missing-case exception on the runner
B named (`materializeFixture` + the auto-generated fixture test).

Evidence:
- Deliberate break red: `check fix-f1-red-pick-first` (exit 1) — with
  `const authority = roots[0]` the new fixture fails via
  `Library authority: class mismatch for "comp-block-duo": library class="a"`
  (the tag-mismatch line against `<div>` also emitted). Reverted immediately;
  no product commit for the break.
- Green: `check fix-f1-green` (exit 0, 14/14 `-t fidelity` tests) on repaired
  head `d6f9c285a`.
- Repair commit: `d6f9c285a` with the `Test-Change` trailer for the new
  fixture path. plan.md's specimen-discrimination claim corrected in place;
  this section corrects the report's earlier claim that the duo excludes
  caught pick-first.
- `akrogon verify` on committed head `d6f9c285a`: `verify leaf
  d6f9c285a605b514384ada1b8d288d3b7a81cdd2: green`.
- Refresh check at repair start: `git fetch origin` showed no new upstream
  commits; branch stayed ahead of `7aa04d702b`, head unchanged until the
  repair commit.

## Known limitations

None unverified. Both done-criteria proven on the committed head; the recorded
fidelity replay still passes under the new specimen rule (wrap-synth and the
recorded project's single-specimen wrappers behave identically).

## Count lines

No grants: `readiness.yaml` grants `[]`, `akrogon status` `env_names: []` with
no `Missing:` lines. No paid or live operation launched; `akrogon run-check`
wrapped only local `bun test`/`grep` (baseline-fixture-run,
c1c2-red-fail-first, c1-green, c1-green2).
