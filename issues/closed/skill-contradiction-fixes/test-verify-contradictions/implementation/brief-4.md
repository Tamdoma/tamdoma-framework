# Brief 4 — U4a fix: SKILL.md rows R1 and R3

## 1. Goal

Apply the adjudicated fixes for rows R1 and R3 in `.claude/skills/test-verify/SKILL.md` (plan D2, D4). Two commits, one per row. Evidence: `implementation/adjudication.md` accepts side B for both rows (R1 basis evidence, R3 basis policy; judge and second agent agree on R3).

## 2. Numbered acceptance criteria

1. R1 commit: `previous_phase_handoff_path` is declared under `inputs.required` (moved from `optional`), keeping its key/type/description; Step 0 item 5 no longer says "when present" (it is required); every other occurrence of the key in SKILL.md is consistent with required (Step 1's "when the selected subroutine requires upstream context" may stay — required input still only read when needed).
2. R3 commit: SKILL.md Step 3 line "When the resolver exits 2 (`SANCTIONS_REGISTER_INVALID`), fail the verification and record the stderr detail." is reworded so the outcome is the halt verdict (the epilogue at :233 already covers halt semantics — mention it or phrase accordingly; e.g. `halt the verification` / `record verdict halt`), so the two lines no longer disagree on whether files are written.
3. `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts` still passes (it does not pin these strings, but run it to confirm no collateral).
4. Each commit message names its row (e.g. `fix(test-verify): R1 declare previous_phase_handoff_path required in skill manifest`); no `k4-policy:`/`k4-tie:` prefix needed — both rows are evidenced/policy-accepted, and the prefix is for no-evidence judge picks. R3 is basis `policy` in adjudication.md — use `k4-policy:` prefix for its commit.
5. Nothing else changes in SKILL.md. `description:` stays byte-stable.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `implementation/scan.md` rows R1, R3 and `implementation/adjudication.md` at `/home/ivan/Work/infra/tamdoma/framework/issues/open/skill-contradiction-fixes/test-verify-contradictions/implementation/`
- `.claude/skills/test-verify/SKILL.md` — lines 20-45 (inputs), 155-170 (Step 0/1), 183-192 (Step 3), 210-245 (repairs epilogue).

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-verify/SKILL.md` only. Two commits: R1 first, then R3.
- R1 exact change: in `inputs:`, move the `previous_phase_handoff_path` block (key, type, description) from `optional:` to `required:` after `phase_handoff_path`; update Step 0 item 5 to drop "when present" (e.g. `Extract `handoff.inputs.previous_phase_handoff_path``).
- R3 exact change: reword line 189 so the stated outcome matches the epilogue's halt classification, e.g. `When the resolver exits 2 (`SANCTIONS_REGISTER_INVALID`), halt the verification and record the stderr detail; the epilogue's halt verdict applies (neither findings nor repairs file is written).`

## 5. Do-not, reasons and exceptions

- Do not touch any other file (reason: one row per commit, disjoint-file partitioning; the six subroutine manifests are the winning side and stay untouched).
- Do not change `description:` or other frontmatter beyond the inputs move (reason: byte-stable per design scope 4a).
- Do not weaken or remove other statements (reason: this leaf only replaces the losing side of a named row).
- Return a mismatch if the cited lines differ from scan.md. Exception: revised brief from A.

## 6. Ordered steps

1. Read `ponytail.md`, scan rows R1/R3, adjudication.md.
2. R1: move the input block to `required:`, fix Step 0 item 5, commit as `<type>(test-verify): R1 declare previous_phase_handoff_path required in skill manifest` — use the repo's commit style (`git log --oneline -10` for convention; recent commits use plain scopes like `test(spec-contracts):`).
3. R3: reword line 189, commit `k4-policy: R3 SANCTIONS_REGISTER_INVALID is a halt verdict in step 3`.
4. Run `bun .claude/skills/test-verify/scripts/verify-spec-contracts.ts` and `git show` both commits to confirm clean diffs.

Advisory size: 1 file, 2 commits, under ~15 turns.

## 7. Commands

Changed-tests command for this leaf: `bun run test_changed` with `AKROGON_BASE=e612d10ee07104ad28aa51abe8a1a6520b4dad76` — run it after commits (markdown-only changes may yield no tests; paste whatever it reports). Plus the spec-contracts verifier above.

## 8. Done-when, evidence and report

Done when both commits exist on HEAD, diffs contain only the named replacements, and verifier output is pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
