# Brief 1 (U1): extract the directions validator

Worktree: /home/ivan/.akrogon/worktrees/framework/directions-revalidation-u1

## 1. Goal

Plan decisions D1, D2: `check-homepage-directions.ts` becomes one importable pure validator used by its own CLI; the CLI keeps today's observable behavior exactly.

## 2. Acceptance criteria

1. The file exports `validateHomepageDirections(directions: unknown, config: DirectionsConfigLike, sitemapKindsBySite: Map<string, Set<string>>): DirectionsValidation` where `DirectionsValidation = { valid: true; directions: ValidatedDirection[] } | { valid: false; violations: string[] }`; export `ValidatedDirection = { site_id: string; direction: string; kinds: Record<string, string> }` and `DirectionsConfigLike` (the `{ client?: { name?; industry?; primary_site? }; sites?: { site_id; business_name_override?; domain?: { preferred_name? } }[] }` shape it needs).
2. `violations` strings are bare, never prefixed with a path (e.g. `site site-2 missing an idea for sitemap page kind topn_list`). Every existing refusal check is collected, not fail-fast, in the current order: not-an-array; unknown site / missing site; missing non-empty direction; per-site unknown kind then missing kind idea; duplicate direction; duplicate idea per kind across sites; denied token in direction then in ideas. Entries whose `site_id` is not in `config.sites` record the violation and are skipped for kind checks — no sitemap read for them.
3. All file reading stays in the CLI: `parseJson` failures still `refuse(path + ': ' + message)`; the sitemap prefetch (per config site, `join(networkRoot, site.site_id, '03-ia', 'sitemap.json')`) also refuses with path + error message. The validator itself performs zero I/O.
4. CLI: same usage line and exit 2; on violations prints `directionsPath + ': ' + violation` one per line to stderr and exits 1; on valid exits 0 silently; top-level CLI body runs only under `if (import.meta.main)` (precedent: `.claude/hooks/posttool/lifecycle-posttool.ts:87`).
5. `bun test --isolate ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` is fully green and the file typechecks under the repo's skills tsconfig invocation.

## 3. Read-first

- `check-homepage-directions.ts` (the file itself, all of it).
- `/home/ivan/.akrogon/worktrees/framework/directions-revalidation/.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` — the contract the CLI must keep.
- `.claude/hooks/posttool/lifecycle-posttool.ts:87` — `import.meta.main` precedent.
- implement-issue skill folder `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` only. One commit.

Move every check body top-to-bottom into the exported function: keep the same refusal texts minus the `directionsPath + ': '` prefix. `ValidatedDirection.kinds` carries the normalized per-kind idea map (`Map<string,string>` values → plain object); the entry's `direction` is the original string (validation guarantees non-empty). `sitemapKindsBySite` comes prefetched for each `config.sites` entry.

## 5. Do-not

- Do not change a single refusal wording beyond dropping the path prefix — the sibling consumer (design-prep) must report identical violations, and the existing tests match them.
- Do not touch any other file; design-prep wiring is a different unit.
- Do not write or edit tests; a red existing test after a correct refactor is a mismatch, return it.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Read the file end to end; extract the four interfaces and every check into `validateHomepageDirections` (~AC1–3).
2. Rewrite the CLI tail: arg parse, `parseJson` ×2, sitemap prefetch building `sitemapKindsBySite`, call validator, branch on result; wrap in `import.meta.main` (~AC4).
3. Run the two commands in section 7 (~AC5).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (first thing in the worktree).
- `bun test --isolate ./.claude/skills/design-satellite-homepage/test/homepage-directions.test.ts` — must be 100% green.
- `cd <worktree> && bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` — zero errors.

## 8. Done-when, evidence and report

Commit on the detached HEAD, message `refactor(design-satellite-homepage): check-homepage-directions exports validateHomepageDirections`. Return commit id + report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
