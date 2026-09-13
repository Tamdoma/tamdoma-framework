# Repair brief 1: annotation-leak-rules — F1 typographic closer false positive

## 1. Goal

Repair review finding F1 (review-B.md): `html-comment-leak` flags `—>`/`–>` em/en-dash arrows in ordinary prose. The closer must not fire standalone for the typographic form; the opener `<!—`/`<!–` is sufficient and never appears in legitimate copy.

## 2. Numbered acceptance criteria

1. `scanHtml` on text containing `—&gt;` or `–&gt;` (decoded `—>`/`–>`) produces no `html-comment-leak` finding; `<!--`, `-->`, `<!—`, `<!–`, and full spans `<!— x —>` still produce findings.
2. Fail fixture still exits 1 with `html-comment-leak` findings; pass fixture (with a new prose arrow line) exits 0.
3. `markdown-leak-walker.md` and both `verification-gates.json` descriptions state the actual behavior (typographic openers flagged; bare `—>`/`–>` not flagged).
4. `verify-markdown-leak.js --self-test` exits 0 for `dev-build-astro` and `dev-create-pitch`; `bun run hooks:parity && bun run contracts:verify` exit 0.

## 3. Read-first

- `.claude/skills/_shared/libraries/markdown-leak-walker/index.js` (`LEAK_PATTERNS`, `html-comment-leak` entry)
- `.claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/{pass,fail}/dist/index.html`
- `.claude/skills/_shared/libraries/markdown-leak-walker/markdown-leak-walker.md`
- Both `verification-gates.json` (`markdown-leak-dist`, `markdown-leak-dist-pitch` descriptions)
- `issues/open/website-verify-gates/annotation-leak-rules/review-B.md` (F1)

## 4. Change list and needed interfaces

- EDIT `index.js`: replace the `html-comment-leak` pattern with `/<!-{2,}|-{2,}>|<![—–]/g`. Rationale: `<!--` and `-->` stay standalone (never prose); `<!—`/`<!–` openers match standalone (never prose, catches unclosed and mixed-delimiter corruption); bare `—>`/`–>` no longer matches (legitimate arrow). Equivalent tightening acceptable if it satisfies criterion 1 exactly.
- EDIT pass fixture `pass/dist/index.html`: add `<p>Before —&gt; after and –&gt; again.</p>` as regression coverage.
- EDIT `markdown-leak-walker.md`: reword the `html-comment-leak` bullet — ASCII `<!--`/`-->` and typographic openers `<!—`/`<!–` are flagged; bare typographic closers are not (they collide with prose arrows).
- EDIT both `verification-gates.json` descriptions: drop `—>` from the marker list, keep `<!--`, `-->`, `<!—` (add `<!–` if listing both).

Interfaces unchanged: `LEAK_PATTERNS` `[{ name, pattern }]`, global flag, `lastIndex` reset per rule.

## 5. Do-not, reasons and exceptions

- Do not weaken fail-fixture coverage — `&lt;!— citation-nugget —&gt;` must still trip the rule via its opener.
- Do not change lexeme rules, the deny list, gate scripts, or `selfTest()` — out of this repair's scope.
- Do not make the typographic closer match standalone under any form — that reintroduces F1.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B. These exclusions keep the repair to the F1 defect only; the only exception is a revised brief.

## 6. Ordered steps

1. Add the arrow line to the pass fixture (criterion 2). Run `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .claude/skills/dev-build-astro/scripts/fixtures/markdown-leak/pass` — expect exit 1 with `html-comment-leak` (red: reproduces F1).
2. Apply the regex change in `index.js` (criterion 1). Rerun pass — expect exit 0 (green). Run fail — expect exit 1 with `html-comment-leak` still present.
3. Update `markdown-leak-walker.md` and both `verification-gates.json` descriptions (criterion 3).
4. Run both `--self-test` entries and the section-7 command (criterion 4).

Advisory size: 4 files, under 16 turns.

## 7. Commands

```text
AKROGON_BASE=6ede1eae4652d6fe0bb2b01e897bc7af886b00bf
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All four criteria verified with pasted output: the red pass-fixture run (step 1), green pass run, fail run still showing `html-comment-leak`, both self-tests exit 0, section-7 command exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
