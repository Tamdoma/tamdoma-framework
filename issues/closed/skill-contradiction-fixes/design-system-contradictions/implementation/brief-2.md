# Brief 2: blind judge for design-create-design-system candidates

## 1. Goal

Produce blind picks for every scan candidate (plan D4). You are the judge subagent: separate from the proposer (scanner) and the second agent. Your picks on evidenced rows score your calibration; your picks on no-evidence rows are the decision under "smallest change fitting the operator's goals."

## 2. Numbered acceptance criteria

1. For every numbered candidate in `## Candidates` of `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/scan.md`, pick which side should stand, choosing the smallest behaviour change consistent with operator goals (skill quality, correctness, reader trust).
2. For every pick record: candidate id, picked side (quote + file:line), one-sentence reason, and whether you recorded the contract-over-example consideration (a stated rule beats an example/template row that breaks it — a consideration to note, never automatic; file rank alone never decides).
3. Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/judge.md` — one line per candidate: id, pick, reason, contract-over-example note.
4. Blindness: read only the `## Candidates` section of `scan.md` (stop at the `## Proposals` heading), the repo files each candidate cites, and any other repo file you need. Never read `## Proposals`, other leaf artifacts, or chart slot files — your picks must be independent.

## 3. Read-first list

- The `## Candidates` section of `scan.md` at the path above
- The repo files each candidate cites (in your worktree)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

You change no repo file and commit nothing. You write `judge.md` at the absolute leaf path above.

Owned paths: none; artifact `judge.md` only. Shared test resource: none. Prerequisite: scan.md exists (wave 2).

## 5. Do-not, reasons and exceptions

- Do not read `## Proposals` in scan.md or any prior verdict — blindness is the point; exception: none.
- Do not read chart slot files (`issues/chart/skill-model-rewrite/slots/`) — they carry prior verdicts; exception: none.
- Do not edit or commit anything — you judge, others apply; exception: none.
- Do not abstain on a candidate — a pick is required for every id, including ones you think are look-alikes; exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief.

## 6. Ordered steps

1. Read `## Candidates` only.
2. For each candidate open the cited files (and neighbours as needed), decide the pick, note contract-over-example where relevant.
3. Write `judge.md`.

Advisory size: 1 output file, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` — run once at the end; a red is not yours, report it.

## 8. Done-when, evidence and report

Done when `judge.md` holds a pick for every candidate id. Report the path and count. Fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
