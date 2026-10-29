# Implementation report: forms-empty-map

Base: `a61f027e0` (origin/main at refresh). Committed head: `32a1b7cff`.
Refresh: fetch + rebase onto `origin/main` at pass start; branch `4ebf0a257`
→ `a61f027e0`, test commit replayed as `6c515d1ba`. No conflicts.

## Changed files and reasons

Product edits (worker commits, cherry-picked onto the lane):

- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`
  (U1, `77298aa0e`) — every no-forms surface now states the empty
  `form-keys-v1` map (`$schema: form-keys-v1`, `forms: []`), zero network,
  rerun replaces any earlier map: frontmatter description, `provision_result`
  description (`null` on the no-forms branch), Step 3 bullet, `## Output`,
  checklist line, DONE row. D1, D2.
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`
  (U1, `77298aa0e`) — Step 4.4: a present map with `forms: []` means zero
  forms, no unit stamped, absent stays the skip. D3.
- `.claude/skills/dev-build-astro/SKILL.md` (U1, `77298aa0e`) — subroutine
  table row gains the empty `forms: []` clause. D2.
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (U3,
  `df471fe25`) — `no-form-control` `expect_forms: []`; `verdictCase` pushes
  `form-keys-not-empty: <n>` on stray rows under an empty expectation;
  `real-landing-noform` `no-form-keys` → `form-keys-empty` (non-null,
  zero rows) plus a `batch-assignments` check. `problems-before-api` and
  `upload-unclear` keep `'absent'` (pre-publish halts), `pending-path`
  keeps `null`. D5.
- `.claude/hooks/infrastructure/deliverable-verification.ts` — unchanged on
  purpose (D4): the declared path is already a required obligation.

Test commits (plan.synthesis, before product code):

- `6c515d1ba` — `.claude/hooks/tests/forms-empty-map.test.ts` (new),
  `.claude/hooks/tests/deliverable-verification.test.ts` (appended case),
  `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`
  (appended + narrowed case). `Test-Change:` trailers on both modified files.
- `32a1b7cff` — one expectation mechanism inside the new test file
  (`[^]` regex → indexOf window) because biome flags
  `noEmptyCharacterClassInRegex`; same pin. `Test-Change:` trailer.

## Commands run

- `check u1-doc-pins: 0` (worker, leaf log `check-u1-doc-pins-…-1669388.log`)
- `check u3-verdict: 0` (worker, `check-u3-verdict-…-1682744.log`)
- `check forms-empty-doc-pins: 0` after U1 pick (`…-1686613.log`)
- `check forms-empty-proof-verdict: 0` after U3 pick (`…-1686999.log`)
- Final proof on landed head `df471fe25`:
  `check forms-empty-doc-pins-final: 0` (5/5),
  `check forms-empty-deliv-final: 0` (24/24),
  `check forms-empty-proof-verdict-final: 0` (26/26).
- `check forms-empty-doc-pins-fix: 0` on `32a1b7cff`; `check lint: 0`.
- `akrogon verify` on `32a1b7cff`: green (`framework:verify:cheap`).

## Criterion → evidence

1. Empty map passes check 4, missing file fails it →
   `deliverable-verification.test.ts` case; green on `32a1b7cff`
   (`check forms-empty-deliv-final`). Planning-era red under a temporary
   `obligationSatisfied` rejection recorded in `check-forms-empty-deliv-red2`;
   probe reverted before commit.
2. All no-forms surfaces state the empty map, none says skipped →
   `forms-empty-map.test.ts` pins; green on `32a1b7cff`
   (`check forms-empty-doc-pins-fix`). Planning-era red 5/5 on unedited docs
   (`check-forms-empty-doc-pins-red2`).
3. Batch-assignment step treats the empty map as zero forms → Step 4.4 pin in
   the same test file plus the `batch-assignments` assertion inside
   `real-landing-noform`; offline half green.
4. Proof no-form cases expect the empty map → `verdictCase` trio +
   `verifyFormKeys` empty-map case; green on `32a1b7cff`
   (`check forms-empty-proof-verdict-final`). Planning-era red on the
   stray-rows arm (`check-forms-empty-proof-verdict-red`).

## Known-red handling

`akrogon verify` on `df471fe25` ran red once: `lint` failed on
`noEmptyCharacterClassInRegex` in the leaf's own new test file
(`check lint-retry: 1`, base `verify a61f027e0: green` under known-red —
correct, the file is leaf-new). Fixed by `32a1b7cff`; `check lint: 0` and a
green `akrogon verify` on the new head. Not a base red; nothing filed.

## Refresh record

- Pass-start refresh: prior base `4ebf0a257`, new base `a61f027e0`;
  prior head `281aafc40`, new head `6c515d1ba` (replay).

## Repair round 1 (check.fix, 2026-10-29)

Finding: review B F1 — `.claude/hooks/tests/forms-empty-map.test.ts` was a
prose-wording gate: it required exact English fragments of agent
instructions (failing the equivalent `overwrites any previous map`) and
stayed green on a violating DONE row (`skip form-keys.yaml`), per
`check review-B-doc-gate-proof: 0`.

Repair (A, per the `Handed to A` exceptions — test-expectation correction
plus proof-command correction):

- Deleted `forms-empty-map.test.ts` in `cfdfa53cc` with a `Test-Change:`
  trailer citing F1. No mechanical executable/schema content existed in it
  that is not already covered: the `form-keys-v1` file-content half of
  criterion 2 is proved by the C1 deliverable-verification case, and no
  other file reads the map semantically offline.
- Corrected C2/C3 proof commands under the plan.synthesis proof-command
  rule, recorded in `plan.md` `## Implementation notes` (old command, new
  proof, reason, equivalence guard): recorded instruction review
  `implementation/instruction-review.md` over the mechanical extraction
  `check forms-empty-instruction-surfaces: 0`. The same statements are
  read; the judgment, not a substring list, rejects a reintroduced
  skip/no-write claim. B's own counterexample evidence stands as the
  red story for the removed gate.
