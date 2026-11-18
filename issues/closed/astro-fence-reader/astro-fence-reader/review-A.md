# Review A: astro-fence-reader

Base `def6a2465a33cdb69451fb8209fbc2a269073b07`, reviewed head `4f9cde78f` (code-identical with `207814ba15`, the head `akrogon verify` ran green on).

## Scope

Diff is exactly the plan: `splitFrontmatter` rewritten as the D1 fence-line scan, `frontmatterPrerendered` and `extractRenderOrder` switched to it with the two requires, plus the planned tests, fixtures, `SELF_TEST_CASES` rows and the `package.json` script line. Sixteen files, 178 insertions, 8 deletions. Nothing outside the plan's owned surface; `dev-build-emdash` untouched; no `AREA.md` in the diff.

## Trace of the new splitter against the old contract

Verified each input class at the live boundary (`node -e` on the worktree file) against the old regex's results computed by hand:

- Normal block, inline `---` in a string, `---` trailing spaces, `----`/`---x` lines, CRLF, blank lines inside frontmatter, `---` line inside a template literal (excluded case, still splits): byte-identical `{frontmatter, body}` or better.
- EOF closing fence and empty block: newly accepted, as designed.
- No fence and unclosed fence: `{frontmatter:'', body:source}` no-throw, identical to today.
- Caller traces: `frontmatterPrerendered` keeps `code=''` for `.astro` no-match (old `end<0` default); `.ts` files bypassed identically; `extractRenderOrder` no-fence path identical; all four unguarded destructure callers (`structure-checks`, `css-checks`, `generate-status-pages`, the two new call sites) keep the same return shape. `checkPageImports`/`checkTailwindLayers` show no verdict change on any shape the new contract alters.

Docs: `post-build-gate.md` and `astro-syntax-quickref.md` mention frontmatter only as usage, not the split mechanics — no documented behavior changed; nothing stale.

## Evidence

- `akrogon verify`: `verify leaf 207814ba15237736ee7dd722b9642fe01c231d0d: green`.
- `check final-c1-fence-string: 0` — the #654 crash now reaches the link checks (`HREF_TARGET_MISSING:/:/gone:no-built-file:/gone`, `HREF_TARGET_UNPROVEN:/locations/[slug]:2:`).
- `check final-c2-fence-eof: 0`, `check final-c34-frontmatter-unit: 0` (6/6), `check final-c5-decoy: 0`.
- `check deliberate-break-c3: 1` — only the two new contract cases red; reverted.
- My own run on `4f9cde78f`: `scan-helpers-frontmatter.test.js` 6 pass 0 fail; the two nit premises below observed live.
- Worker logs `u1-*`, `u2-*`, `u3-*` in `implementation/` consistent with report.md. No grants used; `check-*` count (28) matches the report's runs.

## Findings

No Fix. Two Nits:

- **Nit 1 — leading blank-line retention in `frontmatter`.** Old regex `---\s*\r?\n` folded the newline following the opening fence into the fence, so `---\n\nfm\n---\nbody` yielded `frontmatter:'fm'`; the new opener keeps `\nfm`. Reproduction: `splitFrontmatter('---\n\nfm\n---\nbody').frontmatter === '\nfm'` (observed). Why deferred: every consumer (Babel parse, `findJsonImportsInFrontmatter`, Check-22 import regex, `checkCompositionParity` render order) is whitespace-tolerant; no reachable caller reads the leading byte, so no consequence today. Promotion: a future consumer comparing `frontmatter` for equality or hashing it against a fixture that used to be folded.
- **Nit 2 — `extractRenderOrder` on a doubly-malformed file.** An `.astro` page with an unclosed fence AND an inline `---` (e.g. `---\nconst a = \`x --- y\`;\n<CompA/>\nmore --- more`) used to fall into the `parts.length >= 3` branch and scanned only text after the second `---`; it now scans the whole file per criterion 4's kept no-match. Why deferred: needs two simultaneous pathological shapes, one excluded by the design; on the old code the choice was equally arbitrary, and the new whole-file read is if anything more consistent with the no-match contract. Promotion: a real route file exhibiting that shape where Check 16 must reproduce the old slice.

## Verdict

`nits` — implementation matches every locked design decision, all five done-criteria proven green on the reviewed head, deliberate break shown red and reverted, no test or fixture edit outside the planned set.
