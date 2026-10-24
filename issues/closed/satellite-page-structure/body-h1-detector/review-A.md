# Review A: body-h1-detector

Initial review, blind (peer review not read). Base `a66a2ff9ec711419565eec9f9e3231fe7c995a12`, reviewed head `c9cca7442f625eedd8389541ee99ddbc44eb2198` (two commits: test-first red, then module).

## Scope

Diff = 2 new files, 93 insertions: `.claude/shared/satellite-markdown/body-h1.ts` and `.claude/skills/dev-render-satellite/test/body-h1.test.ts`. Matches the plan's owned surface exactly; design exclusions honored (no renderer or writer edits).

## Judgment

- Interface matches the locked design verbatim: `SATELLITE_MARKDOWN_OPTIONS = { html: false, linkify: false } as const`, `BodyH1`, `findBodyH1s(markdown: string): BodyH1[]`.
- Token rule correct: flat scan for `heading_open`/`tag === "h1"`, `line = map[0] + 1` (1-based, body-relative), `text` from the following inline token. Verified live at planning that list- and blockquote-nested h1s surface as top-level `heading_open` tokens carrying `map`; `heading_close` always follows the inline, so `tokens[index + 1]` cannot be undefined. `map!` trusts the upstream invariant (block tokens always carry `map`) per code rules.
- Criterion 1: positive cases (ATX, setext, list, blockquote) with exact `{line, text}` and negatives (fenced, indented code, h2+, headless) all assert the criterion's stated scenarios. Green on reviewed head: `check body-h1-criteria: 0` → `implementation/check-body-h1-criteria-1792617865076-2921138.log`.
- Criterion 2: the test reads the module source and asserts the import specifier list is exactly `["markdown-it"]` plus a forbidden-API scan — the criterion's stated proof. Green in the same log.
- No documented behavior changed; no doc page describes this new module (plan D5 confirmed: nothing enumerates `.claude/shared/` members).
- No AREA.md in the diff. `Test-Change` trailers: none required — the only test-matched path is a new file. `akrogon verify` receipt: `verify cheap: 0` → `implementation/check-cheap-1792617897240-2921228.log`, `verify leaf c9cca7442: green`. Report matches the diff and cites real logs.

## Nits

- N1: the criterion-2 import scan matches only `import ... from` forms and the forbidden-API regex misses `export { statSync } from "node:fs"`-style re-exports without `readFile`/`spawn` in the name. A future edit adding such a re-export would evade both checks. Deferred: today's module is correct, the criterion's stated proof (reading the module's import list) is demonstrated for the forms present, and no realistic change demands the wider regex now. Promotes to a Fix if an `export ... from` line is ever added to the module.

## Fixes

None.

## Verdict

nits
