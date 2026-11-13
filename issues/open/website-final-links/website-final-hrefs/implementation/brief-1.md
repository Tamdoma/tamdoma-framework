# Unit 1 brief: href-gate final-URL rule

## 1. Goal

Rewrite `verify-href-gate.js` so a same-site href passes only when it exactly equals a built page's `fileUrl` pathname or a real non-HTML `dist` file, or is the literal source of a `_redirects` rule with status `200` whose target resolves to an accepted entry. Everything else fails naming a resolved final URL. Plan decisions D1–D10, D14, D15.

## 2. Numbered acceptance criteria

1. `bun run test:href-gate` green. The locked expectations are already committed on HEAD; your code makes them pass. Cases: `ok-variations` fails `/about/`, `/about.html`, `/About`, `/products/widget-a/`, `/old-about` each naming the variant or chain final; `base-pass` fails `/docs`, `/products/widget-a`, `/docs/products/widget-a/`; `redirect-chains` fails `/old`→`redirect-final:/new`, `/go`→`redirect-final:https://example.com/`, `/shadow`→`redirect-map-shadows-built-page:/new`, `/ghost`→`no-built-file:/missing`, passes `/proxy` and `/clean`; `site-links` fails scheme and apex-twin absolute hrefs naming `https://www.example.com/about`; `encoding` passes `/caf%C3%A9` and `/files/na%C3%AFve.pdf`, fails `/caf%C3%A9/`; `grouped-summary` emits the pinned `HREF_TARGET_GROUPED` rows; all pre-existing cases keep their updated expectations.
2. Deliberate-break reds recorded in your report: (a) run the built-page check before the redirect lookup → `redirect-chains` reports `/shadow` differently → red, revert; (b) decode the href pathname before built-set membership → `encoding` red, revert; (c) group by raw href only (drop resolved from the group key) → `grouped-summary` red, revert. Paste each red output excerpt.
3. The file's own header comment states the new resolution order and the splat/placeholder limit.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` (the file, with locked `SELF_TEST_CASES` and the new `grouped` matcher in `expectCase`)
- `.claude/skills/_shared/libraries/file-route/index.js` (`fileUrl`, `readUrlPolicy`)
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` (`normalizePathname`, reused by the fold)
- `.claude/skills/dev-build-astro/scripts/fixtures/href-gate/` (committed fixtures)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One file: `verify-href-gate.js`, product code only. `SELF_TEST_CASES` and `expectCase` are frozen — a red expectation is a mismatch, not an edit. Worktree: `/home/ivan/.akrogon/worktrees/framework/website-final-hrefs-u1`, detached at the leaf HEAD (tests already committed).

Semantics to implement, exactly:

- `builtRouteKeys` → `Set` of raw `new URL(fileUrl(rel, policy)).pathname` per built `.html` file. Percent-encoded, base included, no lowercase, no `routeKey`, no `stripBase`. `routeKey` is deleted; `normalizePathname` stays imported (the fold and the `url-form-agreement` case use it).
- Redirect sources are literal pathnames: `fields[0]` with a leading `/` added if absent. Skip any source containing `*` or `:` (splat/placeholder stated limit). Keep `HREF_REDIRECT_INVALID` for unparseable targets and first-rule-wins. Store `target` as a parsed `URL`; `external` = host differs from `policy.site` host.
- Resolution per pathname, in order:
  1. Literal redirect source → redirect outcome (below).
  2. `builtPages.has(pathname)` → ok.
  3. Fold match → `{missing, detail:'variant-of', resolved:<suggested pathname>}`. Fold generates candidates on the encoded pathname: lowercase, then strip `.html` or `/index.html` suffix, then strip trailing slash, then prepend the recorded base (`/x` → `/docs/x`; candidate equal to base or `/` → `base + '/'`). First candidate in `builtPages` wins; candidates tried in order `.html`-stripped, `/index`-stripped, slash-stripped — `normalizePathname` covers the first and third; add the `/index.html` and `/index` candidates.
  4. Decoded non-HTML file: `decodeURIComponent(pathname)`, `stripBase(..., base)`, `distFileExists` → ok; `URIError` → `{missing, detail:'invalid-pathname'}` no resolved.
  5. `matchPattern(pathname.toLowerCase(), ctx.patterns)` → unproven (unchanged recording).
  6. `{missing, detail:'no-built-file', resolved:<pathname>}`.
- Redirect outcome for literal source `s` with rule `r`:
  - `shadow` = `s` is in `builtPages` or a real dist file after decode+stripBase.
  - `r.status === '200'`: compute `resolved = walkChain(r.targetPathname)` (walk all rules from the target to a non-rule terminal; a terminal that is accepted = built page or decoded file, loop → `redirect-loop` no resolved, external target → absolute URL, unproven pattern → `{status:'unproven', pattern}`). If resolved accepted → `shadow` ? `missing redirect-map-shadows-built-page:<resolved>` : ok. If terminal not accepted → `shadow` ? `redirect-map-shadows-built-page:<terminal>` : `missing no-built-file:<terminal>`. External 200 target → `missing redirect-final:<absolute url>` (or shadow variant).
  - `r.status` not `'200'` (includes `301`, `302`, `404`, `410`): resolved = `walkChain(r.targetPathname)` for internal targets or the absolute target URL for `r.external`. Accepted terminal → `redirect-final:<pathname>`; missing terminal → `redirect-terminal-missing:<pathname>`; external → `redirect-final:<absolute url>`; loop → `redirect-loop` no resolved; unproven terminal → `{status:'unproven', pattern}`. `shadow` wraps the detail as `redirect-map-shadows-built-page:<resolved>`.
  - `walkChain(pathname)`: loop over `ctx.redirects` from `pathname`, visited set seeded with the source; external rule target → `{kind:'external', url}`; no rule → `{kind:'terminal', pathname}`; repeat → `{kind:'loop'}`. Terminal acceptance = built page or decoded file. An unproven-pattern terminal propagates `unproven`.
- `hrefTarget`: parse the href against `pageUrl` as today, then classify host against `new URL(policy.site)`: same host and same scheme → `{status:'target', pathname}`; same host different scheme, or www/apex twin host (one side `www.` + the other equal after removing `www.`) → `{status:'mismatch', resolved: siteOrigin + url.pathname}` which emits `missing` detail `site-url-final:<resolved>`; any other host or non-http scheme → skip; unparseable → `invalid-url` unchanged.
- `HREF_TARGET_MISSING:<page>:<href>:<detail>`: `<page>` = raw `new URL(pageUrl).pathname` (no fold); `<detail>` = `<reason>:<resolved>` when resolved exists, else bare `<reason>`. Reasons: `variant-of`, `redirect-final`, `redirect-map-shadows-built-page`, `redirect-terminal-missing`, `no-built-file`, `site-url-final`, `redirect-loop`, `invalid-pathname`, `invalid-url`.
- Grouped summary: after all `HREF_TARGET_MISSING` lines and before `HREF_REDIRECT_INVALID`/`HREF_TARGET_UNPROVEN` lines, one `HREF_TARGET_GROUPED:<raw href>:<resolved-final>:<count>` per unique (raw href, resolved) pair, sorted by href then resolved, count = per-occurrence occurrences. Resolved-final = the absolute URL (`resolved` already absolute, else `new URL(resolved, policy.site).href`), `-` when no resolved. Unproven and `HREF_REDIRECT_INVALID` entries are never grouped. Print order and the `href-gate: N missing, M unproven patterns` summary line unchanged otherwise.
- Header comment: state resolution order (literal `_redirects` source → exact `fileUrl` page → suggestion fold → non-HTML dist file → server pattern), the accepted-200 exception, and the splat/placeholder limit.

## 5. Do-not, reasons and exceptions

- Do not edit `SELF_TEST_CASES`, `expectCase`, or any fixture file — tests are locked; a red or wrong expectation is a mismatch returned to A.
- Do not change `verify-nav-closure.js`, `sitemap-slice.js`, `file-route`, `emit-map.ts`, or anything under `issues/` — out of scope.
- Do not fold for validity anywhere: the only fold is inside the suggestion step. A `.html` dist file never passes via the file check (built pages enter only through `fileUrl`).
- Do not normalize redirect source keys, `matchPattern` input beyond the literal pathname's lowercase, or `fileUrl` output.
- Do not add flags, config, or output modes.
- Do not stop processes by command-line pattern.
- Restated: locked tests and out-of-scope files are returned as mismatches with evidence, not edited; the single exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the file and fixtures; rewrite per section 4. Run `bun run test:href-gate` until green (acceptance 1).
3. Deliberate breaks (a)–(c) in order: temp edit, run `bun run test:href-gate`, capture red excerpt, revert, rerun green.
4. Update the header comment.
5. Commit product code on the detached HEAD.

Advisory size: 1 file, under 40 turns.

## 7. Commands

- `akrogon run-check --name u1-href-gate -- bash -c 'cd /home/ivan/.akrogon/worktrees/framework/website-final-hrefs-u1 && bun run test:href-gate'` — run from the leaf worktree context so `run-check` resolves the holder; alternatively run `bun run test:href-gate` inside the worktree directly and keep output through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-final-links/website-final-hrefs --name u1-href-gate -- bun run test:href-gate` with cwd the worker worktree. Run the green run and each deliberate-break red through it with distinct names (`u1-break-order`, `u1-break-decode`, `u1-break-group`).

## 8. Done-when, evidence and report

All three acceptance criteria met; commit ID, pasted green line `[PASS] href-gate fixtures verified`, three red excerpts, and kept-check citations in your report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
