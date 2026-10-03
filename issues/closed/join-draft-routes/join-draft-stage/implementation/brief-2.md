# Brief 2: join-draft-stage U2 — SKILL.md join_stage doc

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/join-draft-stage-u2`

## 1. Goal

Document the new bring_up handoff input `join_stage` in the skill's authoring surface. Plan decision D7. One file, two edits.

## 2. Numbered acceptance criteria

- AC1: SKILL.md frontmatter `inputs.optional` gains a `join_stage` entry beside `offer_slug`: `type: enum`, `values: [draft]`, description stating it is bring_up-only, valid only on a join handoff with `offer_slug` whose project config has `worker.runtime: emdash`, and that in the draft stage each joining offer route must answer exactly 404 while other join-set routes keep their rules.
- AC2: the `## Join Mode` paragraph (~line 206) gains one sentence stating the same rule and that bring-up evidence records `join_stage` when set.
- AC3: `bun run contracts:verify` passes (frontmatter is validated by contract checks).

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — inputs frontmatter :95-148 (`offer_slug` row :145-147), `## Join Mode` :206.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/dev-cf-workers-deploy/SKILL.md`. Must land first: nothing. Shared resources: none.

Interfaces: none — prose and manifest key only. Match the existing entry style exactly (indentation under `optional:`, key ordering `key`, `type`, `values`, `description`).

## 5. Do-not, reasons and exceptions

- Do not edit `subroutines/phases/bring-up.md`, `kit/quickref.md` or any other file — they carry no bring_up optional-input list, so no claim goes stale.
- Do not mention add-offer, preview compare, or the consumer leaf — scope is the deploy skill's input contract only.
- Do not restructure or reword adjacent text — keep the diff to one frontmatter entry plus one prose sentence.
- If the frontmatter shape makes an `enum` row impossible (e.g. optional keys must not declare `values`), return a mismatch with the evidence — do not invent a different field shape. The exception is a revised brief from A.
- Reasons restated: scope is one documented surface; unlisted docs stay untouched; a mismatch is the only sanctioned scope change.

## 6. Ordered steps

1. Read SKILL.md frontmatter and the Join Mode paragraph.
2. Add the `join_stage` optional entry after `offer_slug` (AC1).
3. Add the Join Mode sentence (AC2).
4. Run the commands below; commit the file with `join-draft-stage: document join_stage handoff input`; return the report.

Advisory size: 1 file, under 10 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7be93fcc01e10d10577fb37c3fcd437803f92866`.

## 8. Done-when, evidence and report

Done when: both edits land, commands pass, commit exists. Paste command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
