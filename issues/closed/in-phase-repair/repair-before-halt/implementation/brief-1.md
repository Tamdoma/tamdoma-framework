# Sub-brief U1: repair rule in common-boilerplate.md

## 1. Goal

Put the one repair rule into `.claude/skills/_shared/common-boilerplate.md` (plan D1-D4), pointed to by the Acceptance Criteria Template and the Dispatch Contract. Brief done-criteria 1 and 2.

## 2. Numbered acceptance criteria

1. The `## HALT Protocol {#halt-protocol}` section states the repair rule once: the four-part repair test, the bound of 2 repair rounds per check per artifact shared by a skill's own rounds and the orchestrator's re-dispatches (a returning identical finding ends the rounds), the recheck, per-round log recording, and exhaustion as `HALT: INCOMPLETE`.
2. `When in doubt, HALT.` and the sentence carrying it are deleted from the section; the string `When in doubt` appears nowhere in it.
3. `BLOCKING_ERROR` is defined as a cause the agent cannot supply.
4. The Acceptance Criteria Template failure line and the Dispatch Contract each point to `#halt-protocol` for a failing check on agent-produced output; neither restates the bound or the test.
5. `bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion [12]:"` passes (3 tests).

## 3. Read-first list

- `.claude/skills/_shared/common-boilerplate.md` — the whole file; it is only 296 lines.
- `.claude/hooks/tests/repair-rule-text.test.ts` — the committed test pinning this unit's wording.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — lazy-senior style rules.

## 4. Change list and needed interfaces

One file, two regions:

**`## HALT Protocol {#halt-protocol}`** — rewrite to cover, in this order:

- Repair before HALT when all four hold:
  1. The defect is in an artifact produced by an agent of this blueprint, in this or an earlier phase.
  2. The inputs that fix its meaning are on disk and authoritative.
  3. The repair needs no new fact or decision.
  4. The repair is safe: it runs before any outside change or is an established resumable step.
- HALT naming the producer when the repair would void an accepted, closed phase, or when it is unknown whether the operator edited the artifact.
- At most 2 repair rounds per check per artifact, one budget shared by the skill's own rounds and the orchestrator's re-dispatches. A returning identical finding ends the rounds early.
- The recheck reruns the same check on the repaired artifact, plus every freshness or binding check the repair invalidates. A producer's assurance or an old receipt is not a recheck.
- Each round is recorded in the execution log.
- Exhaustion is `HALT: INCOMPLETE` carrying each round's findings plus the operator-supplied input still missing, or "none". Exhaustion never counts as acceptance.
- When to HALT (kept): missing required inputs after search; a blocking error; ambiguous requirements needing clarification.
- Format `HALT: [REASON_CODE]: [details]`; reason codes `MISSING_INPUT`, `BLOCKING_ERROR` (a cause the agent cannot supply), `NEEDS_CLARIFICATION`.

The test pins these exact substrings inside the section: `produced by an agent`, `2 repair rounds`, `per check per artifact`, `identical finding`, `same check`, `execution log`, `HALT: INCOMPLETE`, `cannot supply`; and forbids `When in doubt` and the line `HALT: BLOCKING_ERROR - Cannot proceed due to error`. Use them verbatim.

**`## Acceptance Criteria Template {#acceptance-criteria}`** — replace the failure line `If ANY criterion fails: `HALT: INCOMPLETE` with failures.` with one line that, for a failing check on agent-produced output, sends it to the repair rule at `#halt-protocol` before any HALT. Must contain `#halt-protocol`; must not contain `2 repair rounds` or the old line.

**`## Dispatch Contract {#dispatch-contract}`** — add one line in Required behavior: a failing check on agent-produced output follows the repair rule at `#halt-protocol`. Must contain `#halt-protocol`; nothing else changes.

## 5. Do-not, reasons and exceptions

- Do not edit any other file or section: scope is these three regions; the committed test pins no other sections.
- Do not restate the test or bound in the acceptance or dispatch sections: the design forbids restatement; the test asserts their absence.
- Do not touch reason codes other than `BLOCKING_ERROR`'s definition.
- A mismatch (e.g., the section cannot carry all pins without contradiction) returns a mismatch with evidence to A instead of changing scope.

Reasons and exceptions restated: single file, three regions only; pointers never restate; mismatch returns, never improvised.

## 6. Ordered steps

1. Read the file and the test. (AC1-4)
2. Edit the HALT Protocol section. Run the section's targeted tests. (AC1-3, AC5)
3. Edit the Acceptance failure line and the Dispatch Contract pointer. Run the targeted tests again. (AC4, AC5)
4. Commit the file alone.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun test ./.claude/hooks/tests/repair-rule-text.test.ts -t "criterion [12]:"
```

All green is the pass. Red for a missing pin means the wording still lacks a required token — fix the text, never the test. A test red for a reason outside this unit returns a mismatch.

## 8. Done-when, evidence and report

Both criteria 1 and 2 proven by the targeted tests green at your commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
