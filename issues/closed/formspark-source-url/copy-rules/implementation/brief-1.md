# Brief: copy-rules unit U1

Worktree: /home/ivan/.akrogon/worktrees/framework/copy-rules-u1 (detached at the leaf lane HEAD, already created).
Skill skill-folder context: this brief replaces the guidance in the eight-section template with the concrete task below.

## 1. Goal

Implement plan.md D1 and D3 on `.claude/skills/write-draft-landing-copy/SKILL.md`: a privacy-copy disclosure rule (Step 7) and seven hidden-field mapping rows (Step 8). Two textual additions, no executable behavior.

## 2. Numbered acceptance criteria

1. Step 7, `**Privacy Policy page:**` section: one added bullet stating that a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries. This is the shared rule text (locked design Q1: 1a), not per-site text.
2. Step 8 field mapping table: seven added rows, one per hidden field, each in the existing `| Form Field | GHL Contact Field | Notes |` shape. Field names exactly: `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`. Each row maps the field to a GoHighLevel custom field of the same name, with Notes marking it as a hidden, auto-filled field.

## 3. Read-first list

- `.claude/skills/write-draft-landing-copy/SKILL.md` lines 210–229 (Steps 7 and 8, current text)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing three table rows at Step 8; the existing Privacy Policy bullets at Step 7.

## 4. Change list and needed interfaces

Files changed: `.claude/skills/write-draft-landing-copy/SKILL.md` only.

- Step 7 `**Privacy Policy page:**` list: append one bullet. Suggested wording stays close to the locked decision: `- Disclosure line: a form submission also records the page it was sent from, the first page of the visit and the campaign tags in its address, to know which ads bring inquiries`.
- Step 8 table: append seven rows after `| phone | phone | Optional |`. Each row: `| <field> | <field> | Hidden, auto-filled |` where the GHL custom field uses the same name. (GHL built-in attribution fields were not checked and stay out of scope per locked design Q3: 3a.)

No interfaces. No shared test resource. Depends on nothing.

## 5. Do-not, reasons and exceptions

- Do not touch any other file or step in SKILL.md, other skills, form markup, validation, GHL built-in attribution fields, or existing client privacy pages — all excluded by the locked design's Exclusions list.
- Do not write or edit any test — the locked standing design states no new test for instruction-text-only edits.
- Do not reshape the table (no new columns); the hidden/auto-filled disclosure goes in Notes, per plan D3.
- Do not change the locked wording intent: the disclosure covers sending page, first page of visit, and campaign tags, with purpose `knowing which ads bring inquiries`; the seven field names are fixed by the capture decision, verbatim.
- If a requirement above conflicts with what the file actually contains (e.g., steps renumbered), return a mismatch with evidence instead of improvising — the exception is a revised brief from A authorizing the change.

Reasons restated: scope exclusions keep this leaf off sibling leaves' surfaces; field names and disclosure intent are locked decisions, so verbatim fidelity is the criterion; table shape is locked by plan D3.

## 6. Ordered steps

Advisory size: 1 file, under 8 turns.

1. Read SKILL.md lines 199–240. Confirm Step 7 privacy bullets and Step 8 table match section 4's description (acceptance 1 and 2).
2. Append the Step 7 bullet.
3. Append the seven Step 8 rows.
4. Run section 7's command; commit with a message describing the rule addition, e.g. `docs(write-draft-landing-copy): require submission-source disclosure and map hidden source fields`. Commit only this file.

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/copy-rules-u1
AKROGON_BASE=9a3e8312dfec4de563114474e708dbed98859c2c akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''
```

## 8. Done-when, evidence and report

Done when: both acceptance criteria are in the committed diff, the section-7 command exits 0, and only `.claude/skills/write-draft-landing-copy/SKILL.md` changed. Paste command output. Return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
