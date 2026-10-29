# Plan: forms-empty-map

Goal (brief): `prep/forms-provision` always writes `form-keys.yaml`; on a
no-forms run it writes an empty `form-keys-v1` map (`forms: []`) with zero
network calls and returns DONE, a rerun replaces any earlier map, and every
surface says so. Root cause of Tamdoma/tamdoma-framework#454: the subroutine
declares the file in `outputs_written` but its body said to write nothing, so
deliverable-verification check 4 failed every formless `page-assembly-prep`.

## Decisions

- **D1** — forms-provision always writes `form-keys.yaml`. On the no-rendered-
  forms branch it writes the empty map verbatim:

  ```yaml
  $schema: form-keys-v1
  forms: []
  ```

  to the declared `outputs_written` path, skips the provision call (zero
  network), and returns DONE. The write replaces any earlier map (a stale map
  must not survive a now-formless rerun). No generated stamp: the Output
  example block carries no stamp field, so the empty map is exactly `$schema`
  plus `forms: []` (design "Open for the plan", resolved).

- **D2** — All no-forms statements in `forms-provision.md` say the same thing:
  frontmatter `description`, `provision_result` outputs description, Step 3
  no-forms bullet, `## Output`, checklist line, `Return Values` DONE row, and
  the SKILL.md subroutine table row. `provision_result` on the no-forms branch
  is `null` (no provision run happened). No "the file is skipped" wording
  anywhere.

- **D3** — `compute-batch-assignments.md` Step 4.4: a present `form-keys.yaml`
  with `forms: []` means zero forms (the literal phrase the pin checks) — no unit is stamped and the
  `FORMSPARK_KEY_MISSING:<route>` re-enumeration halt still applies only to
  form-bearing routes with no matching map entry. Traced: the halt reads the
  composition inventory, not map emptiness, so the empty map cannot produce a
  missing-key failure once stated; the sentence is added so an implementer
  cannot read "present but empty" as "stale/incomplete".

- **D4** — `deliverable-verification.ts` is unchanged: `collectRouteObligations`
  already treats the declared path as a required obligation and any existing
  file satisfies it. Locked by a new test, not by a checker edit (design
  exclusion stands).

- **D5** — `run-formspark-build-wiring-proof.ts`: `no-form-control` changes
  `expect_forms: 'absent'` → `expect_forms: []` (empty expectation list =
  file written, zero rows). `verdictCase` gains a `form-keys-not-empty: <n>`
  failure when `expected.length === 0` and the written map carries rows.
  `readFormKeys` needs no change (`[]` already flows to `verifyFormKeys(text,
  [])`). The `real-landing-noform` case's `no-form-keys` assertion changes
  from `formKeysRows(...) === null` to "non-null with zero rows" (renamed
  `form-keys-empty`); a `batch-assignments` assertion is added in the same
  case observing `_batch-assignments.yaml` published (the
  compute-batch-assignments end of criterion 3). `problems-before-api`,
  `upload-unclear` and `pending-path` keep `'absent'`/`null`: halts fire
  before Step 3, so no file is written there.

## Read-first

