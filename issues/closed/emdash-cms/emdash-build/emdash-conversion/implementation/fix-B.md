# Brief fix-B: route fidelity (F5 + F6)

## 1. Goal

Repair review-B findings F5 (convert route omits gate inputs) and F6 (receipts/page map outside declared
locations). Routes must run the real command sequence and land every declared deliverable where the skill and
targeted guard look. Plan check.fix notes F5/F6; design accepted L8/L9 output contracts.

## 2. Numbered acceptance criteria

1. F5: `convert.md` forwards the handoff analytics/composition paths to `run-gates.ts`
   (`--analytics-config-path`, `--composition-maps-path`, matching spine's working invocation). A test proves the
   route's actual documented gate command on an analytics-enabled fixture exits 0 (no `CONSENT_MISSING_CONFIG`,
   no `script-execution: noop`, no nav-closure skip).
2. F6: one evidence dir is resolved consistently: `convert.md`/`import.md` pass `--evidence-dir` pointing at
   `/.spec/workspaces/<workspace>/deliverables/development/emdash/<project>/` (repo-rooted; document how the
   runner resolves the repo root). `fill-local.ts` gains `--evidence-dir` and writes `page-entry-map.json` there
   (keeping project-root default only if a live consumer needs it — verify `verify-sitemap.js --runtime emdash`
   read path first and record the decision).
3. F6 guard: after a real CLI import with the route's evidence dir, the targeted guard condition (receipt in the
   resolved deliverables dir) holds; a test asserts the guard file exists post-import so `apply-change` would
   halt `IMPORTED_USE_UPDATE_MODE` instead of reconverting.
4. No test writes outside scratch dirs or repo test dirs (no `/.spec` writes from filesystem root, no repo
   pollution; resolve repo-rooted paths in tests).
5. `bun test` on owned/touched paths + full skill dir green; section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` F5/F6 and `plan.md` check.fix notes
- `subroutines/convert.md`, `subroutines/import.md`, `subroutines/targeted/apply-change.md` (guard only, read-only)
- `scripts/run-gates.ts` (arg parsing + `${key}` substitution), `scripts/gate-script-execution.ts` (noop path),
  `scripts/fill-local.ts` (page-map write ~495), `scripts/export.ts`/`import.ts` (`--evidence-dir` handling)
- `scripts/spine.ts` runConversion/run-gates invocation (the working reference)
- `verify-sitemap.js --runtime emdash` page-map/static-routes read path

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-ufix-b` (fresh, detached
at lane HEAD; already in it). Owned paths: `subroutines/convert.md`, `subroutines/import.md`,
`scripts/fill-local.ts` (evidence-dir only), `scripts/run-gates.ts` + `scripts/gate-script-execution.ts` (only if
the route fix requires code change; prefer docs-only), route/evidence tests. Landed prerequisites: full lane HEAD.

## 5. Do-not, reasons and exceptions

- Do not change receipt shapes or `computeWrittenPaths` (owned by fix-D; same-wave conflict). Exception: none.
- Do not change noop exit semantics in gate-script-execution; forwarding real inputs removes the false skip.
  Exception: none.
- Do not edit `apply-change.md` (owned by fix-A this wave). Exception: none.
- Do not touch `write-profile.ts`, `build-seed.ts`, kit files, normalizer, compare, or e2e spec.
- Do not weaken any negative or gate fixture. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: no receipt-shape edits, noop semantics frozen, apply-change belongs to fix-A; mismatches come back
  to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce F5 (documented gate command without inputs: consent exits 1 /
   script-execution noop) and F6 (routes leave deliverables dir empty; guard misses) (all criteria).
2. Route arg forwarding + evidence-dir plumbing with tests first (C1-C3), keeping writes test-safe (C4).
3. Owned tests + skill dir + section 7 (C5).
Advisory size: about 7 files, under 30 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results (wall time) and suites + section 7. Commit only owned paths with
message "emdash-conversion fix-B: route inputs and evidence paths"; return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
