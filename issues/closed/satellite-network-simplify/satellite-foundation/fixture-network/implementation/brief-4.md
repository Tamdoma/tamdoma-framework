# Brief 4: audit routing + site identity + page contract writer (plan checklist 7-9)

## 1. Goal

Key the audit by sitemap route through the shared route function and unify site identity on the config
`site_id` (plan D9, D8); pass `url_path` and the anchor-judgment hash through the weave writer and lift
the front-matter schema to 2.0.0 (plan D7). Depends on briefs 1-3.

## 2. Numbered acceptance criteria

1. `pageKindEntries` and `checkLinkPayload` in `audit-core.ts` key by route via `pageRoute`/`distRoute`;
   a synthesized temp site with a depth-2 page passes the link-payload check; no bare-leaf-slug lookup
   remains on these paths.
2. The audit resolves `site_id` from the handoff and requires membership in `config.sites` when declared
   (halt naming the id and the known ids); existing audit tests stay green.
3. `per-site-dispatch.ts` writes `url_path` into front matter and copies `anchor_judgments_body_sha256`
   plus `anchor_judgments` from the handoff into the manifest verbatim; `page-frontmatter.schema.json` is
   2.0.0 with required `url_path`.
4. Temp checks show red (pre-change tree via `git stash`) then green and are deleted; the section 7
   changed-test command and `bun run test:audit-satellite-network` are green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D7-D9 plus Implementation notes: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `pageKindEntries` (~584-603),
  `slugForHtml` (~622-625), `plannedClientLink`/`evaluateClientLink`/`checkLinkPayload` (~654-717),
  `site_id` resolution (~362, ~409, ~1076-1077), `SitemapDocument`/`LinkPlan` interfaces.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` (handoff type at 25-46, front
  matter write at ~125-136, manifest write at ~137-172) and `content-weaver-contract.ts`
  `serializeMarkdownDocument` (~348).
- `.claude/skills/write-satellite-content/data/page-frontmatter.schema.json` and the `url_path` pattern in
  `.claude/skills/arch-differentiate-satellite-anatomy/data/sitemap.schema.json`.
- Brief-1 `satellite-vocabulary.ts` (import path from the audit scripts dir is
  `../../../workspaces/seo/satellite-network/lib/satellite-vocabulary`; verify in the checkout).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

Three files: `audit-core.ts`, `per-site-dispatch.ts`, `page-frontmatter.schema.json`.

Audit:

- Import `pageRoute`/`distRoute` from the vocabulary module. Extend the `SitemapDocument` page type with
  `url_path` if missing.
- `pageKindEntries`: build the dist map as `file -> distRoute(dist, file)`, match sitemap pages via
  `pageRoute(page)`, add the `route` to each entry (keep `slug`, `page_kind`, `file_path` for existing
  consumers). Keep the no-sitemap fallback, keyed by `distRoute`.
- `checkLinkPayload`: additionally read `<siteRoot>/03-ia/sitemap.json`, map `slug -> url_path`, key
  planned links and dist lookups by route (`'/'` resolves to `index.html`); a slug with no sitemap entry
  halts naming slug and site; keep existing halt codes, adding the route to details.
- `site_id`: `handoff.inputs.site_id ?? basename(siteRoot)`; when `config.sites` is non-empty the id must
  be a member, else halt naming the id and the known ids; the line-~1076 site-type lookup uses the
  resolved id; verify `checkQaLinkPlan`/`checkDilutorProvenance` call sites pass it.

Writer:

- `frontmatter_by_slug` gains `url_path: string`, passed into `serializeMarkdownDocument`.
- Handoff gains optional `anchor_judgments_by_slug?: Record<string, { body_sha256: string; judgments:
  Array<{ anchor_text: string; target_url: string; verdict: 'YES' | 'NO'; rationale: string;
  session_id: string; tool_use_id: string }> }>`; when present for a slug, the manifest page carries
  `anchor_judgments_body_sha256` and `anchor_judgments` copied verbatim (no recompute, no default).
- `site_id` is already handoff-driven; verify and change nothing.
- `page-frontmatter.schema.json`: `_schema_version` const stays as the file uses versions (add 2.0.0
  marker per file convention), `url_path` required with the sitemap `url_path` pattern copied exactly.
- `weave-manifest.schema.json`: grep for code validating against it. If none validates, change nothing
  and note it in the report (already stale at base). If some code validates, align the page definition
  minimally to the plan's page and manifest contract.

## 5. Do-not, reasons and exceptions

- Do not change audit scoring, thresholds, or other checks. Reason: this unit changes keying and identity
  only. Exception: none.
- Do not make the anchor judgments required in the writer handoff. Reason: required-ness for live writers
  belongs to content-batch; here the writer preserves what it is given. Exception: none.
- Do not rewrite `weave-manifest.schema.json` speculatively. Reason: an unvalidated stale schema is not
  this leaf's contract; the plan's contract test is. Exception: code is found validating against it.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: later units
  build on these behaviors. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: keying and identity only, live-writer rules belong elsewhere, no speculative rewrites,
later units build on these behaviors, code-only branch, no credentials. Exceptions: a validating code
reference for the manifest schema, a revised brief from B for scope/interface conflicts; nothing else has
an exception.

## 6. Ordered steps

1. Edit `audit-core.ts` per section 4 (criteria 1-2).
2. Edit `per-site-dispatch.ts` and `page-frontmatter.schema.json` per section 4 (criterion 3); resolve
   the `weave-manifest.schema.json` question by grep first.
3. Temp checks in `/tmp/` (bun): synthesize a minimal site root (sitemap.json with a `/a/b` depth-2 page,
   dist with `a/b/index.html` + `index.html`, link-plan.json) and drive the exported audit entry
   (`runNamedCheck` or `runPerSite`; inspect exports first); show red on the pre-change tree via
   `git stash`, green after; temp-check the dispatch passthrough (bytes preserved) and the schema
   rejecting missing `url_path`; delete temp files (criteria 1, 3).
4. Run `bun run test:audit-satellite-network` and the section 7 changed-test command (criterion 4).

Advisory size: 3 files, under 14 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: the `/tmp/` bun checks and `bun run test:audit-satellite-network`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted check output, existing audit tests green, temp files deleted.
Report the `weave-manifest.schema.json` grep result either way.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
