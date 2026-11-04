# Worker brief 3: review lane, quickref rule, batch step, prep rule

Worktree: `/home/ivan/.akrogon/worktrees/framework/writer-part-lists-u3` (detached at leaf HEAD; run `bun install --frozen-lockfile --backend=copyfile` before tests)

## 1. Goal

Plan decisions D4–D6 (criteria 3, 4, 5). The review lane drops the missing-part restore sentence; the shared writing brief gains the one client-link placement rule; the batch page-unit step places the sentinel by that rule and drops the dead per-site.md pointer; prep states required_facts are facts, never stock wording.

## 2. Acceptance criteria

1. `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` Input "Page job": the sentence "A `required_sections` entry the body lacks is a brief miss: restore it as its own section." is gone. The line instead points the reviewer at the page-kind template's duties and the brief's `direction.section_intents` (that literal string must appear; `required_sections` must not).
2. `.claude/skills/write-satellite-content/kit/quickref.md` `## Writing brief`: add exactly one bullet stating that the client link never sits in a paragraph where the publisher describes itself or its method, and that copy never presents the client as the one provider the site reads or recommends (design Q2·2a wording). Words "describes itself" and "one provider" must appear. Nothing else in the file changes.
3. `.claude/skills/write-satellite-batch/SKILL.md` page-unit step (the sentence ending "at the injected subroutine's host spot"): becomes "where the writing brief's client-link rule allows" — the string "client-link rule" must appear, "host spot" and "per-site.md" must not. The clause "When the injected subroutine says the kind never hosts a body link, record a refusal in the evidence draft instead of omitting silently" stays; its dead tail "matching the `write-satellite-content` per-site rule (subroutines/phases/per-site.md step 3)" is dropped or reworded without that path. Nothing else in the file changes.
4. `.claude/skills/write-satellite-content/subroutines/phases/prep.md` Editorial direction paragraph: add that `required_facts` are facts the site must carry, stated where relevant, never stock wording and never an instruction to repeat a disclosure on every page; an operator-required scope fact stays a required fact (design Q3·3a). Strings matching `/never stock wording/i` and `/never an instruction to repeat/i` must appear.

## 3. Read-first

- The four owned files.
- `.claude/skills/write-satellite-content/test/direction-instructions.test.ts` describe block "the review lane, writing brief, batch step and prep carry the new rules" — the committed assertions your edits must satisfy.
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Owned: the 4 files. Nothing else.
- No prerequisite units; disjoint paths; no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not add a second statement of the client-link rule anywhere — the criterion says "states once" and the quickref is its one home.
- Do not add a new check, detector or validation step for the rule — design rejected the classifier; the rule is instruction text only.
- Do not reword unrelated sentences in the four files; minimal diff.
- Do not write or edit tests; a red or wrong planned test returns a mismatch.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from A.

Restating: the criteria pin exact wording classes and forbid the check this leaf chose not to add; deviations need a revised brief.

## 6. Ordered steps

1. Read the four files plus the test block. (Advisory: ~4 files, under 20 turns.)
2. Edit per section 2.
3. Run the targeted command; the four tests in that describe must be green (the `page-kind-*.md` failures belong to unit 1 and are not yours).
4. Commit one commit on the detached HEAD.

## 7. Commands

```bash
bun test --isolate -t 'review lane' ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts
```

(`-t` matches describe text too, so this runs the four new-rules tests; confirm 4 pass / ~20 filtered out.)

## 8. Done-when, evidence and report

The four tests pass; grep confirms "host spot" and "per-site.md" gone from SKILL.md; one commit. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
