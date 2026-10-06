# Brief 2 (unit U2): blind judge on candidate rows

## 1. Goal

Judge every candidate row in the judge packet blind. You did not propose these rows and must not learn the proposer's classification or evidence. Plan decisions D1, D2.

## 2. Numbered acceptance criteria

1. `judge-result.md` exists at `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/judge-result.md`.
2. For each row R1–R20 it records: your verdict (side A correct / side B correct / coexist / cannot decide) and one line of reasoning.
3. For each verdict that picks a side on the strength of a stated rule beating a conflicting example or template row, record that the "contract over example" consideration applied (it is a consideration, not an automatic rule; file rank alone never decides).
4. You do not open `scan-record.md`, `brief-1.md`, `plan.md` or `design.md`, and your reasoning must come only from the packet quotes plus your own reading of the quoted files if you need context.
5. No file under the worktree is created, edited or deleted. `git status --short` stays clean.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/judge-packet.md` — the only required input.
- Quoted files under `.claude/skills/arch-create-wireframe/` — open only for context on a row you cannot judge from the quotes alone.

## 4. Change list and needed interfaces

- Owns: nothing in the repo. Output: `judge-result.md` in the leaf folder (registered checkout path above), never inside the worktree `issues/` tree.
- Format: `### Row <id>` then `- verdict:` and `- reason:` and, where used, `- contract-over-example: applied|considered-not-decisive`.

## 5. Do-not, reasons and exceptions

- Do not open the sibling artifacts `scan-record.md`, `implementation/brief-1.md`, `plan.md`, `design.md`, or any other leaf file. Reason: your pick must stay blind to the proposer's classification and evidence. Exception: none.
- Do not read `.env` or `.env.*`. Reason: forbidden. Exception: none.
- Do not default to "cannot decide": pick the side that produces the smallest behaviour change consistent with the operator's goal (a consistent, non-contradictory skill) when the row is genuinely contradictory; use cannot-decide only when you truly cannot tell whether the texts disagree. Exception: none.
- Do not edit the packet or any worktree file. Exception: none.

## 6. Ordered steps

1. Read `judge-packet.md`.
2. For each row, decide: does one side state something the other side disproves? If yes, name the correct side with your reasoning; if the quoted files' wider context is needed, open only those files.
3. Where a stated rule conflicts with an example or template row, weigh "contract over example" and record whether it was decisive.
4. Write `judge-result.md` covering all 20 rows.
5. Confirm `git status --short` clean; run the section-7 command once.

Advisory size: 1 input file, under 40 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Run once at the end; you changed no files, so it should exit 0.

## 8. Done-when, evidence and report

`judge-result.md` written for all 20 rows, worktree clean, command result pasted. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
