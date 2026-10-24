# Implementation brief 2 — rubric: judged look-alike rule

## 1. Goal

Land review-profile-teeth plan decision D6: the rendered-review phase rubric gains the judged look-alike rule. This is the only doc change in the leaf.

Worktree: /home/ivan/.akrogon/worktrees/framework/review-profile-teeth-u2

## 2. Numbered acceptance criteria

1. `rendered-satellite-review.md` Step 3 gains the look-alike rule in its own voice: a pair whose rendered pages look like the same site may be failed even when the recorded profile and module ids differ; the reviewer names the peer, page kind, region and both capture paths.
2. The rule binds the finding it produces: `assignment` kind, `slots: {}` (no module proposal — the spreader picks the replacement), and `profile: { peer, page_kind, region, capture_path, peer_capture_path }`.
3. The rubric names `design_profile` in the measured JSON as compare context the judge may read, never a fail ground.
4. The Step 4 findings table gains a row for the profile-carrying assignment finding consistent with the existing rows' format.
5. The strings `peer_capture_path` and `design_profile` appear verbatim in the file (a committed leaf test pins them).

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — the whole file; Step 3 (~line 86) and the Step 4 findings map (~line 114)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `rendered-satellite-review.md`: Step 3 additions + findings-table row per criteria. No code, no other file.

Prerequisites: none (wave 1). Owned path: that one file. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any code or test file — this unit is doc-only.
- Do not weaken the existing slot-pair rules in Step 3: the look-alike rule is an added ground, not a replacement; both apply.
- Do not invent new finding kinds — the profile fail reuses `assignment`.
- Do not change the schema example block's shape beyond what the criteria need.

Restating: the exception to every exclusion is a revised brief from A naming the change and its evidence.

## 6. Ordered steps

Advisory: 1 file, under 8 turns.

1. Read Step 3 and Step 4 fully.
2. Write the look-alike paragraph inside Step 3 after the existing slot-pair rules, covering criteria 1-3.
3. Add the findings-table row for criterion 4: verdict like `P2 fail where the pages look like the same site though recorded profile and module ids differ`, kind `assignment`, fields naming `profile: {peer, page_kind, region, capture_path, peer_capture_path}` with `slots` empty.
4. Run section 7's check.

## 7. Commands

```bash
akrogon run-check --name u2-rubric-tokens -- sh -c "grep -l 'peer_capture_path' .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md && grep -l 'design_profile' .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md"
```

## 8. Done-when, evidence and report

All five criteria met; the token check exits 0; commit on the detached HEAD, message `docs(review-profile-teeth): judged look-alike rule in rendered-review rubric`. Keep command output only through `akrogon run-check` and cite the printed line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