- `brief.md`, `design.md` (this leaf)
- `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`
- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Step 4.4)
- `.claude/hooks/infrastructure/deliverable-verification.ts` (`collectRouteObligations`, check 4)
- `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (`CaseSpec`, `verdictCase`, `readFormKeys`, CASES `no-form-control`, `real-landing-noform`)
- `.claude/hooks/tests/deliverable-verification.test.ts`, `.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` (harness patterns)
- `docs/reference-index.md`; `learnings/LESSONS.md` (no directly applicable lesson; the doc-gate and red-baseline lessons informed pin placement)

## Needed interfaces

- `form-keys-v1` empty map shape: `$schema: form-keys-v1` + `forms: []` (no stamp field exists in the contract — D1).
- `CaseSpec.expect_forms: FormKeyExpect[] | 'absent' | null`; `FormKeysCheck.forms` carries the parsed rows for the zero-row check.
- `runDeliverableVerification(logPath, handoff, skillName)` with a `routeHandoff`-style handoff; `setTestSpecRoot` maps `/.spec/...` obligations into a temp root.

## File checklist and waves

Wave 1 (three units, disjoint paths, no shared test resource):

- **U1 docs** — `.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md`;
  `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md`;
  `.claude/skills/dev-build-astro/SKILL.md` (subroutine table row only).
- **U2 checker test product context** — no product file; delivers only what
  its committed test locks (deliverable-verification is unchanged). Unit
  exists for ownership clarity; folds into review.
- **U3 proof script** — `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`.

Committed test artifacts (already on the branch, first):
`.claude/hooks/tests/forms-empty-map.test.ts` (new);
`.claude/hooks/tests/deliverable-verification.test.ts` (appended case);
`.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts` (appended + renamed case).

Docs affected (one line each): `dev-build-astro/SKILL.md` — subroutine table
row gains the empty-map clause; `forms-provision.md`, `compute-batch-assignments.md` —
the product text itself. No `.claude/docs/` file is affected.

## Criterion → proof map

- **C1** (empty map passes check 4; missing file still fails it):
  observation = `runDeliverableVerification` on a real `page-assembly-prep`
  handoff (`dev-build-astro`, `workspace`/`project_name` inputs), obligation
  detail names `form-keys.yaml` and `failed` carries the declared path before
  the write, `passed: true` after `$schema: form-keys-v1\nforms: []` exists.
  Command: `akrogon run-check --name forms-empty-deliv-baseline -- bun test ./.claude/hooks/tests/deliverable-verification.test.ts`
  Size: seconds. Rerun trigger: any edit to `deliverable-verification.ts`,
  `subroutine-registry.ts`, the subroutine frontmatter, or this test.
  Checked condition: "file missing still fails" — the same test's missing arm
  (decision D4 can break it only by loosening obligations; none planned).
  Red shown: temporary `obligationSatisfied` rejection of `form-keys.yaml`
  turned the whole-file run red at the new test (`forms-empty-deliv-red`,
  `forms-empty-deliv-red2`); reverted before commit; green run is
  `forms-empty-deliv-baseline`.

- **C2** (all no-forms surfaces state the empty map; none says skipped):
  observation = instruction-text pins over `forms-provision.md`
  (`$schema: form-keys-v1`, `forms: []`, `zero network`, `replaces any
  earlier map`, `provision_result` naming the no-run value) and Step 4.4 pins
  (`forms: []`, `zero forms`). Command:
  `akrogon run-check --name forms-empty-doc-pins -- bun test ./.claude/hooks/tests/forms-empty-map.test.ts`
  Size: seconds. Rerun trigger: any edit to the two subroutine files.
  Checked condition: "no text says the file is skipped" — the forbidden-string
  pins cover `write nothing`/`nothing written`/`nothing when`/`no file is
  written` across the whole file, not one section.
  Red shown: `forms-empty-doc-pins-red` and `forms-empty-doc-pins-red2`
  (5/5 fail on the unedited docs).

- **C3** (batch step reads empty map as zero forms):
  offline half = the Step 4.4 pins above plus the `batch-assignments`
  assertion added to `real-landing-noform` (live half, unknown size, rerun
  only with the proof's pool under the recorded-output rule — the changed
  subroutine text is a model-facing input of that case). No `akrogon status`
  `Missing:` lines name env this leaf needs; no blocker at plan time.

- **C4** (proof no-form cases expect the empty map):
  observation = `verdictCase` on a `no-form` spec (`expect_forms: []`): empty
  map written → no failures; file absent → `form-keys-missing`; stray rows →
  `form-keys-not-empty`; a pre-publish halt spec (`'absent'`) still rejects a
  written file via `form-keys-unexpected`. Command:
  `akrogon run-check --name forms-empty-proof-verdict -- bun test ./.claude/workflow/scripts/check-formspark-build-wiring-proof.test.ts`
  Size: seconds. Rerun trigger: edits to the proof script's spec/verdict
  helpers or its check test. Checked condition: "no-form cases expect the
  empty map, absent file fails" — the trio exercises all three states; the
  `form-keys-not-empty` arm is the natural red of the missing rows-length
  check.
  Red shown: `forms-empty-proof-verdict-red` (stray-rows arm red before the
  verdictCase change lands).

## Open limitation

The `real-landing-noform` live rerun (paid `claude -p` sessions on the
trusted consumer pool, plus the leaf-held env) is not provable inside this
seat's checks; it reruns when the proof next executes under the
recorded-output rule. The offline check tests prove the assertion semantics
the rerun consumes.

## Implementation notes

### 2026-10-29 — proof-command corrections (check.fix, review F1)

The C2/C3 proof commands written at plan.synthesis — `bun test
./.claude/hooks/tests/forms-empty-map.test.ts` (doc-pins) — are wrong under
the prose-test rule: they demand exact English fragments of agent
instructions (so `replaces any earlier map` fails while `overwrites any
previous map` fails the criterion's own intent) and accept a violating
surface the pins happen not to name (a DONE row reading `skip form-keys.yaml`
stayed green). B's F1 demonstrated both with `check review-B-doc-gate-proof:
0`. The test file is deleted; its `Test-Change:` trailer cites F1.

Corrected proofs (same observable results, no new machinery):

- **C2** — old command: `bun test ./.claude/hooks/tests/forms-empty-map.test.ts`.
  New proof: recorded instruction review
  `implementation/instruction-review.md` backed by the mechanical extraction
  `akrogon run-check --name forms-empty-instruction-surfaces -- <grep/sed
  dump of every no-forms statement>` — each surface is quoted in the log and
  judged against the criterion's elements (empty `form-keys-v1` map with
  `forms: []`, zero network, DONE, rerun replaces earlier map, no skip or
  no-write claim, `provision_result` no-run value). Equivalence guard: the
  same surfaces are read; a regression that removes or contradicts the
  empty-map statement is caught by the recorded review judgment (the
  substring test caught only exact-wording drift). The executable half of
  the criterion — the file exists with `form-keys-v1` content — stays proved
  by the unchanged C1 test, which the criterion's real failure mode
  (declaration/body mismatch) is caught by at merge-time verification.
- **C3** — old command: the same pin file's Step 4.4 case. New proof:
  instruction review of Step 4.4 in `instruction-review.md` (empty map =
  zero forms, no unit stamped, absent = skip, missing-key halt scoped to
  form-bearing routes) plus the `batch-assignments` assertion inside
  `real-landing-noform` (unrun here; unchanged from plan).
- C1 and C4 proof commands are unchanged and green on the reviewed head.
