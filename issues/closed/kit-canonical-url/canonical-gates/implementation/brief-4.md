# Brief U4: gate docs (canonical-gates)

## 1. Goal

Implement plan D9 plus checklist items 6-9: update the four affected docs to describe the new checks. All paths below are under `.claude/skills/dev-build-astro/` in your worktree. Binding strings, copied from the plan: record `dist/.build-origin.json` shape `{"site", "base"}`; section title `Existing-site canonical repair`; findings `SITEMAP_ORIGIN_MISSING`, `SITEMAP_ORIGIN_MALFORMED`, `SITEMAP_DIRTY_LOC`, `HEAD_TAG_MISSING`, `HEAD_TAG_DUPLICATE`, `HEAD_TAG_MISMATCH`, `HEAD_NOINDEX_TAGGED`, `FOUR_OH_FOUR_NOINDEX_MISSING`, `FOUR_OH_FOUR_TAGGED:<tag>` with tag in `canonical`, `og:url`, `twitter:url`; kit file `pattern-build-origin.cjs`, consumer copy `build-origin.cjs`, integration `build-origin`.

## 2. Numbered acceptance criteria

AC-U4.1: `verification-gates.json` descriptions for `sitemap-shape` and `default-404` state the new checks (head-tag equality against the record-derived URL with the four head findings and dirty-loc for the former; robots token plus zero tags for the latter). JSON stays valid.
AC-U4.2: `subroutines/phases/verification-gates.md` Content Safety bullet at :240 and the Expect comment at :292 are rewritten to match the new `verify-sitemap.js` behavior, and the report row naming `sitemap-shape` findings is updated to match. The 404 gate, currently undocumented there, gains a Content Safety bullet, a command block after the sitemap command, a report row, and a Failure Recovery row. Every other hit from grepping the file for `sitemap-shape|verify-sitemap|verify-404|default-404|noindex-listed` is reconciled with the new behavior, and the grep output is pasted.
AC-U4.3: `kit/README.md` gains a section titled exactly `Existing-site canonical repair` telling the operator to copy `page-url.ts`, move the three URL tags onto it, install the `build-origin` integration, then rebuild. The title matches the missing-record finding pointer verbatim.
AC-U4.4: `subroutines/phases/whole-skill-default.md` Phase 2 copy step copies `pattern-build-origin.cjs` byte-unchanged beside `astro.config.mjs` next to the existing finalizer and site-url copies.

## 3. Read-first list

- `.claude/skills/dev-build-astro/verification-gates.json`
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`
- `.claude/skills/dev-build-astro/kit/README.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` (Phase 2 setup area)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Prerequisite chunks: none on code; all binding strings are copied into section 1, so this unit is independent of U1-U3 landing.
- Owned paths: the four section 3 docs (excluding the skill markdown).
- Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not touch code, fixtures, or the mpa fixture. Reason: other units own them.
- Do not reword unrelated doc passages. Reason: minimal diff; each edit stays reviewable.
- Do not invent finding codes, file names, or hook names beyond section 1. Reason: docs must match implementation exactly.
- On a scope or interface conflict, return a mismatch with evidence instead of changing scope. The exception is a revised brief from B authorizing that change.
- Restated: reasons keep the diff minimal and the docs truthful; the only exception path is a revised brief.

## 6. Ordered steps

1. Run `bun install` at the worktree root (needed for the section 7 commands).
2. Edit `verification-gates.json`; validate with `node -e "JSON.parse(require('fs').readFileSync('<file>','utf8)')"`.
3. Edit `verification-gates.md` per AC-U4.2, then run the reconciliation grep and fix every stale hit.
4. Add the `kit/README.md` section and extend the `whole-skill-default.md` copy step.
5. Run the section 7 commands; commit only owned paths.

Advisory size: 4 files, under 16 turns.

## 7. Commands

From the worktree root:

```bash
bun run lint
AKROGON_BASE=17c2d82de9db17824adeaa42f7c846a21c4862bb : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Do not run the full suite.

## 8. Done-when, evidence and report

Done when AC-U4.1 through AC-U4.4 hold, section 7 is green, and only owned paths are committed. Paste the reconciliation grep output and the section 7 output. Full log to `/tmp/canonical-gates-u4.log`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
