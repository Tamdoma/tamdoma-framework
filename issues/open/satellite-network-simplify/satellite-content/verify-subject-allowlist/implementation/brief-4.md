# Brief-4: gate end-to-end subject tests (U4)

## 1. Goal

Implement plan D6b: end-to-end gate tests proving a page naming its own title subject passes while foreign and sibling subjects still fail. Prerequisites: brief-1 (U1) and brief-3 (U3) landed — the builder and the verify change exist at the lane HEAD this worktree was created from. Plan D6b, AC1/AC2.

## 2. Numbered acceptance criteria

1. Run-18 shape passes: a page whose prep brief carries a Title Case `title` (e.g. `Custom Shower Systems And Body Sprays`) and whose paragraph-1 names that subject verifies with repairs `[]` (no `unknown_proper_noun`).
2. A name absent from the page's allowlist still fails: the same page with an extra foreign Title Case name (e.g. `Copper Canyon Fixtures`) in the body yields one repair containing `unknown_proper_noun`.
3. Sibling isolation: page A titled `Alpha Plumbing Services` naming it passes; page B with an unrelated title naming `Alpha Plumbing Services` in its body fails with `unknown_proper_noun`, and page A stays clean.
4. Every new test fails-first against the pre-fix gate: run each new test with the per-page builder call temporarily reverted to `site.allowlist` (or `git stash` the U3 commit in a scratch copy — do not commit the revert) and paste the failing output; then restore and show green. All pre-existing `verify-network.test.ts` tests pass unmodified.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/verify-network.test.ts`: the `D10.1` footer-placement passing test (copy its repo scaffolding: footer `writeLinkPlan` so no authored client link is required, `writePage`+`writeBrief`+`writeEvidence`+`writeWeaveManifest`, `writeGateHandoff`, `runVerify`, `readRepairs`) and `writeBriefWith` (it accepts a `title` override — use it; plain `writeBrief` fixes `title: slug`).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`: `checkPage` per-page allowlist from U3 (read only; do not modify).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/test/verify-network.test.ts` only (append new tests; do not modify existing ones).
- Bodies must dodge unrelated findings: no digits (unsourced numbers), no banned tokens (e.g. avoid the word `realm`), no markdown links beyond what the harness needs, footer placement for all sites, and no stray Title Case runs — sentence starts like `Our Custom ...` are safe only after the allowlist strips the full subject, so keep surrounding words lowercase-safe (single capitals are fine; two consecutive capitalized words outside the subject would flag).
- Consumed output: U1 builder + U3 verify change (present at this worktree's base commit).
- No shared test resource.

## 5. Do-not, reasons and exceptions

- Do not touch scripts, existing tests, or any other file: scripts are U1-U3's, other suites are U5's lane. Exception: a revised brief from B.
- Do not weaken an existing test or fixture to make a new test pass: a conflict is a mismatch with evidence. Exception: a revised brief from B.
- Do not change scope or an interface on a conflict; return a mismatch with evidence to the plan author instead. Exception: a revised brief from B authorizing that change.
- Restated: append-only new tests in one file; every exclusion lifts only on a revised brief from B.

## 6. Ordered steps

1. Derive the three tests from criteria 1-3 and append them (criteria 1-3).
2. Show fail-first per criterion 4 (temporary revert, paste failure, restore).
3. Run the full file: all green, pre-existing tests untouched and passing (criterion 4).
4. Commit only `verify-network.test.ts`.

Advisory size: 1 file, under 8 turns.

## 7. Commands

```bash
bun install
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
AKROGON_BASE=67f9c6f64ecdaa0ff577e7197f82fee6f063df53 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

`bun test` paths need the `./` prefix; a bare path matches zero tests and reports green.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted command output (including the fail-first failure) and the commit ID. No end-to-end artifact. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
