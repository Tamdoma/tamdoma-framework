# Brief U3: chrome peer-uniqueness docs

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-peer-dedupe-u3

## 1. Goal

State the peer-uniqueness rule in the chrome instruction (plan D5, A4) and the field-scoped repeat resolution in the chrome repair doc (plan D4, A3).

## 2. Numbered acceptance criteria

- C1: `subroutines/shared/chrome-copy-instruction.md` gains one bullet stating that no string of 4 or more words may repeat across any site pair, with short conventional labels under 4 words exempt. Verified by grep.
- C2: `subroutines/targeted/repair-chrome.md` gains one item-resolution entry for `chrome_copy_repeat` findings: rewrite only the brief's `colliding_fields`, leave every other field byte-identical, and make each new string normalize-distinct from the brief's `peer_strings`. It points at the instruction file for the rule without restating it. Verified by grep.
- C3: No other file changes. Verified by `git status --short` showing only the two owned files.

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` (full file; note its "single source" header and bullet style)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` (full file; note the `## Item resolutions` bullet style and the closing pointer to the instruction file)
- This skill folder's `ponytail.md` (at /home/ivan/.pi/agent/skills/implement-issue/ponytail.md)

Open the reference index only for a gap in this list.

## 4. Change list and needed interfaces

Files (all under `.claude/skills/write-satellite-content/`):

- `subroutines/shared/chrome-copy-instruction.md`: add one bullet after the `strapline` bullet: peer-uniqueness rule for 4+ word strings across site pairs, short conventional labels exempt. Keep the file's plain bullet voice; do not touch the file-shape block or contract paragraph.
- `subroutines/targeted/repair-chrome.md`: add one bullet under `## Item resolutions` for the repeat case, naming `colliding_fields` and `peer_strings` from the repair brief and the only-listed-fields plus byte-identical-rest requirement.

Needed interfaces: none (prose only). The `colliding_fields` / `peer_strings` brief fields are defined by plan D4 and implemented by U2; this brief uses those exact names.

Chunks that must land first: none. Paths this unit owns: the two files above. Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `prep.md`, the parent `SKILL.md`, or any code or test file. Reason: prep already defers to the instruction; code and tests belong to U1/U2. Exception: none, return a mismatch with evidence instead.
- Do not restate the uniqueness rule inside `repair-chrome.md` beyond naming which brief fields drive the rewrite. Reason: the instruction file is the single source. Exception: none.
- Do not reword surrounding bullets. Reason: minimal diff. Exception: none.
- Restated: stay in the two owned files because other surfaces belong elsewhere; keep the rule in one place because single-source is the file's contract; leave neighbors alone because diff size matters; any conflict is a mismatch return, changeable only by a revised brief from B.

## 6. Ordered steps

1. Read the two doc files plus `ponytail.md` (no criterion; grounding).
2. Add the instruction bullet (C1) and verify with `grep -n "4 or more words"` on the file.
3. Add the repair-chrome bullet (C2) and verify with `grep -n "colliding_fields"` on the file.
4. Verify C3 with `git status --short`, then run section 7 commands.

Advisory size: 2 files, under 6 turns. Trivial prose: no test file needed; the greps are the check.

## 7. Commands

Run from the worktree root after `bun install`:

- Changed-test command: `AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`
- Targeted doc checks: `grep -n "4 or more words" ./.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` and `grep -n "colliding_fields" ./.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md`

B runs the full suite separately; do not substitute or expand these.

## 8. Done-when, evidence and report

Done when C1-C3 hold with greps and the section 7 command pasted. Report the commit ID, pasted command results, and the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
