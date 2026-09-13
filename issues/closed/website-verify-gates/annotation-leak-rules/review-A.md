# Review A: annotation-leak-rules

Base: 6ede1eae4652d6fe0bb2b01e897bc7af886b00bf
Reviewed head: d37bcfedcfbcb1bf36d6d9d0caffb22ba901e161
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts expected or present.

## Scope checked

Diff vs base: 7 files — new `_shared/constants/authoring-lexeme-denylist.json`, walker `index.js` (+`html-comment-leak` pattern, deny-list load, `LEAK_RULES` concat), `markdown-leak-walker.md` (+2 bullets), fail/pass fixtures, both `verification-gates.json` descriptions. Matches plan D1–D6 and brief change list exactly; no out-of-scope edits. No AREA.md in the reviewed diff — area path check not applicable.

## Verification evidence (all run on reviewed head)

- `bun .claude/skills/dev-build-astro/scripts/verify-markdown-leak.js .../fixtures/markdown-leak/fail` → exit 1, stderr contains `html-comment-leak` (4 hits incl. `<!— citation-nugget —>` em-dash form) and `authoring-lexeme-leak` (3 hits: `Citation Nugget:`, `TODO`, `placeholder`). Criterion 2 fail side: pass.
- Same on `pass` fixture → exit 0 while containing raw `<!-- footer nav -->` comment and lowercase `draft`. Criterion 2 pass side: pass.
- `verify-markdown-leak.js --self-test` (dev-build-astro) → exit 0; (dev-create-pitch) → exit 0. Criterion 4: pass.
- `AKROGON_BASE=6ede1eae… && bun run hooks:parity && bun run contracts:verify` → exit 0 (contracts warnings are pre-existing, unrelated files). Criterion 5: pass.
- Code read: `LEAK_PATTERNS` gains `html-comment-leak` with the planned regex; lexeme rules built per entry with `(?<!\w)`/`(?!\w)` lookarounds and `g`/`gi` flags; `collectPatternFindings` iterates the concatenated `LEAK_RULES` over stripped text and writer-content attributes. Criterion 1: pass. `escapeRegExp` is a hoisted function declaration — call before its textual definition is safe.
- `markdown-leak-walker.md` documents both rules, names the deny-list path, states raw `<!-- -->` comments are skipped by the tag splitter. Criterion 3: pass.
- Deny list resolves via `__dirname/../../constants/` — same location as the existing `writer-content-attributes.json`, so it travels with the vendored `_shared` tree.

## Findings

### Nits

- N1: Plan D3 specified loading the deny list via `require(path.join(__dirname, …))`; implementation uses `fs.readFileSync` + `JSON.parse`. Functionally identical at module load (no cache semantics difference for a read-once constant) and arguably clearer, but it deviates from the written interface without note.
- N2: No implementation report filed under `implementation/` — brief section 8 asks for criteria evidence, changed files, and limitations. Not material: every criterion was re-verified live above.

### Fixes

None.

## Verdict

`nits` — all five acceptance criteria verified on the reviewed head; findings are non-blocking.

---

## Re-check after check.fix (round 1)

Prior reviewed head: d37bcfedcfbcb1bf36d6d9d0caffb22ba901e161
Repair head: eaf2b70d9 — `fix(annotation-leak-rules): stop flagging typographic dash arrows as comment closers`

### Repair diff inspected

`html-comment-leak` pattern narrowed from `/<!(?:-{2,}|[—–]+)|(?:-{2,}|[—–]+)>/g` to `/<!-{2,}|-{2,}>|<![—–]/g`: bare `—>`/`–>` closers no longer flagged (they collide with prose arrows); `<!—`/`<!–` openers still flagged, preserving the observed production leak form. Doc bullet, both `verification-gates.json` descriptions updated to match. Pass fixture gains `<p>Before —&gt; after and –&gt; again.</p>` proving prose arrows pass.

### Re-verification on repair head

- fail fixture → exit 1, `html-comment-leak` (3 hits incl. `<!— citation-nugget —>`) and `authoring-lexeme-leak` (3 hits) on stderr.
- pass fixture → exit 0 with `—&gt;`/`–&gt;` arrows and raw `<!-- footer nav -->` present.
- `--self-test` dev-build-astro → 0; dev-create-pitch → 0.
- `hooks:parity` + `contracts:verify` → exit 0.

### Earlier findings

N1 (`fs.readFileSync` vs planned `require`) and N2 (no implementation report) unchanged — repair did not touch them; both remain non-blocking.

### New blocking findings

None. The narrower pattern still catches the em-dash opener the leaf exists to catch, and the doc/gate descriptions were updated consistently.

### Re-check verdict

`ready` — repair resolves the arrow false-positive without weakening the rule's coverage of the observed leak.

---

## Merge evidence

Rebased onto `origin/main` `0a8353c6cd8a309ceecd5e2e6e7d6662a91ba2c2` (new AKROGON_BASE) — clean, no conflicts. Post-rebase head `dc6688cb7`.

- `bun run hooks:parity` → exit 0 (36 tests, 0 fail)
- `bun run contracts:verify` → exit 0 (pre-existing warnings in `test-audit-backlink-portfolio`, unrelated)
- `test_changed` (AKROGON_BASE=0a8353c6… parity + contracts) → exit 0
- `bun run hooks:selftest` → exit 0 (1507 pass, 0 fail)
