# Repair3 G3: masked script scan + all-literal loader args (B-F12, B-F16)

## 1. Goal

Stop matching script patterns inside strings/comments (B-F12) and select loader URLs without a method-name list (B-F16). Refines D11 and check-fix notes round 4.

## 2. Numbered acceptance criteria

1. Script call/module patterns run on a masked copy where string literals (single/double/backtick, backslash escapes honored) and line (`//`) and block (`/* */`) comments are blanked length-preserving; string literals extract from the original text at the same offsets (lengths are identical). Template `${}` holes stay masked. A `/` starts a comment only as `//` or `/*`.
2. Every string-literal argument of a loader call is a span: `fetch`, `require`, `open`, `sendBeacon`, `importScripts`, `new URL|WebSocket|EventSource|Worker|SharedWorker|Request`. No method-name list exists anywhere (`HTTP_METHOD_RE` deleted). Method literals never match a loaded URL so they substitute to nothing; the XHR URL is selected by role for any method spelling; `window.open(url, target)` stays correct (URL substituted, target inert).
3. `.src=` takes every string literal up to the statement end (`;` or newline) as spans.
4. New fixture `25-import-in-string` (fail): live script `document.querySelector("h1").textContent='import "Alice"';fetch("Alice")` with file `Alice` containing `{}`; candidate identical with `Bob` and file `Bob` with identical `{}` bytes; no declared additions. Old code passes (wrong); fixed code fails on the content difference.
5. New fixture `26-propfind-rename` (pass): mirrors `24-xhr-open-rename` with `xhr.open("PROPFIND","/old.json")` renamed to `/new.json`, identical `{}` bytes. Old code fails; fixed code passes.
6. All 24 existing fixture verdicts unchanged; `deploy-core.test.ts` gate-wiring block green (auto-discovers 25/26).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts` (`eachTag`, `tagAttrs`, `substitutableSpans`, `cssUrlSpans`, `stringLiteralAt`, `SCRIPT_CALL_RE`, `SCRIPT_MODULE_RE`, `scriptRefSpans`, `loaderUrlLiteral`, `HTTP_METHOD_RE`)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/unchanged-output/22-script-content-value/` and `24-xhr-open-rename/` (patterns to mirror for 25/26)
- Leaf `plan.md` check-fix notes round 4 (binding rules copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Single wave.
Owns: `scripts/libraries/unchanged-output.ts`, `test/fixtures/unchanged-output/`. No other file.
Consumes: nothing. Produces: no interface change (same exports and `compareSites` signature).

Key invariants to preserve: masking preserves string length exactly (quote states, escapes, unterminated strings/comments run to a safe end, newlines preserved as newlines); substitution stays needle-gated (spans only replace loaded-URL occurrences, so over-selected spans are harmless); module-specifier, `_redirect`-key, comment-skipping, and `url(...)` behavior from prior rounds unchanged.

## 5. Do-not, reasons and exceptions

- Do not touch deploy-core, its tests, docs, or other fixtures. Reason: scope. Exception: none.
- Do not weaken any existing fixture verdict. Reason: criteria must not weaken. Exception: none.
- Do not add a method list, URL-shape test, or other spelling heuristic anywhere. Reason: the operator explicitly rejected spelling-dependent selection. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Masker for criterion 1: blank strings/comments length-preserving; patterns match on masked, literals extract from original.
2. All-literal loader args for criterion 2: delete `HTTP_METHOD_RE` and the method test; every literal argument is a span; add `Request`; `.src=` to statement end.
3. Fixtures 25/26 for criteria 4-5: prove red on unfixed code first (stash the lib change, run, restore), then green.
4. Full gate runner plus gate-wiring block for criterion 6; section 7 command.

Advisory size: about 3 files plus fixtures and under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