- Reran proofs whose inputs changed: `check forms-empty-deliv-recheck: 0`
  and `check forms-empty-proof-verdict-recheck: 0` on `cfdfa53cc`;
  `akrogon verify` green on `cfdfa53cc` (the deleted file's tests no
  longer run, nothing else red).
- No other Fix or Nit was in scope (A's N1–N3 stay non-blocking).

Prior reviewed base/head: `a61f027e0`/`32a1b7cff`. Handed-off base/head:
`a61f027e0`/`cfdfa53cc`. No branch refresh needed (base unchanged).

## Repair round 2 (check.fix after red merge, 2026-10-29)

Rejected run: merge attempt `1ac6ae88-a4c8-40d1-be77-7055e1deef93`,
`akrogon verify --attempt 1ac6ae88-...` red twice on configured command
`bun run framework:verify` (head `606b9f4a7`, base `23b07e52c`). Repeated
failing test: `capture waits for the current document load after a previous
document loads during goto` (deploy-core.test.ts:10259, `received
undefined`); known-red comparison failed because the same test passed on
the base run. Recorded in `review-B.md` (`check-verify-…-4073743.log`,
`check-verify-…-112338.log`).

Reproducing command (B's `Handed to A`), run through run-check on the
rejected head:

- `akrogon run-check --name forms-empty-m2-repro -- bun test --isolate
  --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
  → `check forms-empty-m2-repro: 0` (417 pass, 0 fail) on `606b9f4a7`.

The reproducing command is green, so no product repair is needed: the
rejected run's red is inconsistent with this head (the test involves
browser capture timing; nothing in the leaf diff touches it — the leaf
owns only subroutine docs, one proof script and test files).

`akrogon verify` on `606b9f4a7` after the rerun: green
(`framework:verify:cheap`).

Refresh record: pass-start `git fetch` + rebase no-op; branch already at
`606b9f4a7` on base `23b07e52c` (the command-applied merge rebase).
Rejected run's base/head: `23b07e52c`/`606b9f4a7`; rerun base/head: same.

## Limitations

- The `real-landing-noform` live rerun (paid sessions on the trusted
  consumer pool + leaf-held `.env`) is not exercised by this pass; it reruns
  when the proof next executes under the recorded-output rule — the changed
  subroutine text is a model-facing input of that case. Its assertion
  semantics are locked by the offline check test.
- `akrogon status` `Missing:` lines: none relevant; no credential required.
