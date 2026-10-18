# Unit W1 — shared sitemap child derivation

## 1. Goal

Add the one child-list derivation both consumers (prepare-briefs `briefJson` and verify-network `repairBrief`) share, per plan D2. Export `sitemapChildren(sitemap, urlPath)` from `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts`.

## 2. Acceptance criteria

1. `sitemapChildren` is exported, typed `Sitemap` in and `SitemapPage[]` out, returning the sitemap's own `pages` entries in sitemap order whose `parent_url_path === urlPath` (exact string equality, `/` included).
2. No other change in the file: `parseSitemap` and `loadSitemap` stay byte-identical in behavior.
3. `bun run hooks:typecheck` (or the file's local typecheck path) shows no new error in `sitemap-contract.ts`.

## 3. Read-first list

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/sitemap-contract.ts` (the file)
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (`Sitemap`, `SitemapPage` types at ~`:149-180`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

One addition to `sitemap-contract.ts`:

```ts
export function sitemapChildren(sitemap: Sitemap, urlPath: string): SitemapPage[] {
  return sitemap.pages.filter((page) => page.parent_url_path === urlPath);
}
```

Import `SitemapPage` type alongside the existing `Sitemap` import from `./generate-sitemap`. That is the whole unit. Wave prerequisite: none. Owns: `sitemap-contract.ts` only. Consumed by units W2a and W2b.

## 5. Do-not, reasons and exceptions

- Do not touch `prepare-briefs.ts`, `verify-network.ts`, schemas, templates or tests — owned by W2a/W2b; the exception is a revised brief from A.
- Do not add tests — A's planned tests already cover the derivation through the brief and repair boundaries; a wrong or red planned test returns a mismatch, never a test fix.
- Do not add options, sorting or filtering beyond the signature above (YAGNI; consumers already read sitemap order).
- Return a mismatch with evidence to A instead of changing scope or the interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Read `sitemap-contract.ts` and the `Sitemap`/`SitemapPage` types in `generate-sitemap.ts`.
2. Add the import and the function (AC1, AC2).
3. Typecheck (AC3).

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` first if `node_modules` is absent in your worktree.
- `bun run hooks:typecheck` and confirm no new error names `sitemap-contract.ts`. Keep output through `akrogon run-check --name w1-typecheck -- <cmd>` and cite the printed `check w1-typecheck: <exit> <path>` line.

## 8. Done-when, evidence and report

Commit the change on detached HEAD in your worktree, one commit, and report the commit id. Command output kept goes through `akrogon run-check` citing the `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
