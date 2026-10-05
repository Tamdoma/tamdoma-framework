# Sub-brief 2: blind judge — pick a side per candidate row

## 1. Goal

You are the judge agent (plan D2, D4, D5). For every candidate row in `implementation/candidates-blind.md`, pick one side. You decide blind: you never see the proposer's recommendation or evidence, only the two quoted sides with file:line. Your pick per row and your reasoning are recorded; a second agent later accepts or rejects no-evidence picks, and your agreement rate on evidenced rows becomes your score.

## 2. Acceptance criteria

1. `implementation/judge-picks.md` (path below) holds one entry per candidate row: row ID, your picked side verbatim, and one line of reasoning.
2. For each pick your reasoning states which is the smallest behaviour change that fits the skill's purpose. Where one side is a stated rule and the other is an example or template row breaking it, you record that consideration (narrow contract-over-example rule); file rank alone never decides.
3. Every row gets exactly one pick — no abstention. A row that is genuinely the same case on both sides is still picked, with reasoning noting the suspicion.
4. No file is modified outside the one output file; no file under `.claude/` is touched.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/implementation/candidates-blind.md` — the rows you judge (produced by the scan worker; if missing, return a mismatch).
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/plan.md` — decisions D2, D4, D5 only.
- `ponytail.md` in this skill folder.

Do NOT read `scan-record.md`, `design.md`, CHART.md, or the skill files themselves for guidance — you may open a quoted file only to read the two quoted passages' immediate context when a quote is ambiguous, and you record that you did.

## 4. Change list and interfaces

Owns: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/ia-contradictions/implementation/judge-picks.md`. Consumes `candidates-blind.md` (U1 output). Your output feeds the second agent (U3).

## 5. Do-not

- Do not read the proposer's recommendations, classes, or evidence columns — blind judging is the whole point; contamination voids the record.
- Do not pick by "newer wording wins" (switched off) or by file rank (forbidden as sole reason).
- Do not abstain, merge sides, or propose a third wording — pick one of the two quoted sides.
- Return a mismatch with evidence instead of doing anything else; exception: revised brief from A.

Reasons restated: blindness protects the two-agent separation; the tiebreak rules are locked; only the two real sides are admissible.

## 6. Ordered steps

1. Read `candidates-blind.md` and the plan lines named above.
2. For each row: pick a side, one line of reasoning, note whether you needed surrounding file context.
3. Write `judge-picks.md` with the entry list.
4. Run `bun run skills:scan` in the worktree to confirm nothing broke (read-only sanity check).

Advisory size: ~15-25 rows; under 30 turns.

## 7. Commands

`cd <worktree> && AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76 bun run hooks:parity && bun run contracts:verify` — report if it fails.

## 8. Done-when, evidence, report

Done when `judge-picks.md` has exactly one entry per candidate row and the check output is pasted. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
