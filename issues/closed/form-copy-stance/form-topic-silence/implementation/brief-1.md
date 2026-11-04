# Brief 1 — U1: stop emitting `contact_form_fact` (plan D1)

## 1. Goal

`prepare-briefs.ts` stops writing `contact_form_fact` into contact briefs. Implements plan decision D1 for leaf criterion 1.

## 2. Numbered acceptance criteria

1. `briefJson` in `prepare-briefs.ts` contains no `contact_form_fact` spread or literal; no other emission site exists.
2. `page-brief.schema.json` is byte-identical to HEAD — the key stays optional (do not touch it).
3. The planned test passes green: `bun test --test-name-pattern 'contact_form_fact' ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` exits 0.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — find the `briefJson` object literal; near it is the block:
  ```ts
  ...(fields.page_kind === 'contact'
    ? { contact_form_fact: 'The page renders a contact form whose messages are not delivered.' }
    : {}),
  ```
  (the neighboring `contact_pair` spread stays).
- Pattern to copy: the adjacent conditional spreads — removing the whole `...(cond ? {...} : {})` block is the existing idiom's inverse; leave no residue.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Edit only `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`: delete the three-line `contact_form_fact` spread above and any now-unused reference. Expected diff: a handful of deleted lines, nothing added.
- Confirm `contact_form_fact` no longer appears in the file (`grep`).
- You own only that one path. No prerequisite units, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit `page-brief.schema.json` — the optional key must stay so stored briefs validate; that is criterion 1's other half.
- Do not edit any test file — tests are locked; a red or wrong planned test returns a mismatch, never a fix.
- Do not delete the `contact_pair` spread or any sibling field — only `contact_form_fact` is retired.
- Do not add comments, docstrings or a removal note — the diff is deletion only.
- If you believe the spread removal leaves a dangling reference or a wider change is needed, return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing that change.

Reasons restated: the schema key stays for backward compatibility of stored/repair briefs; tests are A-owned and already written; the diff is a pure removal. Exceptions: only an A-issued revised brief.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree (node_modules is not committed).
2. Read the `briefJson` region of `prepare-briefs.ts`; delete the `contact_form_fact` spread; grep the file for `contact_form_fact` → zero hits (the `contact_pair` spread and `fields.page_kind === 'contact'` neighbor stay).
3. Run the targeted test (section 7) through `akrogon run-check`.
4. Commit with message `fix(form-topic-silence): stop emitting contact_form_fact in briefs`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Install first (step 1), then:

```bash
akrogon run-check --name 'u1-prep' -- bun test --test-name-pattern 'contact_form_fact' ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
```

Expect exit 0; cite the printed `check u1-prep: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Done when criteria 1-3 hold and the commit exists on the worktree's detached HEAD. Report the commit id and paste the `check` line; a short log excerpt is fine via `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
