# Worker brief 2 — nav-closure dead-link removal (unit U2, wave 2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/href-gate-u2` (detached at lane HEAD `349f7d113`, which already contains the new href-gate check and its fixture anchor).
Leaf plan (authoritative): `/home/ivan/Work/infra/tamdoma/framework/issues/open/internal-link-check/href-gate/plan.md` — decision D8 binds this unit.

## 1. Goal

Remove nav-closure's dead-link part: the `NAV_CLOSURE_DANGLING_TARGET` finding and its self-test case. Nav-closure keeps its orphan-page and intent-manifest checks unchanged.

## 2. Acceptance criteria

1. `verify-nav-closure.js` contains no `NAV_CLOSURE_DANGLING_TARGET` emission and no `dangling-target` self-test case entry.
2. `bun run test:nav-closure` exits 0 — every remaining case (`orphan-page`, `declared-exclusion`, `closed-graph`, `noindex-auto-exempt`, `trailing-slash`, `stale-exclusion`, `malformed-manifest`, `malformed-spec`, `root-route`, `spec-absent`) still passes, so orphan and intent-manifest findings keep reporting.
3. The `dangling-target` fixture directory is left untouched (the new check reads it).
4. The only file changed is `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js`.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` — the only file you edit. The dangling loop is the `for (const entry of navByHref.values())` block emitting `NAV_CLOSURE_DANGLING_TARGET`; the case is `['dangling-target', 1, 'NAV_CLOSURE_DANGLING_TARGET:/missing']` in `selfTest()`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Delete exactly: (a) the `for (const entry of navByHref.values()) { if (!builtTargets.has(...)) findings.push(\`NAV_CLOSURE_DANGLING_TARGET:${entry.href}\`); }` loop in `verifyProject`, and (b) the `['dangling-target', 1, 'NAV_CLOSURE_DANGLING_TARGET:/missing'],` line in the `selfTest` case table. Keep `internalNavigationEntries`, `firstEntriesByNormalizedHref`, `navByHref`, `resident`, `builtTargets`, `expected`, `noindex`, and both `lowerRouteSet` calls — orphan-page and intent-stale checks still read them. Remove no imports unless one becomes unused (it does not: `classifyNavigationHref`, `collectNavigationClosureHrefs`, `normalizeRouteHref` all remain in use via `internalNavigationEntries`).

## 5. Do-not

- Do not touch any fixture file, `verify-href-gate.js`, gate files, docs, or `package.json`.
- Do not weaken or rename any other finding.
- You write and edit no test; a red case after a correct removal is a mismatch returned to A.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/href-gate-u2 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Delete the loop and the case line.
3. Run section 7's command until green.
4. Commit: `feat(href-gate): retire nav-closure dead-link check`.

## 7. Commands

- `akrogon run-check --name 'nav-closure-after' -- bun run test:nav-closure` — must exit 0. Cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Green `test:nav-closure` on your commit; report commit ID, cited check line, the four report lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
