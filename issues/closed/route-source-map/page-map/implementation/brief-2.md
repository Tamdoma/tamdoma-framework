# Brief-2: shared page-map library (F2)

## 1. Goal

Create the single-file shared library both map consumers import (plan D4, D5).
Prerequisites landed: none. This unit owns `_shared/libraries/page-map/index.ts`.
Consumed by: pairing rewrite (C1), later `changelog-links` leaf.

## 2. Numbered acceptance criteria

- A1: `normalizeRoute('/About/index.html') === '/about'`, `normalizeRoute('/') === '/'`,
  `normalizeRoute('x/y/') === '/x/y'`. Rule: trim, lowercase, ensure leading `/`, strip one `.html`
  suffix, strip trailing `/` unless root.
- A2: `toRepoRelativePosix('/p/proj', '/p/proj/src/data/a.json') === 'src/data/a.json'` (POSIX
  separators on any platform).
- A3: `readPageMap(dir)` returns typed `PageMapEntry[]` for a valid `.page-map.json`; throws a coded
  error with `code === 'MISSING_PAGE_MAP'` when the file is absent/unreadable and
  `code === 'MANIFEST_SHAPE_MISMATCH'` with the offending detail when shape is wrong (non-array,
  entry missing `route`, `data_file` neither string nor null, `template` neither string nor null,
  `sources` not a string array).
- A4: The file is strict-clean TypeScript (explicit types everywhere, no `any`/`unknown` leaks),
  single file, no new dependencies.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u2/.claude/skills/_shared/libraries/report-emitter/index.ts` (single-file lib precedent to copy)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u2/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/route-pairing.ts` (current `normalizeRoute` to supersede; do not edit it)
- Plan interfaces: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: create exactly `.claude/skills/_shared/libraries/page-map/index.ts`. No other edits.

```ts
export interface PageMapEntry { route: string; data_file: string | null; template: string | null; sources: string[] }
export function normalizeRoute(route: string): string
export function toRepoRelativePosix(projectPath: string, absPath: string): string
export class PageMapError extends Error { code: 'MISSING_PAGE_MAP' | 'MANIFEST_SHAPE_MISMATCH' }
export function readPageMap(projectPath: string): PageMapEntry[]
```

Error messages carry the project path and the concrete defect. No `RenderCoverageHalt` import (the
lib is consumer-neutral; callers map codes to their own halt types).

## 5. Do-not, reasons and exceptions

- Do not edit the pairing/extraction files: owned by the coverage unit. Exception: none.
- Do not change the API shape above: two consumers code against it. Return a mismatch with evidence
  instead. Exception: a revised brief from B.
- Do not add an INDEX.md or tests dir: one self-evident file, proven by consumer fixtures plus the
  step-3 asserts. Exception: none.
- Restated: no adjacent edits (unit ownership), no API change without a revised brief (contract
  freeze), no extra files (smallest diff).

## 6. Ordered steps

1. Read report-emitter plus A1-A4. Write the library (A1-A4).
2. Write a throwaway `/tmp` assert script covering A1-A3 (valid map, missing file, each shape
   violation); run with bun; delete after. This is the red/green proof.
3. Run install plus section 7 commands.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u2`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun run hooks:parity && bun run contracts:verify
```

No other suite; targeted proof is the step-2 assert script.

## 8. Done-when, evidence and report

Done when A1-A4 hold with pasted command results. Commit only the new file on the detached worktree
and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
