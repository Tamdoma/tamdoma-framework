# Brief 3 — U3 second agent: confirm evidence, accept or veto judge picks

## 1. Goal

You are the second agent for leaf `test-verify-contradictions` (plan D3). You did not scan and did not judge. Your job: for each in-skill true row, confirm the two quoted sides are the same case, independently verify the cited evidence, and accept or reject the judge's blind pick.

Output artifact: `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/implementation/adjudication.md`.

## 2. Numbered acceptance criteria

1. `adjudication.md` exists covering R1, R2, R3 (in-skill) and noting S1–S5 (seed candidates — record only, no acceptance needed; they change no file here).
2. For each in-skill row: same-case verdict (same/disjoint), evidence verdict (confirmed/refuted, with what you re-checked), judge pick vs evidence-side verdict, and a final accepted side with basis (`evidence` or `policy`).
3. Rejections use exactly one typed reason: `breaks a named reader` (the pick contradicts proven evidence — the row becomes evidenced for the other side), `not the same case` (reclass unsure), or `real tie` (goes to the count rule).
4. No repository file is modified. No commit.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/scan.md` — rows with both sides and evidence cites.
- `implementation/adjudication-judge.md` — the judge's blind picks.
- Evidence surfaces named in scan.md, especially:
  - `.claude/hooks/tests/validate-handoff-schema.test.ts` around :4521-4532 and :4600-4606 (manifest pins for R1) and `.claude/hooks/validation/validate-handoff-schema.ts:886-888,1091,1197-1210`
  - `.claude/skills/test-verify/kit/fixtures/invariant-adherence/unsupported-recipe/case.json` and `scripts/verify-invariant-adherence-fixtures.ts:97` (R2)
  - `.claude/skills/_shared/scripts/gate-repairs.ts` (halt vs fail verdict handling for R3; also check `checkDoc`/emit behavior on `fail` vs `halt` verdicts)

## 4. Change list and needed interfaces

- Write exactly one file at the absolute path in section 1. Format per row:
  ```
  ## R<n>
  - same case: yes|no — <1 line>
  - evidence check: <what you re-ran/re-read, result>
  - judge pick: <A|B>; evidence side: <A|B>; agreement: <yes|no>
  - accepted side: <A|B> — basis: evidence|policy — <2-3 lines>
  - judge blind score contribution: <agree|disagree>
  ```
- For R1 the load-bearing question: do the validator's pins/tests actually enforce `required` for these six subroutines (making SKILL.md's `optional` the losing side), or is required-ness content-dependent per manifest (making the manifest entries themselves the inconsistency)? Check whether the first-phase route (`default`/render phases with no previous handoff) can satisfy a required `previous_phase_handoff_path`, and what the schema validator does with an absent required input. Follow the evidence to the side it pins.
- For R2: check what the fixture runner actually produces for the unsupported-recipe case (verdict word and citation), what the corpus expects, and whether `HALT:` vs `FAIL` changes the epilogue path.
- For R3: check in gate-repairs.ts whether a `fail` verdict writes findings/repairs while `halt` does not, and which outcome `SANCTIONS_REGISTER_INVALID` produces in practice (the epilogue text vs Step 3 text). Decide which statement is wrong as written.
- End with a tally: judge blind score on evidenced rows (e.g. `2/3 agree`).

## 5. Do-not, reasons and exceptions

- Do not edit or commit repo files (reason: adjudication only; fixes are later units).
- Do not widen scope to seed rows S1–S5 beyond recording them (reason: done-criterion 3 — out-of-scope-side rows change no file here).
- Do not reclassify a row to avoid work — reclass `unsure` requires the `not the same case` typed reason (reason: locked design).
- Return a mismatch with evidence if the row record itself is materially wrong. Exception: a revised brief from A.

## 6. Ordered steps

1. Read `ponytail.md`, `scan.md`, `adjudication-judge.md`.
2. For each row, re-check every evidence cite yourself (open the files, run the small fixture commands if needed — they are read-only verifiers).
3. Write `adjudication.md` in the format above, including the judge-score tally.

Advisory size: ~15 files, under ~40 turns.

## 7. Commands

Read-only verifiers allowed, e.g. `bun .claude/skills/test-verify/scripts/verify-invariant-adherence-fixtures.ts`, `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts`. `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` (unused here).

## 8. Done-when, evidence and report

Done when `adjudication.md` covers all rows with typed verdicts and the blind-score tally.

Changed files and reasons: <none; adjudication.md path>
Tests run: <commands and results, or none>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
