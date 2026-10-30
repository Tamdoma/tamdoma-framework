# Brief: U2 — save-check wiring for rendered reachability

## 1. Goal

Implement plan decisions D3 and the `site-design.md` part of D4 for leaf `rendered-reachability`: `checkPackagePagesRender` reports one `SITE_PACKAGE_REACHABILITY` violation per unreached indexable sitemap route, and the designer doc names the rule in one sentence.

## 2. Acceptance criteria

1. `site-package-render.ts` imports `evaluateSiteReachability` from `../../test-audit-satellite-network/scripts/link-payload-core` (verify the relative path; `link-payload-core.ts` already imports `pageRoute` from `../../../workspaces/...` — match the module's existing import style). It is already committed on your base (U1 landed).
2. In `checkPackagePagesRender`, after the existing `evaluateClientLinkPlan` violation loop (~line 860), add:

   ```ts
   for (const route of evaluateSiteReachability({
     baseUrl: loaded.siteUrl,
     sitemap: { pages: loaded.sitemapPages },
     htmlByRoute,
   }).unreached) {
     violations.push(new SitePackageViolation("SITE_PACKAGE_REACHABILITY", route + " unreached"));
   }
   ```

   Run it unconditionally (not gated on `loaded.linkPlan`). `htmlByRoute` at that point holds every rendered page plus `/404`; `loaded.siteUrl` is already the check origin `https://<siteId>.check`. Sitemap-order is preserved by the evaluator, so violation order is sitemap order.
3. `check-site-design.ts`: update the header purpose comment (lines ~1–6) to name the rendered-reachability rule alongside the client-link rule — one phrase, no behavior change.
4. `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`: replace the stale `nav_routes` section-root contract statement (~line 57) with one sentence saying reachability is judged on rendered links by the save check and the audit, so every indexable page needs a link chain from home through chrome or content; `nav_routes` remains only the menu selection (section roots still the only allowed non-page entries if the surrounding text says so — keep whatever selection constraints are not the deleted rule).
5. `bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` passes (both cases: exit 1 naming `/helpful-resources`, exit 0 with the chrome footer link).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` ~757–875 — `checkPackagePagesRender`, `htmlByRoute` build, `SitePackageViolation`, `clientLinkViolationDetail`.
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — the committed `evaluateSiteReachability` (read its exact signature before importing).
- `.claude/skills/_shared/scripts/check-site-design.ts` — CLI wrapper, header comment.
- `.claude/skills/_shared/scripts/check-site-design-reachability.test.ts` — the committed proof (do not edit).
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md` ~line 50–65.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`
- `.claude/skills/_shared/scripts/check-site-design.ts` (comment only)
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`

Prerequisite landed: U1 (`evaluateSiteReachability`, commit `301d7abb58`). Interface:

```ts
evaluateSiteReachability(input: {
  baseUrl: string;
  sitemap: { pages?: ReachabilitySitemapPage[] };
  htmlByRoute: ReadonlyMap<string, string>;
}): { unreached: string[] }
```

`SitemapPage` (site-dist.ts) is structurally compatible (has `url_path`, `page_kind`, `noindex`).

## 5. Do-not, reasons and exceptions

- Do not edit `check-site-design-reachability.test.ts`: committed proof; if red with correct code, return a mismatch with the failing output. Exception: revised brief from A.
- Do not change `evaluateSiteReachability`: owned by U1's file; a defect in it returns a mismatch.
- Do not add a `siteUrl === ''` guard: `loadSiteInputs` always sets the check origin.
- Do not run `akrogon verify` or `checks`: A owns them.
- Restating: red planned test is a mismatch return; the evaluator and test files are read-only here; no guards or scope beyond the listed edits.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Confirm `evaluateSiteReachability` exists in `link-payload-core.ts` (U1 landed; if absent, stop and return a mismatch).
3. Add the import + violation loop per AC 1–2.
4. Update the `check-site-design.ts` header comment and `site-design.md` per AC 3–4.
5. Run the targeted command (section 7).
6. Commit only your files with message `feat(rendered-reachability): save-check rendered reachability`.

Advisory size: ~3 files, ~10 turns.

## 7. Commands

- `akrogon run-check --name u2-save-check -- bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`
- `akrogon run-check --name u2-typecheck -- bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/dev-render-satellite/scripts/site-package-render.ts`

## 8. Done-when, evidence and report

Both save-check tests green on the staged seed+package, typecheck clean, one commit. Report fills the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
