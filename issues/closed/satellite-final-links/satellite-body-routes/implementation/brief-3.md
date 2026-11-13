# Sub-brief 3 (unit U3): stop folding link targets in audit reachability

Worktree: `/home/ivan/.akrogon/worktrees/framework/satellite-body-routes-u2` (detached at `ea130341d9`). Edit only this worktree.

## 1. Goal

Plan decision D6 in `plan.md`. Leaf criterion 6: the satellite audit's reachability check counts a link as reaching a route only when the recorded link path equals the route's `url_path` byte-for-byte. Only link targets stop being folded — the dist-file-to-route projection for `htmlByRoute` keys keeps folding (`contact.html` → `/contact`).

## 2. Numbered acceptance criteria

1. `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` — the `evaluateSiteReachability route membership` describe (3 tests) passes:
   - home links `/contact` → `unreached` is `[]`;
   - home links `/contact/` → `unreached` is `['/contact']`;
   - home links `/contact/index.html` → `unreached` is `['/contact']`.
2. `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the whole fixture script passes (exit 0), including the `keeps path spellings equivalent and foreign origins out` case whose link is now `/contact`.

## 3. Read-first list

- `/.pi/agent/skills/implement-issue/ponytail.md`
- `plan.md` in the leaf folder (D6, D8).
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — `evaluateSiteReachability` (~line 185) and `normalizedRoutePath` (~line 177). Read the function whole first: the BFS walk, the `reached` set, the `unreached`/`siteRoots`/`htmlByRoute` interplay.
- `.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts` — the new describe at file end.

## 4. Change list and needed interfaces

In `evaluateSiteReachability`: the recorded `reached` set already stores raw `target.pathname` values. Today the `unreached` computation folds `reached` through `normalizedRoutePath` (e.g. `const reachedRoutes = new Set([...reached].map(normalizedRoutePath))` or equivalent). Remove that fold: `unreached` compares each required route (sitemap `url_path`s normalized as today — `normalizedRoutePath(page.url_path)` stays on the sitemap side) directly against the raw `reached` set. The `htmlByRoute` key projection keeps `normalizedRoutePath`; the BFS walk and sitemap exemptions are unchanged. If the fold removal leaves a now-unused variable (`reachedRoutes`) delete it; if `normalizedRoutePath` loses its last caller outside the sitemap/`htmlByRoute` sides keep it — it is still used there.

Owns: `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` only. No test edits — the tests and the run-fixtures correction are committed at `ea130341d9`.

## 5. Do-not, reasons and exceptions

- Write or edit no test or fixture. Reason: tests are locked by plan; exception: none.
- Do not fold `reached`, do not fold link targets, do not stop folding `htmlByRoute` keys or sitemap paths. Reason: the design binds exactly this split; exception: none.
- Do not add special cases for `/404`, extensions or query/fragment handling beyond what the code already does. Reason: the record decides; exception: none.
- Mismatch rule: if the real function differs from §4, return a mismatch naming the difference — do not invent. Exception: a revised brief from A.
- Restated: product file only, fold removal on link targets only, mismatch beats improvisation.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` in the worktree.
2. Read `evaluateSiteReachability` whole; apply the fold removal from §4.
3. Run §7 commands through `akrogon run-check`; iterate.
4. Commit once on the detached HEAD: `fix(satellite-body-routes): reachability counts exact link paths only`.

Advisory size: 1 file, under 10 turns.

## 7. Commands

- `akrogon run-check --name u3-link-payload -- bun test --isolate ./.claude/skills/test-audit-satellite-network/test/link-payload-core.test.ts`
- `akrogon run-check --name u3-run-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts`

Run from the worktree root; cite the printed `check <name>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Done when both commands in §7 pass with pasted `check` lines and your commit exists. Report the commit id and these fill-ins:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
