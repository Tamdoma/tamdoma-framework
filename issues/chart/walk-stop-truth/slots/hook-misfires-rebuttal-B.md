# hook-misfires rebuttal, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`.

## Q1

- R1, missing pitfall, filed as C's unasked question. It decides the form.
  - Three skills act at this gate, all `context: fork`: `admin-satellite-approve`, `admin-satellite-reject` and `admin-satellite-discard` (each `SKILL.md` frontmatter, `context: fork`, `user-invocable: true`).
  - The reject script resolves the same gate: `skills/admin-satellite-reject/scripts/resolve-gate.ts:44` and `:137` stop it, `:49-55` approves it on a partial reject.
  - `user-phase-gate.ts:53-58` blocks all three. A name match on `approval_skill` admits one. The next report is the reject at the same gate (past mistake 3).
  - Change: move this to pitfalls. The admit form needs a list of gate skills per phase, a new blueprint field.
- R2, the form I would build: script only.
  - It covers approve and reject with no list: the main session runs the owner's script after an operator prompt, as at every other gate.
  - A user phase keeps one rule with no exception, and no fork resolves a gate.
  - Under the admit form, three paid Opus forks each run one script.
  - Probe: does a typed `/admin-satellite-approve` pass the Skill pretool hook. If not, the skills stay as operator-typed doors. If so, the operator's typed call is blocked today too, and the skills are deleted. Neither answer needs an exemption in the hook.
- R3, A's stamp placement is wrong (merge line "(A) in `resolve-gate.ts` and the reject script's resolve").
  - Per-caller placement made this defect. Commit `1c28106cfc` put the check in `approve-checkpoint.ts:42` and left `skills/admin-satellite-approve/scripts/resolve-gate.ts:209-214` without it.
  - The `owner` string is not a guard. The reject script passes `owner: 'admin-satellite-approve'` (`:52`), so a grep of owners is a list the next caller escapes.
  - Change: keep only the (B,C) form, with `stampedGate` required in the type.
- R4, C's extra admission condition (gate `awaiting_user` with a stamp, checked in the hook) is a second home for the stamp fact, against signpost 1a. If the admit form wins, the hook compares the name only and the transition holds the stamp.

## Q2

- R5, A's proof claim is too wide. Only the leading-slash form needs a workspace fixture.
  - I ran the relative form with no fixture. `website/src/pages/[...home].astro` reached the `..` test, and `website/.env` returned null. `isRelative` admits it (`hooks/infrastructure/path-security.ts:89`).
  - Change: the criterion proves both forms. #836 reported the leading-slash form, so that case uses the fixture.
- R6, the sensitive-pattern fix belongs in the leaf.
  - Same function, same test file, same class.
  - `website/.env` passing is a safety guard that fails open. Signpost 4a keeps exactly that guard. This part is not optional.
  - `credentials` and `secrets`: make `secrets` a directory segment and `credentials` a file name starting with `credentials.`, or delete both and record it.
- R7, the blueprint-name fix does not belong in the leaf. Record only.
  - `hooks/infrastructure/blueprint-resolution.ts:356` reads framework-owned blueprint paths. No naming rule there produces `..`, and a false hit returns a mismatch that no report shows.
