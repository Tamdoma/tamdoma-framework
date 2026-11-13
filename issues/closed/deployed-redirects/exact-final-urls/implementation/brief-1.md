# Brief 1 — emit-map emitted-forms rule (unit U1, wave 1)

## 1. Goal

Implement plan decisions D2 (emit copy) and D5 in `.claude/skills/dev-build-redirects/scripts/emit-map.ts` only: emitted forms skip the row's same-site target form and a twin form that is a static route read from `pages_root`, and the emit CLI gains a required `--pages-root` argument.

## 2. Numbered acceptance criteria

1. `renderRedirects(map, routes)` drops a rendered variant equal to the row's own target pathname only when `disposition !== "external"`; an `external` row keeps every form.
2. For a path-like source `S` it drops the *twin* — the single variant not equal to `S` — when `routes.has(twin)`. `routes` contains only static routes (dynamic `[slug]` patterns are never in it). The source's own variant is never dropped by the twin rule.
3. `emitRedirects(approvedPath, outputPath, pagesRoot)` collects routes via the existing `collectAstroRoutes` from `./redirect-contract` and the CLI requires `--pages-root`.
4. `/about/` redirect `/about` with `about.astro` in pages_root emits exactly `/about/ /about 301`; `/post-1/` redirect `/news/` where `post-1` is only a `[slug]` pattern emits both `/post-1` and `/post-1/`; `/about` external to `https://other.example/about` emits both forms.

## 3. Read-first list

- `.claude/skills/dev-build-redirects/scripts/emit-map.ts` (the file you own)
- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `collectAstroRoutes` returns `{routes, patterns}`; routes never end in `/`; `normalizeTarget` normalizes `entry.source` and keeps target query; `parseCliArgs`, `requiredArg`, `readSchemaValidated`, `assertUniqueSources`
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — planned tests T3/T4 that exercise you via `spawnSync` (read the asserts, do not edit)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `isPathLike` unchanged. Replace `sourceVariants(source)` with `sourceVariants(source: string, entry: RedirectEntry, routes: Set<string>)` implementing: path-like → `[base, base/]`; drop variant `=== targetPath` where `targetPath = (entry.target as string).split("?", 1)[0]` when `entry.disposition !== "external"`; drop the twin variant (`v !== entry.source`) when `routes.has(v)`; non-path-like → `[entry.source]`.
- `renderRedirects(map: RedirectMap, routes: Set<string> = new Set()): RenderedRedirects` — keep everything else identical (attribution, collision, sorting, budget).
- `emitRedirects(approvedPath: string, outputPath: string, pagesRoot: string): RenderedRedirects` — `const { routes } = collectAstroRoutes(pagesRoot)` after `readSchemaValidated`, pass to `renderRedirects`.
- CLI: `emitRedirects(requiredArg(args, "approved"), outputPath, requiredArg(args, "pages-root"))`.
- Owned paths: `.claude/skills/dev-build-redirects/scripts/emit-map.ts` only. No shared test resource. No prerequisite unit.

## 5. Do-not, reasons and exceptions

- Do not touch `propose-map.ts`, `review-and-freeze.ts`, `redirect-contract.ts`, any verify file, docs, or tests — other workers and A own them; a clash is a mismatch return.
- Do not make `routes` a `RouteInventory`; the signature is `Set<string>` (keep the `= new Set()` default so existing callers still compile).
- Do not expand `patterns` — a twin matching only a `[slug]` pattern is still emitted; verify owns that refusal.
- Do not edit the fixture file or any test; a red planned test is a mismatch, not a fix.
- Exception to every exclusion: a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree.
2. Edit `emit-map.ts` per section 4 (criteria 1–3).
3. Run section 7 commands; commit only `emit-map.ts` (criterion 4 shown by T3/T4 asserts).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-tsc -- bun run test:redirect-continuity:tsc` — must pass.
- `akrogon run-check --name u1-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — expected exactly: your T3 emit asserts (`emit should write only /blog/`, `emit must not skip a twin matching only a route pattern`) and your T4 emit asserts (`same-site rows should emit the hand-written forms`, `external rows should keep both slash forms`) PASS; cross-unit verify asserts inside T1–T4 stay FAIL (verify-redirect-continuity.ts is unchanged in your worktree, owned by another worker); T5 stays FAIL (propose-map.ts unchanged). Never run `akrogon verify`.

## 8. Done-when, evidence and report

Commit in the worktree with only `emit-map.ts` changed; cite `check u1-tsc:` and `check u1-fixtures:` lines and paste the FAIL list remaining after your asserts pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
