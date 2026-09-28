# Brief 2: build font check rewrite and fixtures

## 1. Goal

Rewrite `checkFontDeliveryEvidence` in `css-checks.js` to enforce the font note against `dist`, and add the `--self-test-font-delivery` flag with ten fixtures. Covers plan D6, D7, D8 and notes N4, N6.

## 2. Numbered acceptance criteria

1. The check reads `<project_path>/font-delivery.json`. When the note is absent it fails and the message names the missing file.
2. For every declared face of a `local` or Fontsource `google` entry, `dist` holds an `@font-face` for that family whose weight range and style cover the face, with `src` pointing at a file present in `dist`. Gaps fail.
3. A `provider-embed` entry, or a `google` entry using the link path, passes only when a built HTML `<link href>` exactly equals `embed_url`. Same-host wrong-kit URLs fail.
4. A `system` entry needs no evidence and passes.
5. The return shape stays `{ok, files, message}` and the function stays required by `verify-astro-architecture.js` under its current name.
6. `--self-test-font-delivery` passes `google`, `licensed-local`, `hosted-kit`, `system`, `nested-local` and fails `wrong-kit-same-host`, `missing-weight`, `missing-file`, `undeclared-family`, `missing-note`, each negative asserting its own message substring.
7. Weight matching covers a single weight (`400`), a range (`100 900`), and variable faces; style matches exactly.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Worktree `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` lines 1-60 (helper style) and 163-214 (function to rewrite)
- Worktree `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (`runSiteUrlSelfTest` near line 170 and the self-test table near 237-244; copy that tmpdir pattern)
- Leaf `plan.md` Interfaces, Decisions D6-D8, and notes N4, N6
- Leaf `design.md` Interfaces section (note schema)

Open the grounding index only if a path above is missing.

## 4. Change list and needed interfaces

Edit in the worktree:

- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` (lines 163-214 only): rewrite `checkFontDeliveryEvidence`. Drop the old `@theme --font-heading` gate and the no-dist skip (N4). Keep `module.exports` name and return shape.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`: add `runFontDeliverySelfTest` and register `--self-test-font-delivery` in the self-test table.
- `.claude/skills/dev-build-astro/scripts/fixtures/font-delivery/<10 dirs>/`: hand-made Astro-like projects, one dir per criterion-6 case.

Needed shapes:

- Note: `{assets_root, fonts[]}` with entries `{family, faces[{weight_min, weight_max, style}], source, files[{path}], embed_url|null, ...}`. `files[].path` is relative to `assets_root` (`public/fonts` in build projects).
- `@font-face` parsing: collect `font-family`, `font-weight` (single number or `min max`), `font-style`, and `src` URLs from every `dist/**/*.css`. A face is covered when some rule for the family spans `weight_min..weight_max` and its style equals the face style and at least one `src` URL resolves to a file present under `dist`.
- Link check: scan `dist/**/*.html` for `<link href="...">`; pass needs an `href` exactly equal to `embed_url` (string equality, no host matching).
- How to tell Fontsource-google from link-google: a `google` entry with `embed_url` set and no matching `@font-face` in `dist` is judged by the link rule; otherwise by the `@font-face` rule. Document the branch in one comment.
- `undeclared-family` fixture: `dist` contains an `@font-face` family the note does not declare, and the check fails naming it.
- Each negative message is distinct: include the fixture-specific token (`wrong kit`, `weight`, `file`, `undeclared`, `missing note`) in the message so the self-test can assert per-case substrings.

## 5. Do-not, reasons and exceptions

- Do not touch `package.json` (brief 3 owns `test:font-delivery`). Reason: single writer per file. Exception: none.
- Do not change other checks in `css-checks.js` or other flags in `verify-astro-architecture.js`. Reason: out of scope, risks unrelated failures. Exception: none.
- Do not change the `{ok, files, message}` shape or the exported function name. Reason: callers and the verifier depend on it. Exception: return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Do not fetch anything over the network. Reason: fixtures are local by design. Exception: none.

Restated: reasons are single-writer files, locked scope, the stable caller contract, and local-only fixtures. The only exception path is a mismatch return leading to a revised brief from B.

## 6. Ordered steps

Advisory size: about 3 deliverables (check, flag, fixture tree), under 16 turns.

1. Fixtures first (criterion 6): build the ten dirs. Each holds a `font-delivery.json`, a `dist/` tree shaped like Astro output (`_astro/*.css`, `*.html`, font files where presence must pass). Write the expected pass or fail plus message substring per dir before touching the check.
2. Rewrite the check (criteria 1-5, 7): implement note read, per-source rules, and distinct messages. Show red first: run the new self-test harness against the old check and confirm the matrix fails, then implement until green.
3. Self-test flag (criterion 6): copy each fixture to a tmpdir (same pattern as `runSiteUrlSelfTest`), run the check, assert `ok` plus the per-case message substring, print `[PASS]`/`[FAIL]` per case.
4. Self-review: run the full verifier help path once to confirm no other flag broke.

## 7. Commands

Run from the worktree root. This is the only regression command:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Feature check used inside the steps: `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-font-delivery`.

## 8. Done-when, evidence and report

Done when all seven criteria hold, the feature command prints ten per-case lines ending in the pass summary, and the section-7 command passes. Paste command results. No end-to-end artifact is owed by this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
