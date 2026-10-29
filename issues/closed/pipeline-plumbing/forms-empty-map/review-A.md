# Review A: forms-empty-map

Base `a61f027e0` (origin/main), reviewed head `32a1b7cff`.
Commits: `6c515d1ba` (tests), `77298aa0e` (docs U1), `df471fe25` (proof
script U3), `32a1b7cff` (lint repair of the new test file).

## Evidence

- `check forms-empty-deliv-final: 0` — deliverable-verification.test.ts 24/24
  on the landed head (empty map passes check 4; missing file fails).
- `check forms-empty-doc-pins-fix: 0` — forms-empty-map.test.ts 5/5 on
  `32a1b7cff`.
- `check forms-empty-proof-verdict-final: 0` —
  check-formspark-build-wiring-proof.test.ts 26/26 on the landed head.
- `check lint: 0` and `akrogon verify` green on `32a1b7cff`
  (`framework:verify:cheap`).
- Diff inspected in full (7 files, +146/−16). Product surface: one script
  and three docs; `deliverable-verification.ts` unchanged per design.

## Judged against criteria

1. C1: the new deliverable-verification case exercises a real
   `page-assembly-prep` route handoff and both states of the obligation.
   Correct.
2. C2: every no-forms statement in forms-provision.md (description,
   `provision_result`, Step 3, Output, checklist, DONE row) plus the SKILL.md
   table row now says the empty map; the pin file covers all of them and the
   forbidden-wording scan is file-wide. Correct.
3. C3: Step 4.4 states `forms: []` = zero forms; the pin holds and the
   `batch-assignments` assertion was added to `real-landing-noform`.
   Correct.
4. C4: `no-form-control` expects `[]`; `verdictCase` rejects absent
   (`form-keys-missing`) and stray-row (`form-keys-not-empty`) outcomes;
   `'absent'` remains only for pre-publish halt cases, matching the
   subroutine (halts fire before Step 3). Correct.
5. Design exclusions respected: no checker logic change, no conditional
   `outputs_written`, no forms-declaration touch.
6. Tests-vs-criteria: each criterion has a test that would catch its failure;
   red evidence was recorded at planning (doc pins 5/5 red on unedited docs,
   verdict stray-rows arm red, deliverable test red under a reverted
   checker probe). New behavior shows one deliberate break turning its test
   red where the mechanism was new.
7. AREA.md: none in the diff; `dev-build-astro` carries none. Only
   `test/offer-forms/run-fixtures.ts` references forms-provision by pin
   (`file_upload_field`, `attachment field`, `FORMSPARK_INPUT_PROBLEMS`) —
   all still present. `docs/reference-index.md` makes no form-keys claim.
8. Report: commands, refresh record, known-red handling and limitations
   recorded; proof results cite runs on the committed head.

## Nits (non-blocking)

- N1: `## Output` says `form-keys.yaml` "is always written"; halt branches
  write nothing (Return Values makes this clear). Cosmetic; promoting it to
  a Fix needs a real consumer misled by the wording — none traced.
- N2: `provision_result` frontmatter keeps `type: object` while the
  description says `null` on the no-forms branch. Doc-level tension only;
  nothing reads it mechanically.
- N3: the criterion-3 pin test name says "halt scope" but pins only the
  `forms: []`/`zero forms` lines. Cosmetic.

## Operator actions

None.

## Verdict

`nits` — criteria proven on the reviewed head; only wording-level nits.
