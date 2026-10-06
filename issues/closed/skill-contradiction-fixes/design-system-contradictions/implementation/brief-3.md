# Brief 3: second-agent adjudication for design-create-design-system rows

## 1. Goal

Produce the final decision table (plan D4). You are the second agent: you did not propose the rows and you are not the judge. You confirm evidence, accept or reject judge picks, and produce `rows.md` the fixer applies.

## 2. Numbered acceptance criteria

1. For every candidate in `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/scan.md` `## Proposals`, write one row in `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/implementation/rows.md` with: candidate id, final class (true / look-alike / unsure / cross-boundary seed), winning side for true rows, evidence cite, judge pick (from `judge.md`), your verdict (accept or reject + typed reason), and the judge's agreement marker (agree/disagree).
2. Verify evidence yourself for every proposed-true row: open the cited files and, for wrong-by-math rows, recompute with `contrastRatio`/`relativeLuminance` imported from `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` under `bun -e`; record inputs and your computed value. A row whose evidence does not hold up is reclassed (unsure or look-alike), never fixed.
3. Stale facts: none proposed in this scan — if you find one, a dated primary source quote must be re-read and confirmed; no confirmed quote → not fixed.
4. For proposed-true rows your verdict accepts only when the evidence holds; the judge's pick on these rows is recorded but does not decide.
5. For rows with no evidence on either side, the judge's pick decides; reject only naming exactly one typed reason: `breaks a named reader` (row becomes evidenced for the other side — reclass true with that evidence), `not the same case` (reclass unsure — changes nothing), or `real tie` (go to criterion 6).
6. Real tie: the side with more occurrences in the text injected for that route wins (count every occurrence of both sides under `.claude/skills/design-create-design-system/`); equal counts → judge's pick stands. Mark the row `k4-tie`.
7. Judge's blind score: the fraction of evidenced rows where the judge picked the evidenced side — compute and record it (e.g. `judge blind score: 3/4 on evidenced rows`).
8. Cross-boundary seed rows and unsure/look-alike rows are confirmed unchanged: verify the claimed outside file/line exists for seed rows.

## 3. Read-first list

- `implementation/scan.md` (both sections) and `implementation/judge.md` at the leaf path above
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/design-system-contradictions/plan.md` decisions D4–D6
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` lines 180-220
- Repo files cited by the candidates
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

You change no repo file and commit nothing. You write `rows.md` at the absolute leaf path.

Owned paths: none; artifact `rows.md` only. Shared test resource: none. Prerequisites: `scan.md` and `judge.md` (waves 1–2 done).

## 5. Do-not, reasons and exceptions

- Do not edit or commit any repo file — the fixer is separate; exception: none.
- Do not accept a proposed-true row on the scanner's say-so — you re-verify evidence yourself; exception: none.
- Do not decide a no-evidence row yourself — the judge picked; you only accept or reject with a typed reason; exception: none.
- Do not mark any wcag-contrast.md contrast-table row fixable — sibling leaf `stale-and-math-facts` owns those tables; they are cross-boundary seed regardless of evidence; exception: none.
- Do not mark the skill `description:` value fixable — byte-stable; exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief.

## 6. Ordered steps

1. Read scan.md (both sections) and judge.md.
2. For each proposed-true row, re-verify evidence (recompute math rows, re-read cites) — criteria 1–2.
3. For each no-evidence row, apply accept/typed-reject and the count rule — criteria 5–6.
4. Compute the judge blind score — criterion 7.
5. Write `rows.md`.

Advisory size: 1 output file, under 50 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` — run once at the end; a red is not yours, report it.

## 8. Done-when, evidence and report

Done when `rows.md` covers every candidate id with final class, verdict and evidence. Report the path, final class counts, judge score, and any picks you rejected. Fill these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
