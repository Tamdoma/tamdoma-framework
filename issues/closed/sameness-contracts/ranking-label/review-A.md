# Review A: ranking-label

Base: 09e80803763418b4852c06ad7fbd353df3fb4a66 (origin/main)
Head: f3ad7b6d3dcdba8684da10abab65c50688094f62

## Diff judged

`content-weaver-contract.ts` (f3ad7b6d3) implements D1–D3 exactly:
- `parseRanking` loses the `ranking.criterion` arm; stored label trims; the two
  Google derivations remain verbatim; anything else throws via `providersInvalid`.
- `validateDossierRanking` halts on `label === undefined` + non-Google criterion
  after the blank-label check, message carries `providersPath`, `geography <city>`
  via `cause`, criterion and "requires a label" — all three brief-required names.
- `providersPath` threaded `loadProvidersDossier` → `validateDossierGeography` →
  `validateDossierRanking`; only the new message changes shape, other
  `providersInvalid` causes unchanged.
- `raw.criterion` is a narrow `string` at the new check (earlier shape check
  narrows `raw`); `undefined` label branch ordering correct: non-string/null
  labels still die at the existing type check first.

Test diff (d0334387b) matches plan T1–T5: new load-halt cases assert path, city,
criterion and `label` in the message; prep halt case asserts exit 1 plus absence
of every artifact prep writes (briefs, manifest, assignments, handoffs) and a
byte-stable ledger; stored-label cases prove C2 at load and brief boundaries.
Collateral edits (author-allowlist `google_rating`, pre-fix brief stored label)
preserve each test's own subject; both cite the new legality rule in the
Test-Change trailers, which are present for all four touched test files.

## Criterion coverage

- C1: red on main before the fix (check-crit-tests-red2 log), green on head —
  halt fires inside `loadProvidersDossier` before prep's write loop; prep test
  asserts no artifacts written.
- C2: load-verbatim case + brief `provider_context.ranking.label` assertion +
  existing methodology-note stored-label pass / raw-key fail cases — green.
- C3: `parseRanking` test.each, pre-fix dossier load test, AC3.3,
  verify-network criterion-label 4/5 — green; deliberate-break evidence
  recorded in plan.md (probe `-57306` log turned the derivation red).
- Backstop: `parseRanking` throw covers loader-bypassing readers
  (`sourcedProperNouns`, `runReviewPageChecks`) so a stale baked brief's key
  becomes a halt, not a printed label — matches plan D3.

## Evidence

- `check crit-proofs: 0` — 207/207 pass on the four touched test files.
- `check satellite-content-regression: 0` — 569/569 pass on the whole skill
  suite (~15s).
- `akrogon verify` receipt on head f3ad7b6d3: green.
- Prior red run on main recorded in plan.md and report.md.

## Docs

No `AREA.md` in the diff. No doc claims changed: SKILL.md and subroutine text
describe `label` as the writer-facing name and required for operator rankings;
the raw-key fallthrough was undocumented code behavior. One line: no documented
behavior changed.

## Findings

None.

## Verdict

ready
