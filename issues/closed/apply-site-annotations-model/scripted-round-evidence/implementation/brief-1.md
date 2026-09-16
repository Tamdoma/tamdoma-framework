# Brief 1: scripted-rounds subsection in apply-site-annotations.md

## 1. Goal

Document, inside the existing round contract of `apply-site-annotations.md`, how a scripted global fact correction and an image replacement are recorded and verified. Plan decisions D1–D5. No new manifest shape, no new entry or round fields.

## 2. Acceptance criteria

1. The file gains a `### Scripted rounds` subsection at the end of Step 5, immediately before `## Return` (currently line 81).
2. It contains two worked JSON entry examples using only existing fields:
   - a global content correction: `disposition: "applied_content"` with `applied_text` and `edit_evidence` (`paths`, `present`, `absent`);
   - an image replacement: `disposition: "applied_design"` with `edit_evidence` carrying the old and new `src` literals as `absent`/`present` on the owning file.
3. `grep -c "edit_evidence"` on the file increases from 4; no new top-level key appears in the JSON examples (allowed keys: `id`, `fingerprint`, `disposition`, `applied_text`, `edit_evidence` → `paths`, `present`, `absent`).
4. The prose states all of: a script may produce the round when the producer appends it atomically (temp file plus rename); `absent` literals are captured before mutation; the build gate passes before append; `touched_files` stays bounded to the Astro root; files outside the Astro root are outside the round and are named as such.
5. The prose states verifier semantics: each `present` literal must occur in at least one listed path, each `absent` literal in none — and the consequence that `paths` enumerates every source file the script rewrote for that literal, not a sample.

## 3. Read-first

- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md` — the file under edit; match its prose voice and JSON example style (:61-73).
- `integrations/lens/closure-proof.ts` — `EditEvidence` (:37-41), `verifyEditEvidence` (:396-405) for the semantics being documented.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`. Insert one `### Scripted rounds` subsection between the paragraph ending "...belong to the deploy and connector skills." (:79) and `## Return` (:81). Manifest shape unchanged: `EditEvidence { paths: string[], present: string[], absent: string[] }`.

## 5. Do-not, reasons and exceptions

- Do not add fields, change dispositions, or alter Steps 1–5 wording — the design forecloses a new round model; the change is documentation only.
- Do not use a `present` literal that contains an `absent` literal in either example — parse refuses it (substring rule, :77).
- Do not name files outside the Astro root as covered — the design excludes them; the subsection names them as outside the round.
- Do not edit any other file. A conflict with the plan is a mismatch returned with evidence, not a scope change; the exception is a revised brief from B.

Restated: documentation only, no new fields, no subsumed literals, no other files; conflicts return as mismatches.

## 6. Ordered steps

1. Read the file end to end; note the existing entry JSON style (criteria 2, 3).
2. Write the subsection covering criteria 2, 4, 5. Suggested literals: content correction `"Founded in 2012"` → `"Founded in 2009"` across three source owners; image swap `src="/images/hero-v1.jpg"` → `src="/images/hero-v2.jpg"` on one owner. Any equally concrete literals are fine.
3. Verify: `grep -c "edit_evidence"` > 4 and the JSON blocks contain only allowed keys (criterion 3).

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=d6e72a03015913ca91dd87ffcc5e7f7af1b064ac`, plus the grep check in step 3.

## 8. Done-when, evidence and report

Subsection present with both examples and all statements; grep count increased; commands exit 0. Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
