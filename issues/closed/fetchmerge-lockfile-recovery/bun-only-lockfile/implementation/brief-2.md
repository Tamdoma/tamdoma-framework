# Sub-brief 2: SKILL.md doc updates

## 1. Goal

`admin-fetchmerge/SKILL.md` documents five protected artifacts and the `git reset --hard <pre_merge_sha>` recovery. Plan D6.

## 2. Acceptance criteria

1. `grep -n "package-lock\|six protected\|both lockfiles\|merge --abort" .claude/skills/admin-fetchmerge/SKILL.md` returns nothing.
2. Step 8 states that after a connector halt the operator runs `git reset --hard <pre_merge_sha>` with the sha captured in section 2 step 1; it no longer claims `git merge --abort` restores the tree.
3. The protected list in step 5 names five artifacts; frontmatter description, step 6, step 7, and the ownership-rule note all say five / the bun lockfile consistently.

## 3. Read-first

- `.claude/skills/admin-fetchmerge/SKILL.md` — description (:6), step 5 (:52), step 6 (:59), step 7 (:60), step 8 (:61), ownership note (:63).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- :6 description: "six protected root artifacts" → "five protected root artifacts"; "regenerates both lockfiles" → "regenerates the bun lockfile"; "halts with an abortable merge" → "halts with the merge uncommitted" (recovery is reset --hard, not merge --abort).
- :52 step 5: drop `package-lock.json` from the connector-owned list.
- :59 step 6: "regenerates both lockfiles" → "regenerates the bun lockfile".
- :60 step 7: "all six protected paths" → "all five protected paths".
- :61 step 8: replace the `git merge --abort` claim. New text: on connector halt after manifests were written, tell the operator to run `git reset --hard <pre_merge_sha>` using the sha captured in section 2 step 1, then re-run the merge; the halted tree stays inspectable until reset. Keep "Do not push and do not emit a successful factory-update reminder after a halt" and the preflight-halt sentence (adapt "no abort is needed" → "no reset is needed").
- :63 ownership note: "six protected root artifacts" → "five protected root artifacts".

## 5. Do-not, reasons and exceptions

- Do not change any other step's behavior or add new steps: scope is the five-artifact wording and step-8 recovery only. Exception: revised brief from B.
- Do not keep any `merge --abort` restore claim anywhere in the file: the brief requires it gone. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Apply the six edits above.
2. Run the grep in criterion 1 — must return nothing.
3. Re-read step 8 and confirm criterion 2 wording.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `grep -n "package-lock\|six protected\|both lockfiles\|merge --abort" .claude/skills/admin-fetchmerge/SKILL.md` (expect no output)
- `AKROGON_BASE=e83d6a7a3b5254ae4724f999edb124c6690ee545` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Criteria verified with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
