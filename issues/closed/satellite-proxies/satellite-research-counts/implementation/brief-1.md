# Worker brief 1 — satellite-research-counts U1: pool-smell blocking/evidence split + callers

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-research-counts-u1` (detached HEAD `937902c7df`). Commit your chunk there.

## 1. Goal

Split the shared pool-smell gate into blocking findings (exact duplicates) and printed evidence (phrase patterns, repetition share) per plan decisions D1-D4, and update every caller. Brief criterion 1 / design V7 P14: pattern hits and the 0.05 share print for the pool research session; an exact duplicate still halts.

## 2. Acceptance criteria

- `smellPoolValues` still returns `string[]` with identical reason strings; new export `isBlockingSmell(reason: string): boolean` is true only for reasons starting `duplicate pool phrase`.
- `formatFailure` emits `POOL_SMELL_FAILED <pool>: <reason>` for blocking findings and `POOL_SMELL_EVIDENCE <pool>: <reason>` for non-blocking.
- `scanPools` returns all findings (blocking and evidence) unchanged in content.
- pool-smell CLI: exit 1 only when a blocking finding exists; pattern/repetition findings print and exit 0; exit 2 usage unchanged.
- `assertValidPageRecord` drops the two `smellPoolValues` loops and its `bans` param (signature `(record: PageRecord): void`); subject/title-empty, slug-pattern, reserved-slug checks unchanged.
- `site-draws.ts` compiles without `loadPoolSmellBans`: remove the import, `SiteIdeaContext.bans` field, `ctx.bans` argument, the `const bans = loadPoolSmellBans()` local and `bans` keys in the two `resolveSiteIdeas(...)` call objects.
- `prepare-briefs.ts` `smellFailures` keeps only blocking findings (`formatFailure` is applied after filtering so only `POOL_SMELL_FAILED` lines surface); `forecast-content.ts` needs no edit (it reuses `plan.smellFailures`).
- `pool-smell.ts` header comment reflects: "Empty result means clean" → blocking findings halt; pattern/repetition findings are printed evidence.

## 3. Read-first list

- `.claude/skills/_shared/scripts/pool-smell.ts` — whole file; `smellPoolValues` pushes `'duplicate pool phrase: '`, `'formulaic pattern: '`, `'phrase repetition above threshold: '`; `formatFailure`, `scanPools`, CLI main at bottom.
- `.claude/skills/_shared/scripts/pool-smell.test.ts` — committed new contract: `POOL_SMELL_EVIDENCE` + exit 0 for patterns; `POOL_SMELL_FAILED` + exit 1 for duplicate.
- `.claude/workspaces/seo/satellite-network/lib/page-records.ts` — `assertValidPageRecord` smell loops at :41-45.
- `.claude/workspaces/seo/satellite-network/test/page-records.test.ts` — committed one-arg calls.
- `.claude/skills/_shared/scripts/site-draws.ts` — grep `bans|loadPoolSmellBans|smellPoolValues` (:53, :465, :524-532, :823, :1235).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `smellFailures` at :658-676, imports at :83.
- `.claude/skills/write-satellite-content/scripts/forecast-content.ts` — verify no edit needed.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- `pool-smell.ts`: add `export function isBlockingSmell(reason: string): boolean { return reason.startsWith('duplicate pool phrase'); }`; make `formatFailure` take `{pool, reason}` and pick the prefix via `isBlockingSmell`; CLI exit `failures.some((f) => isBlockingSmell(f.reason)) ? 1 : 0`. Update the header comment (blocking vs evidence). Do not change `smellPoolValues` output strings.
- `page-records.ts`: drop `smellPoolValues`/`BanFile` import and the two loops; `assertValidPageRecord(record: PageRecord): void`. Update the file's header comment if it mentions the smell check.
- `site-draws.ts`: remove `loadPoolSmellBans` import, `bans` field on `SiteIdeaContext`, `ctx.bans` in the `assertValidPageRecord` call (:524-532), `const bans = loadPoolSmellBans()` (:823) and `bans` key in the `resolveSiteIdeas` argument (:1226-1236). Grep confirms no other use.
- `prepare-briefs.ts`: in `smellFailures`, wrap `scanPools` results with `.filter((f) => isBlockingSmell(f.reason))` before `formatFailure`; extend the import with `isBlockingSmell`. Update the comment at :658-660.
- Owned paths: the five files above + `pool-smell.test.ts`/`page-records.test.ts` (already committed, do not touch). Shared test resource: none. Prerequisite: none; another unit edits `build-pools.ts` later using `isBlockingSmell` — that is the only downstream consumer contract you define.

## 5. Do-not, reasons and exceptions

- Do not edit any `*.test.ts` — planned tests are committed; a wrong or red test returns a mismatch, not a fix. Reason: tests are locked after planning; exception: a revised brief from A.
- Do not change `smellPoolValues` reason strings — existing consumers (`acceptance.test.ts`, `network-plan.test.ts`, `appended-page-records-e2e.test.ts`) match them verbatim.
- Do not make patterns/repetition blocking again, and do not drop the duplicate halt — both are the locked criterion.
- Do not touch `build-pools.ts`, `build-providers.ts`, schemas or docs — other units own them.
- Return a mismatch with evidence instead of changing scope or an interface; exception: revised brief from A.

## 6. Ordered steps

1. Edit `pool-smell.ts` (`isBlockingSmell`, `formatFailure` prefix, CLI exit, header comment). ~1 file.
2. Edit `page-records.ts` (drop smell loops + `bans` param). ~1 file.
3. Edit `site-draws.ts` (remove all `bans`/`loadPoolSmellBans` plumbing). ~1 file.
4. Edit `prepare-briefs.ts` (filter to blocking; import). Verify `forecast-content.ts` needs no edit. ~2 files.
5. Run the targeted commands below; all must exit 0.
6. Commit on the detached HEAD: `feat: split pool-smell into blocking duplicates and printed evidence`. Advisory: ~5 files, under 20 turns.

## 7. Commands

- `bun install --frozen-lockfile --backend=copyfile` (once, first).
- `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts` — 12 pass.
- `bun test ./.claude/workspaces/seo/satellite-network/test/page-records.test.ts` — 7 pass.
- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t "AC4.1"` — pool smell failure still halts (duplicate fixture).
- Keep output via `akrogon run-check --name u1-<x> -- <cmd>` from the worktree root and cite the `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All four targeted commands exit 0; `bun test pool-smell.test.ts` shows `POOL_SMELL_EVIDENCE` exit 0 and `POOL_SMELL_FAILED` exit 1; page-records suite green including `accepts a smell-matching slug and title as evidence-only`. Commit ID returned with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
