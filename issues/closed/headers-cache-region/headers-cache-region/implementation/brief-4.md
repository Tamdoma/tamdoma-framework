# Unit 4 (wave 3): csp-compiler test rewrite + docs — criteria 1,5

## 1. Goal

`csp-compiler.test.ts` asserts the region shape instead of whole-file block-key equality (plan D9, lock 4a), and the four human docs stop describing the writer as owning the whole `_headers` (plan doc list).

## 2. Acceptance criteria

- `.claude/hooks/tests/csp-compiler.test.ts` (~lines 530-575): the two shape tests ("writes the whole _headers", "a run with no contribution inputs writes the same shape") assert the region: output starts `# tamdoma:headers:begin`, ends `# tamdoma:headers:end`, and between them `/*` carries the CSP + 4 baseline headers, the workers.dev rule carries only `X-Robots-Tag: noindex`, and `/_assets/*` carries `Cache-Control: public, max-age=31536000, immutable`. `headerBlocks` may be reused on the region slice; update test names/comments to the region wording. `expect([...blocks.keys()]).toEqual(['/*', 'https://:version.:subdomain.workers.dev/*'])` → expects the `/_assets/*` block too.
- `dev-build-astro/subroutines/phases/setup.md:88`: the "writes the whole `public/_headers`" paragraph now states the region contract — rules inside `# tamdoma:headers:begin`/`# tamdoma:headers:end` (security block, workers.dev noindex, `/_assets/*` immutable), foreign lines kept, unmarked files adopted by signature, collisions refused before writing.
- `dev-build-astro/subroutines/phases/post-build-gate.md:131-136` (`csp-freshness` bullet), `:179` and `:335` (`HEADERS_STALE` row): compare the region; reasons `missing`, `no_region`, `malformed_markers`, `drift`; noncolliding foreign changes pass.
- `dev-build-astro/subroutines/phases/build-verify.md:140` (`HEADERS_STALE` row): same region wording.
- `dev-build-astro/libraries/csp-security-guide.md:76` (`--out-headers` paragraph) and `:80`: same region contract and freshness wording.
- `bun test ./.claude/hooks/tests/csp-compiler.test.ts` green; `bun .claude/hooks/scripts/... ` no doc check exists beyond `csp-build-materialization.test.ts` doc-content greps — run it: `bun test ./.claude/hooks/tests/csp-build-materialization.test.ts` must stay green (keep `write-policy.ts`, `public/_headers`, `X-Robots-Tag`, `workers.dev`, `security.headers`, `HEADERS_STALE` tokens in the docs).

## 3. Read-first

- Worktree `.claude/hooks/tests/csp-compiler.test.ts` (edit here) and `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (landed region output).
- `.claude/hooks/tests/csp-headers-region.test.ts` — expected region bytes.
- The four docs at the named lines.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns `.claude/hooks/tests/csp-compiler.test.ts`, `dev-build-astro/subroutines/phases/setup.md`, `dev-build-astro/subroutines/phases/post-build-gate.md`, `dev-build-astro/subroutines/phases/build-verify.md`, `dev-build-astro/libraries/csp-security-guide.md`. Land first: unit 1. Worktree created at lane HEAD `68818f2474` (units 1-2 landed); install deps with `bun install --frozen-lockfile --backend=copyfile`. Also: a third whole-file pin exists at `csp-compiler.test.ts:317` (`expect(result.headersText.startsWith('/*\n'))` inside the formspark test) — rewrite it to the region property too.

## 5. Do-not, reasons and exceptions

- Do not edit product code, `csp-spine.test.ts`, `csp-headers-freshness.test.ts` or `csp-headers-region.test.ts` — owned by units 2-3/planning; a red test outside this unit's list is a mismatch returned to A.
- Keep doc edits minimal at the named lines/paragraphs; no restructure, no new sections.
- Never run `git stash`; WIP-commit + `git reset --soft <creation commit>` before one final commit.
- The commit needs a `Test-Change:` trailer for `csp-compiler.test.ts` citing plan lock 4a (region property replacing whole-file pin).

## 6. Ordered steps

1. Rewrite the two shape tests + adjacent comments in `csp-compiler.test.ts` to the region property.
2. Edit the four docs at the named lines to the region contract.
3. Run targeted commands; commit `feat(headers-cache-region): compiler test region asserts + docs` with the `Test-Change:` trailer.

Advisory: 5 files, under ~40 turns.

## 7. Commands

- `akrogon run-check --name 'u4-compiler' -- bun test ./.claude/hooks/tests/csp-compiler.test.ts`
- `akrogon run-check --name 'u4-materialization' -- bun test ./.claude/hooks/tests/csp-build-materialization.test.ts`

## 8. Done-when, evidence and report

Compiler tests green on region asserts; docs updated; materialization doc greps green. Commit ID + `check <label>: <exit>` lines in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
