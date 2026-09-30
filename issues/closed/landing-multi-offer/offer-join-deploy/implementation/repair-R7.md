# Repair R7: scoped font-note checker support (B-F3)

## 1. Goal

Implement the scoped font-note reader the font-setup doc already promises: offer runs verify against `src/offers/<slug>/font-delivery.json`. Unbound behavior stays identical.

## 2. Numbered acceptance criteria

1. `checkFontDeliveryEvidence` in `scripts/lib/architecture/css-checks.js` accepts an optional offer scope (e.g., second parameter `{ offerSlug }`); when given, it reads `src/offers/<slug>/font-delivery.json` instead of the project-root note. Note validation, dist scan, and declared-to-covered matching logic otherwise unchanged.
2. `scripts/verify-astro-architecture.js` accepts `--offer-slug <slug>` and threads it to both `checkFontDeliveryEvidence` call sites (preflight ~line 211 and check 21 ~line 789). Without the flag, both calls behave exactly as today.
3. The reviewer's repro now passes: a project with only `src/offers/offer-b/font-delivery.json` plus built HTML verifies with the flag; without the flag the root note is still required (existing missing-note failure preserved).
4. Every existing test covering these checkers stays green (no weakened assertions).
5. New tests prove: scoped note resolves and verifies; missing scoped note fails naming the scoped path; unbound run ignores a scoped note and still requires the root note.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` (`checkFontDeliveryEvidence`, one-directional declared-to-covered matching)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (both call sites, arg parsing)
- `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md` Offer-Scoped Font Delivery + Verification (the promised behavior)
- `package.json` scripts + test dirs referencing `verify-astro-architecture` (find the existing tests first)

## 4. Change list and needed interfaces

Prerequisites: none. Wave 2.
Owns: `css-checks.js`, `verify-astro-architecture.js`, and their existing test files (identify via grep for `verify-astro-architecture`/`checkFontDeliveryEvidence`/`font-delivery` under `.claude/skills/dev-build-astro/test/` and `scripts/`). If the test surface spans other files, return a mismatch naming them instead of editing blindly.
Consumes: nothing. Produces: scoped verification the font-setup doc already requires.

Interface: `checkFontDeliveryEvidence(projectPath, options?: { offerSlug?: string })`; CLI `--offer-slug <slug>`.

## 5. Do-not, reasons and exceptions

- Do not change unbound behavior in any observable way (same note path, same messages, same exit codes). Reason: shared checkers serve all flows. Exception: none.
- Do not touch the font-setup doc or any other procedure; the doc is already correct. Reason: scope. Exception: none.
- Do not weaken existing tests to fit. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Locate existing checker tests for criterion 4; run them green before editing.
2. `css-checks.js` for criterion 1: optional scope, scoped note path; reproduce the reviewer's Missing-note case red first.
3. `verify-astro-architecture.js` for criterion 2: flag parsing + both call sites.
4. New tests for criteria 3 and 5: scoped pass, scoped missing, unbound-ignores-scoped.
5. Run the checker suites plus section 7 command.

Advisory size: about 4 files and under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
