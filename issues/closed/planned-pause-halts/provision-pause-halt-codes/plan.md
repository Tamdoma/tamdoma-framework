# Plan: provision-pause-halt-codes

Base: `327272b92` (AKROGON_BASE). Worktree: `/home/ivan/.akrogon/worktrees/framework/provision-pause-halt-codes`. Test commit: `8d93ca658`. Serial-solo: one unit, one wave.

## Read first

- `.claude/skills/dev-lens-connector/subroutines/connectors/provision.md` Steps 2 (`:53-67`), 4 (`:77-90`), 5 (`:92-98`), Final Step (`:121-123`), Return (`:125-130`).
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` (`CONNECTOR_HALT_CODES`).
- `.claude/skills/dev-lens-connector/SKILL.md:83-104` (Halt Codes table), `:119` (provision pause invariant).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts:1389` (`recordHaltInventoryCase`, list to table only).
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md:68` (`HALT: MOCKUP_HOST_UNREACHABLE`, the model for a typed wait; stays unchanged).
- `.claude/skills/_shared/log-facts-contract.md` (`result: PARTIAL` with `coverage: { residue: [...] }`).
- `.claude/hooks/infrastructure/halt-signal.ts` (`HALT:` at column 0 of the reply is the halt signal).
- Grounding: `docs/reference-index.md` → `.claude/skills/AREA.md`, `.claude/hooks/AREA.md`. Lessons: `learnings/LESSONS.md:192` (prose layout as contract; this leaf's test reads literal tokens only), `:261` (run the skill's package test script, not only the new file). No lesson covers planned pauses.
- Sibling leaf `../halt-outranks-residue/plan.md` (hook reorder; not a dependency).

## Decisions

- **D1 Code names** (implementing seat's recorded choice, design: takes no test):
  - Step 2: `LENS_PROJECT_ID_PASTE_REQUIRED`. Meaning: Step 1 created the project; `LENS_PROJECT_ID_PROD` and `LENS_PROJECT_API_KEY_PROD` are not saved yet. Next action: paste both into the root `.env`, re-invoke `connectors/provision`.
  - Step 4: `MOCKUP_HOST_CNAME_REQUIRED`. Meaning: `ensure-mockup-host` reports a pending hostname with `dnsTarget`. Next action: add the printed CNAME at the DNS provider, re-invoke provision.
  - Step 5: `MOCKUP_HOST_PROPAGATION_PENDING`. Meaning: `refresh-mockup-host` returned `promoted: false`. Next action: wait for DNS/certificate propagation, re-invoke provision. Not `MOCKUP_HOST_UNREACHABLE`, per provision.md `:98` (that code is reserved for doctor's HTTPS probe).
- **D2 Library.** Append the three codes to `CONNECTOR_HALT_CODES` after `REVIEW_EVIDENCE_STALE`. No other change in the file; no switch over `ConnectorHaltCode` exists.
- **D3 SKILL.md table.** Add one row per code after `REVIEW_EVIDENCE_STALE` with the D1 meaning and next action; mark each "Wait state" like the `MOCKUP_HOST_UNREACHABLE` row. Update the `:119` invariant to name the three codes in one sentence.
- **D4 Pause log shape in each pause step.** Steps 2, 4 and 5 each state: log frontmatter `result: PARTIAL` and `coverage: { residue: [...] }` with one entry per unrun step, naming each by number (Step 2: Steps 3-8 written out as `Step 3` … `Step 8`; Step 4: `Step 5` … `Step 8`; Step 5: `Step 6` … `Step 8`), and a reply that starts `HALT: <CODE>` at column 0. Keep the existing operator prompt text and "first-class contract step" sentence. Step 5 keeps its `HALT: LENS_RUNNER_COMMAND_FAILED` line for real refresh failures.
- **D5 Final Step and Return.** Final Step adds the pause case: `result: PARTIAL`, residue naming unrun steps, the halt code, and the wait state. Return keeps the `DONE` / `Log:` block for a completed run and adds a second block for a pause: `HALT: <CODE>` then `Log: [handoff.outputs.log_path]`, labeled as the PARTIAL pause reply.
- **D6 Exclusions** (design): doctor.md unchanged, no route split, no log-facts or hook change, no live Lens call.

Brief/design conflict: none. The design has no `Open for the plan:` questions.

## Done-criteria, proofs and conditions

No model run, no recording, no paid or live call, no credentials (`akrogon status` shows no `Missing:` lines; design names no variable). Size: seconds. Rerun trigger: any change to provision.md, SKILL.md, `connector-halt-codes.ts` or the test file.

Boundary: the shipped text files and the library constant, read the way the hook and inventory check read them. Before: provision pauses name no code (worker logs residue, hook reports `LOG_RESIDUE`). After: each pause names a listed code and the log shape.

P1 = `akrogon run-check --name c-pause -- bun test --isolate ./.claude/skills/dev-lens-connector/test/provision-pause.test.ts`
P2 = `akrogon run-check --name c-lens -- bun run test:lens-connector` (runs `verify-connector-fixtures.ts` incl. `halt-code-inventory`, plus every test in the skill's `test/` dir; covers lesson `:261`).

| # | Observable result | Test | Proof | Red at plan |
|---|---|---|---|---|
| 1 | Three distinct pause codes, each in `CONNECTOR_HALT_CODES` and in a SKILL.md table row with meaning and action; inventory check passes; Step 5's code is not `MOCKUP_HOST_UNREACHABLE` | `provision-pause.test.ts` block `criterion 1` (4 cases); `halt-code-inventory` | P1, P2 | base: `implementation/check-plan-red-base-1795105601060-884086.log` (7 fail) |
| 2 | Steps 2, 4, 5 name their code, `result: PARTIAL`, residue naming each later step, `HALT: <code>`; Final Step states the shape; Return keeps `DONE`/`Log:` and adds `HALT: <CODE>`/`Log:` | block `criterion 2` (3 cases) | P1, P2 | same base log |

Product failure caught: a pause that names no code, a code missing from the library or table, Step 5 reusing the doctor code, or a Return that loses the `DONE` reply.

The test holds no expected code name (D1 is a choice): it reads each pause step's `HALT: X` token, excluding `LENS_RUNNER_COMMAND_FAILED`, and checks it against the library and table.

Intended change applied temporarily and discarded: P1 7/7 green `implementation/check-plan-intended-green-1795105611981-888596.log`; inventory 65/65 `implementation/check-plan-intended-inventory-1795105613020-888785.log`.

### Conditions checked

- **C-a (criterion 1: Step 5 not `MOCKUP_HOST_UNREACHABLE`).** D1. Violation V1: Step 5 reply `HALT: MOCKUP_HOST_UNREACHABLE`. Red: `implementation/check-plan-red-v1-step5-reuse-1795105621250-892785.log` (1 fail, the Step 5 case).
- **C-b (criterion 2: keep `DONE` / `Log:` for a completed run).** D5. Violation V2: Return keeps only the pause block. Red: `implementation/check-plan-red-v2-done-dropped-1795105621463-893097.log` (1 fail, Return case).
- **C-c (criterion 1: names match in library and table).** D2+D3. Violation V3: drop the `MOCKUP_HOST_CNAME_REQUIRED` table row. Red in P1 `implementation/check-plan-red-v3-row-missing-1795105621669-893276.log` and in the existing inventory check `implementation/check-plan-red-v3-inventory-1795105622753-893800.log` ("SKILL.md is missing halt code MOCKUP_HOST_CNAME_REQUIRED", 64/65). The table-to-library direction is covered by P1's library membership case.
- **C-d (criterion 2: residue names the unrun steps).** D4. Violation V4: Step 4 residue omits Step 8. Red: `implementation/check-plan-red-v4-residue-short-1795105622963-894629.log` (1 fail, pause-step case).

### Model-choice reading and what stays unproven

- Code names (D1) are a choice: recorded here, read by B, no test value.
- A worker at a real pause writing this log shape and halt line stays unproven: a provision run creates a live Lens project, which the hard limits forbid, and no provision recording exists to replay. The next consumer provision run shows it.
- The `blocked: HALT <CODE>` completion is proven by leaf halt-outranks-residue, not here.

## Checklist

Wave 1 (serial-solo, A implements):
- U1 owns `connector-halt-codes.ts` (D2), `SKILL.md` (D3), `subroutines/connectors/provision.md` (D4, D5). Test already committed. Prereq: none. Shared test resource: none. Proof: P1, P2.

Docs: SKILL.md and provision.md are the affected agent docs (owned above). No human doc is affected.

## Open limitation

A planned wait still reads `blocked: HALT <code>` and keeps its residue triage entries until a re-run supersedes them (design cost).

## Implementation notes

- 2026-11-19: Align the parent handoff with the typed pause reply and state the full pause log shape in provision's Final Step and Return (brief criterion 2, line 14). Make the two DNS halt instructions explain how an operator-confirmed re-invocation reaches the existing refresh step (brief What, line 5).
