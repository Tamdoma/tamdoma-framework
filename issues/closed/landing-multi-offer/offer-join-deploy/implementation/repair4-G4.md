# Repair4 G4: nesting-aware script masker (B-F12 continued)

## 1. Goal

Make the script-text masker handle nested template literals so content inside `${}` holes (and nested templates) can never match loader/module patterns, while real references inside holes still do.

## 2. Numbered acceptance criteria

1. The masker is nesting-aware: backtick templates recurse into `${}` holes as code with brace-depth tracking; strings, comments, and nested templates inside holes are masked; keywords inside nested content never match; a real loader call inside a hole (e.g., `` `url: ${fetch("/x")}` ``) still yields its span.
2. B's repro now fails correctly: live script `` document.querySelector("h1").textContent=`Hello ${`import "Alice"`}`;fetch("Alice") `` with file `Alice` (`{}` bytes) vs candidate with `Bob`/`Bob` and no declared additions produces `pass:false` with an html diff (the `fetch` args normalize equal; the content differs).
3. New fixture `27-nested-template` encodes criterion 2 (mode compare, expect `pass:false`), mirroring fixture 22's layout.
4. Unterminated strings/comments/templates run to a safe end without hanging or crashing (newline end for single/double quotes, EOF otherwise).
5. All 26 existing fixture verdicts plus the full `deploy-core.test.ts` file stay green. Regex literals containing comment openers may over-mask (documented: fails safe, missed refs fail, never pass).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`maskScriptText`, `scriptRefSpans`, `stringLiteralAt`, call/module patterns)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/22-script-content-value/` (layout to mirror for 27)
- Leaf `plan.md` check-fix notes round 5 (binding rules copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Single wave.
Owns: `scripts/libraries/unchanged-output.ts` (masker only; patterns and substitution logic unchanged), `test/fixtures/unchanged-output/27-nested-template/`. No other file.
Consumes: nothing. Produces: no interface change (same exports and `compareSites` signature).

Design notes: masking stays length-preserving (spaces, newlines kept); only the masker's quote/template/comment state machine changes. A `"`/`'` inside a masked region must never open a span; a keyword inside a `${}` hole is code and must match.

## 5. Do-not, reasons and exceptions

- Do not change patterns, substitution, form keys, sitemap logic, or any other file. Reason: scope; B confirmed the rest. Exception: none.
- Do not weaken any existing fixture verdict or test. Reason: criteria must not weaken. Exception: none.
- Do not add spelling heuristics or method lists. Reason: explicitly rejected in prior rounds. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Masker for criterion 1: nesting-aware states; prove B's repro red on unfixed code first (stash the lib change: gate wrongly passes; restore).
2. Fixture 27 for criteria 2-3 following the 22 layout (`expect.json`, `offers.yaml`, `live/dist`, `candidate/dist`).
3. Criterion 4: unit-probe unterminated inputs directly (no hang, sane spans).
4. Full gate runner, full `deploy-core.test.ts`, and section 7 command for criterion 5.

Advisory size: about 2 files plus one fixture and under 16 turns.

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
