# brief-5: homepage-chain docs (README spine row + index)

Worktree: /home/ivan/.akrogon/worktrees/framework/homepage-chain-recording-u6
Leaf branch base: homepage-chain-recording @ e2297f029

## 1. Goal

Plan D10-D12/U6 (docs half — the runner wiring is a sibling brief): the fixture README spine rows and reference-index entry that describe the homepage-chain additions.

NOTE: this unit overlaps brief-4's file ownership (README.md, reference-index.md, blueprint). To avoid a merge conflict, your unit does the `test/fixture-network/README.md` "Recorded inputs" and "Command inventory" sections ONLY. The blueprint + docs/reference-index.md rows belong to brief-4 — do not touch them.

## 2. Numbered acceptance criteria

1. `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` gains a `## Homepage chain` section (or a clearly-scoped subsection under Recorded inputs) covering:
   - `homepage-chain/seed/` — the two-site pre-design state (control + 00-network + site trees), provenance pointer.
   - `homepage-chain/planted/` — `PLANTED.md` rule + `palette.json`: the deliberate look-alike pair and why.
   - `homepage-chain/recordings/` — written once by the paid capture run; layout `s1-display-copy/`, `s2-network-design-plan/`, `s3-site-1-design/`, `s3-site-2-planted/`, `r4-site-2-repair/`, `s5-review-negative/`, `s5-review-accept/`; do not hand-edit.
   - The capture command: `bun ./.claude/workflow/scripts/record-homepage-chain.ts --grant "<literal>" --keep-root`, one paid run, USD 15 spend bound, the grant bound stated plainly.
   - The five `chain-*` spine step ids in order, with model/recorded vs script/real labels, noting steps skip until `recordings/` exists.
2. A `homepage-chain` row in the README's "Recorded inputs" table naming `homepage-chain/` with a one-line purpose (the two-site paid recording feeding the design/render/variety chain).
3. Wording must match what actually landed: read `seed/PROVENANCE.md` and `planted/PLANTED.md` before writing. No speculation about outputs the paid run has not produced yet — the recordings section describes the contract, not results.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — existing section style.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/PROVENANCE.md`, `planted/PLANTED.md`.
- `.claude/workflow/scripts/record-satellite-write-stage.ts` — the sibling command's usage conventions.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` only.

## 5. Do-not, reasons and exceptions

- Do not edit blueprint, reference-index, or runner files — sibling brief-4 owns them.
- Do not invent session ids, costs, or "observed" outcomes — the run has not happened.
- Keep the section under ~60 lines.

## 6. Ordered steps

1. Read the landed seed/planted docs.
2. Write the README section + table row.
3. Commit.

Advisory: 1 file, under 10 turns.

## 7. Commands

- None required beyond a markdown eyeball; optionally `git --no-pager diff` before commit.

## 8. Done-when, evidence and report

README committed on detached HEAD: `docs(homepage-chain-recording): homepage-chain fixture README section`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
