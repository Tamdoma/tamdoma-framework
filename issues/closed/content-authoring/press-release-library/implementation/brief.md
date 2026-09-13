# Implementation brief: press-release-library

## 1. Goal

Give the press-release playbook a home as a library under `write-content`, per plan decisions D1–D6. The library references `humanizer-contract` and `digital-pr-angles` instead of duplicating them; `SKILL.md` names it for press-release units; no new skill or subroutine is created.

## 2. Acceptance criteria

1. `.claude/skills/write-content/libraries/press-release/INDEX.md` exists and holds the playbook: failure modes, Rule Zero, Steps 1–7.
2. The playbook references `../../_shared/libraries/humanizer-contract/INDEX.md` and `../../_shared/libraries/digital-pr-angles/` by path for AI-tell patterns and angle methodology; it does not restate their rule lists.
3. `write-content/SKILL.md` names `libraries/press-release/INDEX.md` for press-release units in frontmatter (`libraries.optional`) and in the body (Step 2 library list).
4. `bun run hooks:verify-libraries` and `bun run contracts:verify` pass.

## 3. Read-first list

- `issues/open/content-authoring/press-release-library/plan.md` — binding decisions D1–D6.
- `issues/chart/website-run-defects/INTAKE.md` lines 602–754 — the playbook source text to port.
- `.claude/skills/write-content/SKILL.md` — frontmatter `libraries:` block (~line 130) and Step 2 "Load Kit Context" (~line 300).
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — rule IDs to cite.
- `.claude/skills/_shared/libraries/digital-pr-angles/SKILL.md` and `INDEX.md` — what the angle library covers.
- `.claude/skills/_shared/libraries/formspark/INDEX.md` — pattern to copy: single-file library directory.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- NEW `.claude/skills/write-content/libraries/press-release/INDEX.md` — the ported playbook.
- EDIT `.claude/skills/write-content/SKILL.md` — two small additions (see steps).
- `libraries.optional` is an array of path strings relative to the skill folder (schema: `.claude/schemas/skill.schema.yaml` libraries block). It is ignored by `scan-context-loading.ts` and `contracts-verify.ts`; do not touch `libraries.required` or `context_loading`.

## 5. Do-not, reasons and exceptions

- Do NOT add the library to `libraries.required` or any `context_loading` target — `scan-context-loading.ts` fails a required entry with no target reference (`library-inventory-orphan`), and no press-release subroutine exists to target.
- Do NOT create a subroutine, route, unit_type, or new skill — foreclosed by the locked design.
- Do NOT copy the humanizer AI-tell lists or the digital-pr-angles scoring/kill-rule content into the playbook — the done-criterion requires referencing, not duplicating.
- Do NOT edit `INTAKE.md`, the shared libraries, or any other file.
- If a requirement here conflicts with actual file contents or scale, return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

## 6. Ordered steps

1. Write `.claude/skills/write-content/libraries/press-release/INDEX.md`. Port INTAKE.md lines 602–754 (the `# Press Release Playbook — Local Business` document) with these edits:
   - Keep verbatim: title/intro, failure modes, Rule Zero, Step 1 (client footprint anchoring), Step 3 (hard numbers), Step 4 (journalist structure), Step 6 (verification pass), Step 7 (report honestly).
   - Step 2 (news peg): keep the seven newsworthiness factors, the external-event search, and the tension requirement; add a pointer that angle scoring, kill rules, and journalist triggers live in `../../_shared/libraries/digital-pr-angles/` (angle-library §4/§6, proof-ledger source hierarchy).
   - Step 5 (humanize): keep the rewrite loop, don't-over-edit guidance, press-release format exceptions, and the final dash scan; replace the four AI-tell pattern lists with a pointer to `../../_shared/libraries/humanizer-contract/INDEX.md` rule IDs (chatbot-artifacts, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells, filler-substitutions, voice-and-rhythm) — the press-release-specific overrides stay.
   - Add a short header noting this is the home of the playbook and that the two shared libraries are authoritative for their domains.
   - Criterion: 1, 2.
2. Edit `.claude/skills/write-content/SKILL.md`:
   - In frontmatter under `libraries:`, after the `required:` list, add `  optional:` then `    - libraries/press-release/INDEX.md`.
   - In Step 2 "Load Kit Context", after the three required-library bullets, add one bullet: press-release units also load `libraries/press-release/INDEX.md`.
   - Criterion: 3.
3. Run the commands in section 7. Criterion: 4.

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d`.

Also run `bun run hooks:verify-libraries` — it is the contract check covering `libraries:` frontmatter.

## 8. Done-when, evidence and report

All four acceptance criteria verified with pasted command output. The library file exists, both references are present in it, SKILL.md names it twice, and the three checks pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
