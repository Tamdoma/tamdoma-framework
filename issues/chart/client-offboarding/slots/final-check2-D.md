# Second focused check, client-offboarding, slot D

2026-11-12, HEAD 49522eb576. Disagreements only. Evidence is the corrected text itself (forks/export-shape.md, last Correction section, and design.md Run model), read 2026-11-12.

- E1 the change-list rule loses its reason after the repair. "A difference in a file that a scan hit named is listed" depends on a hit that the agent's edit removes. On the rerun the scan no longer names that file, so the same edit turns into an unlisted difference, and criterion 5's "with neither, it shows none" cannot be met. The design does not say where earlier hits are kept. My pick, with no stored state: on every apply the script scans the script-only state (archive plus its own steps) as well as the scratch copy. Files named by the first scan decide what is listed, and hits in the second are the remaining residue.
- E2 criterion 7 against the folder name. The folder is `<commit>-<UTC timestamp to the second>`, and the test makes two writes on one commit, which can land in the same second. The design does not say what the write call does when the folder exists. My pick: the write call fails naming the existing folder, and the test waits past the second.
- Residue record, media parse, tests making the agent edit: none.
