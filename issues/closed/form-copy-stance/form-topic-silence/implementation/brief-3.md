# Brief 3 — U3: silence rule in design instructions' `contact_profile` paragraph (plan D5)

## 1. Goal

Both design instructions carry the form-silence rule for contact and thank-you template text inside their `contact_profile` paragraph, outside the fenced `SITE_PACKAGE_RULES` block which stays byte-identical. Implements plan decision D5 for criterion 3.

## 2. Numbered acceptance criteria

1. `units/site-design.md` and `repairs/site-design-repair.md` each gain, appended inside the paragraph that begins "The `contact_profile` object carries", this sentence verbatim: "Contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do."
2. The fenced rule block in both files stays byte-equal to `SITE_PACKAGE_RULES` — verified by the existing `--check-subroutines` sweep; the added text lives outside the fence.
3. No template-content whitelist and no new `SITE_PACKAGE_` literal anywhere.
4. Planned test green: `bun test --test-name-pattern 'form-silence|rule block equals' ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` exits 0.

## 3. Read-first list

- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` — the `contact_profile` paragraph sits in "## Reading inputs" and currently ends "…and no other named field."
- `.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md` — the same paragraph sits in "## Repair", same ending.
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` (`checkRuleBlock`) — enforces the fenced-block equality; do not edit it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Append " Contact and thank-you template text says nothing about whether a message is sent, delivered, stored, read or answered, or about what the form does or does not do." to the end of the `contact_profile` paragraph in each file, before the paragraph's terminating newline. Identical sentence in both files.
- You own those two paths. No prerequisite units, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch the fenced block — its content must equal `SITE_PACKAGE_RULES` verbatim; any byte change inside the fence fails `checkRuleBlock`.
- Do not add a whitelist, label list, or new `SITE_PACKAGE_` rule — design explicitly forbids both (B R2).
- Do not edit `check-design-instructions.ts`, `_shared/libraries/site-design.ts`, or any test — a red or wrong planned test returns a mismatch, never a fix.
- Do not restate the rule anywhere else in the files — one sentence per file.
- If the paragraph you find differs from section 3's description, return a mismatch with evidence instead of improvising; the exception is a revised brief from A.

Reasons restated: byte-equality is the guard; the rule lives in prose outside the fence by B R4/C D1; one sentence, two files. Exceptions: only an A-issued revised brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Append the sentence in both files per section 4.
3. Run the targeted test (section 7) through `akrogon run-check`.
4. Commit with message `feat(form-topic-silence): silence rule on contact and thank-you template text`.

Advisory size: 2 files, under 8 turns.

## 7. Commands

```bash
akrogon run-check --name 'u3-design' -- bun test --test-name-pattern 'form-silence|rule block equals' ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts
```

Expect exit 0; cite the `check u3-design: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold and the commit exists. Report the commit id and paste the `check` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
