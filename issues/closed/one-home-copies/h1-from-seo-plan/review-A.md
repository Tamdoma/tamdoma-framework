# Review A — h1-from-seo-plan (initial check.review)

Base `bc8ea675504d0919e0cdb637e8ec04a5d767a5f3`; reviewed head `c6f4765f6` (leaf branch tip, includes the two trailer-only citation commits).

## Scope reviewed

Whole initial diff `bc8ea67550..HEAD` (38 files, +612/−725): core scripts (build-entry, derive-page-data, extract-template-family, derive.ts, status.ts), meta-slice doc line, all subroutine/blueprint/batch-lane call-site edits, SKILL.md input manifest, fixture conversions, planned H1 test suite, report.

## Verification evidence

- `check final-harness-full: 0` — 22/22 tests green on `e760d7dcb2` including all five leaf criterion proofs; the two commits after that head are the SKILL.md variants fix (covered by the subsequent verify) and two empty trailer-only commits, which change no test input, so the harness proof stands.
- `check-cheap-1795620326161-3278757.log` — `akrogon verify` green on `d54b064327` (the last content commit).
- Criterion 5 verified by reading the diff myself per plan D13: zero reads/writes of `meta-lookup.json` remain in live framework paths; the only surviving `meta-lookup` strings in the repo are inside `.claude/hooks/tests/fixtures/context-delivery/recordings/` (an immutable historical session transcript — recorded output, not live code or docs) and `fixtures/context-acceptance/` (a historical build narrative), both outside the diff and inert; plus inert sample paths in `batch-lane-fixtures.test.ts` (lane-machinery fixture, content-agnostic). Nothing consumes them.
- `test-verify` cross-check: `meta-content-coverage` reads `meta-mapping.md` directly through `parseMetaMapping` and never read `meta-lookup.json`; the deleted prepass sync-note was advisory text only. `META_PLAN_MISMATCH:h1` untouched (exclusion honored).
- Spot-verified fixture conversion: `/bed-bugs/amherst-ny` row H1 `State-Certified Bed Bug Exterminators Serving Amherst` matches the writer `#` line verbatim; status routes carry rows with non-empty H1s; goldens byte-identical.

## Behavior judgment highlights

- D1–D8, D12 implemented as planned. The `H1_MISSING` halt fires before any section work (stronger than the planned ordering, same net effect: no writes on failure). Orphan exemption correctly scoped (`typeof planH1 === 'string'` — verified in the final diff; A's implement-time repair fixed the `!== null` bug before it shipped). The `$`-safe secondary replacement is present.
- D7 halt keys on the manifest's top-level `skill` exactly as designed; criterion 4a/4b pair green.
- `hero` role vocabulary has exactly one heading-spec prop (`heading`); the "every heading-spec prop in a hero section gets the plan h1" implementation cannot duplicate the H1 in any contract-valid composition — no defect.
- Empty-string omission for meta title/description (old lookup would carry `title: ""`; new code omits the key) is a minor semantic tightening consistent with D3's empty-cell reading; no realistic harm today.

## Findings

### Fixes

None.

### Nits

- **N1 — meta empty-string omission undocumented.** The old lookup pipeline carried `title: ""` verbatim into `data.meta` when the cell was empty; the new code omits empty cells (extract-template-family.ts `value !== ''`). Deferred because: no realistic build produces an empty title cell intentionally (the parser treats empty H1 as missing, and empty title/description is degenerate input), and the change is strictly less harmful than shipping `<title></title>`. Promotion evidence: a real client plan with an intentionally empty title or description cell whose consumers depend on the empty-string key being present.
- **N2 — `verify` receipt predates two empty trailer-only commits.** `akrogon verify` ran on `d54b064327`; `c6f4765f6` adds two empty citation commits. Deferred because: empty commits change no file the checks consume; the merge turn's land run re-verifies anyway. Promotion evidence: any check whose inputs include commit-message content.

## Operator actions

None.

## Verdict

`ready` — no Fixes; two deferred Nits; all criteria proven green on the reviewed head; report complete with kept logs; no lesson lines touched; no AREA.md files in the diff; no model-choice proxies introduced (the leaf removes a model-prose step rather than adding checks).
