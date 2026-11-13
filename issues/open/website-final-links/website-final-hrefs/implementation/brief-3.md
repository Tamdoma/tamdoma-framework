# Unit 3 brief: gate descriptions, repair text, dev-build-astro examples

## 1. Goal

The `href-gate` descriptions and `post-build-gate.md` state the exact-URL rule, the grouped repair summary, the splat/placeholder limit, and the repair origin per project kind; the remaining `dev-build-astro/subroutines/` route/href examples drop trailing slashes. Plan decisions D11, D13.

## 2. Numbered acceptance criteria

1. `dev-build-astro/verification-gates.json` and `dev-build-emdash/verification-gates.json` `href-gate` descriptions state: passes only an exact `fileUrl` pathname of a built page, an exact non-HTML `dist` file, or the literal source of a `_redirects` `200` rule whose target resolves; fails slash/`.html`/case variants, non-`200` redirect sources (naming the chain's final URL), redirect sources shadowing built pages, and scheme/twin-host self-links; prints `HREF_TARGET_MISSING` per occurrence and a grouped `HREF_TARGET_GROUPED` summary; splat and placeholder `_redirects` sources are a stated limit; server-route patterns stay `HREF_TARGET_UNPROVEN`. The EmDash entry keeps its "crawl" vocabulary.
2. `post-build-gate.md` line ~120 bullet and the "Href closure" bullet (~line 302) state the same rule; the Failure Recovery table gains a row for `HREF_TARGET_MISSING`/`HREF_TARGET_GROUPED`: repair = replace each href at its origin — the site's source data files and components for Astro projects, CMS content for EmDash pages (the repair happens in the CMS).
3. Route/href examples under `dev-build-astro/subroutines/` show the slash-free final-URL form: `prep/shared-data-prepass.md` (~lines 85-131, 214), `phases/whole-skill-default.md` (~lines 331, 1048 — the `` `/services/${slug}/` `` template literal becomes `` `/services/${slug}` ``); any other slashed internal-route example found in scope.
4. Changed lines listed in the report; search output pasted.

## 3. Read-first list

- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (bullets ~120, ~302; Failure Recovery table ~335-366)
- `.claude/skills/dev-build-astro/verification-gates.json` (`href-gate` entry ~107-113)
- `.claude/skills/dev-build-emdash/verification-gates.json` (`href-gate` entry ~102-114)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md`, `phases/whole-skill-default.md`, all other md under `dev-build-astro/subroutines/`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Markdown/JSON edits only. The gate's real output reasons for the description text: `variant-of`, `redirect-final`, `redirect-map-shadows-built-page`, `redirect-terminal-missing`, `no-built-file`, `site-url-final`, `redirect-loop`, `invalid-pathname`, `invalid-url` — the description may summarize rather than enumerate; the grouped line is `HREF_TARGET_GROUPED:<href>:<final>:<count>`.

Worktree: `/home/ivan/.akrogon/worktrees/framework/website-final-hrefs-u3`, detached at leaf HEAD.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-href-gate.js`, fixtures, or anything outside the listed files — other units own them.
- Do not change `verification-gates.json` `id`, `script`, `args`, `routes`, `phases`, `blocking`, `timeout_ms` — only `description` strings.
- Do not touch `/_emdash` API paths, `.spec` paths, script examples that are not routes.
- A line whose slashed form is a parsed consumer contract is a mismatch returned to A, not edited.
- Restated: out-of-scope edits and unjudgeable contract lines come back as mismatches with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Rewrite both `verification-gates.json` descriptions.
3. Rewrite `post-build-gate.md` bullets and add the repair-table row.
4. Sweep `dev-build-astro/subroutines/` for slashed route/href examples; edit; re-run the search.
5. Commit.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

Search evidence:

```
akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/website-final-links/website-final-hrefs --name u3-route-search -- grep -rEn '/[a-zA-Z0-9_\[\]-]+/"' .claude/skills/dev-build-astro/subroutines --include='*.md'
```

`node -e 'JSON.parse(require("fs").readFileSync(p,"utf8"))'` on each `verification-gates.json` to prove the JSON still parses.

## 8. Done-when, evidence and report

Descriptions and repair row in place, JSON parses, search shows no unjustified slashed route example in scope; commit ID reported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
