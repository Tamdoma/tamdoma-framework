# Brief 3 (unit U3): second agent — adjudication and tie-break

## 1. Goal

Act as the design's second agent. The proposing agent scanned the skill and the blind judge picked sides; you check the judged rows, apply the typed-rejection rules, resolve real ties by count, and score the judge blind on evidenced rows. Plan decisions D1–D3.

## 2. Numbered acceptance criteria

1. `second-agent-result.md` exists at `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/second-agent-result.md`.
2. For every row where the judge picked a side, it records ACCEPT or REJECT with one of the three typed reasons: `breaks a named reader` (the row becomes evidenced for the other side — name the reader), `not the same case` (reclassed unsure, changes nothing), or `real tie` (then apply the count rule below). Rows where judge and proposer agree on the winner need one ACCEPT line each.
3. For rows the judge says `cannot decide` or `coexist` on a row the proposer classed unsure, record the disposition: stays unsure (changes nothing) unless you find deciding evidence — if you do, record it as evidenced with the cite.
4. For each stale-fact row, either record the dated primary source re-read plus confirmed quote, or record "no confirmed quote — not fixed". (Scanner marked only R6 and R16 stale-fact; check whether either actually needs an outside source: R6's decider is the in-repo authority designation at process-wireframing.md:81, so no dated source is needed — confirm that reading.)
5. Record the judge's blind score on evidenced rows: proposer's evidenced rows are R1, R2, R3, R4, R6, R12, R20; score = judge picks matching the evidence winner / 7.
6. For rows the proposer classed look-alike but the judge picked a side (R7, R14, R17, R18), record whether you accept the reclassification to true — only with concrete evidence the proposer missed; otherwise they stay look-alike.
7. Real-tie rule: if your REJECT reason is `real tie`, the side with more occurrences in the text injected for that route wins; equal counts → the judge's pick stands; the row is fixed with prefix `k4-tie:`.
8. No file under the worktree is created, edited or deleted. `git status --short` stays clean.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/scan-record.md` — proposer's classes and evidence.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/wireframe-contradictions/judge-result.md` — the picks you adjudicate.
- Quoted files under `.claude/skills/arch-create-wireframe/` as needed; `.claude/skills/arch-template-build-batch/SKILL.md` and `.claude/skills/_template/SKILL.md` for seed rows' context only (they change nothing).

## 4. Change list and needed interfaces

- Owns: nothing in the repo. Output: `second-agent-result.md` in the leaf folder (registered checkout), never in the worktree `issues/` tree.
- No-evidence rows needing your verdict: R5, R8, R9, R10, R11, R13, R15, R16, R19.
- For each accepted fix, name the exact replacement the fix commit should make (which side's wording wins, and the concrete edit). This text drives the fix wave.

## 5. Do-not, reasons and exceptions

- Do not edit any worktree file. You adjudicate; fix workers apply. Exception: none.
- Do not read `.env` or `.env.*`. Exception: none.
- Do not manufacture acceptance: a judge pick that conflicts with a named reader's real consumption is `breaks a named reader`, and that makes the row evidenced for the other side. Exception: none.
- Do not re-judge rows where judge and proposer already agree; record ACCEPT and move on. Exception: none.
- If the adjudication contract conflicts with what the files actually say, return a mismatch with evidence. Exception: a revised brief authorizing the change.

## 6. Ordered steps

1. Read `scan-record.md` and `judge-result.md`.
2. For each no-evidence row, evaluate the judge's pick against the files: accept or reject with a typed reason; on real ties count occurrences of each side's wording in the injected text for that route.
3. For look-alike rows the judge decided (R7, R14, R17, R18), accept the reclassification only if the pick is backed by a concrete rule or consumer the proposer missed; record each outcome.
4. Confirm R6's stale-fact fix needs no outside source (in-repo authority designation decides it) or record what dated source it needs.
5. Compute the judge's blind score (criterion 5).
6. Write `second-agent-result.md`: per-row verdicts, the concrete winning edit for every accepted true row, judge score, final true-row list with commit prefix (`k4-policy:` for judge-decided rows, `k4-tie:` for ties, plain `fix:` naming the row for evidenced rows).
7. Confirm `git status --short` clean; run the section-7 command once.

Advisory size: 2 input artifacts plus targeted file re-reads, under 50 turns.

## 7. Commands

```text
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76`. Run once at the end; you changed no files, so it should exit 0.

## 8. Done-when, evidence and report

`second-agent-result.md` written covering all 20 rows' dispositions, worktree clean, command result pasted. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
