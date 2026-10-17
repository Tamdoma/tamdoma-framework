# Worker brief u3 — verify-csp-freshness whole-file compare (leaf headers-single-writer)

Worktree: `/home/ivan/.akrogon/worktrees/framework/headers-single-writer-u3`
Leaf branch is `headers-single-writer`; your worktree is detached at lane HEAD (u1 landed: `write-policy.ts` exports `renderHeaders` and `parseSecurityHeadersFromYaml`).

## 1. Goal

Plan D6: `verify-csp-freshness.ts` keeps its CSP-record checks and additionally compares the whole `<dist_root>/_headers` against the writer's render of the current inputs, failing `HEADERS_STALE`. Criterion 3.

## 2. Acceptance criteria

1. After the existing `readRecordedCsp`/`collectContributions`/`toPolicyFile` flow, the script renders `renderHeaders(policy, securityHeaders, analyticsPath)` where `securityHeaders`/`analyticsPath` come from `--analytics` when supplied (`parseSecurityHeadersFromYaml(path.resolve(project, args.analytics))`; absent flag → `null`, `null`). A `renderHeaders`/parser throw (refused key or malformed `security.headers`) exits 1 through the same `verify-csp-freshness: <err>` stderr style the `collectContributions` catch already uses.
2. Compare the render with `<dist_root>/_headers`: missing/unreadable-as-absent → stderr `HEADERS_STALE reason=missing ... owner=build-owner action=return_to_build_owner`, exit 1; different bytes → `HEADERS_STALE reason=drift ...`, same tail, exit 1. Both lines must contain `HEADERS_STALE`, `missing`/`drift` and `owner=build-owner` (the planned tests grep these).
3. The `!hasInputs && !recorded.present` early success keeps skipping the CSP-record checks but never the file compare: a site with no inputs and no record still fails `HEADERS_STALE` when `dist/_headers` is absent, and passes when the file equals the render. Reorder so the early return happens only after, or merge the compare into the tail — smallest diff that preserves: no inputs + no record + equal file → exit 0.
4. All existing behavior (CSP_STALE reasons, exit codes 0/1/2, usage error) unchanged.
5. Planned tests (already committed on lane HEAD) pass — see §7.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` — full file; `run()` tail :160-176
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` — `renderHeaders(policy, securityHeaders, analyticsPath)` and `parseSecurityHeadersFromYaml(filePath)` signatures; `renderHeaders` throws via `fail` on reserved keys
- `.claude/hooks/tests/csp-headers-freshness.test.ts` — the planned green contract; do not edit it
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` only.

Interfaces (already landed):
- `renderHeaders(policy: CspPolicyFile, securityHeaders: Record<string,string> | null, analyticsPath: string | null): string` — whole `_headers` text.
- `parseSecurityHeadersFromYaml(filePath: string): Record<string,string> | null` — throws `Error('<file>: <detail>')`.

Reading the built file: `fs.readFileSync(path.join(distRoot, '_headers'))` — ENOENT (and ENOTDIR) count as missing; other errors propagate to the existing error print.

u2 runs in your wave on disjoint paths — coordinate nothing.

## 5. Do-not, reasons and exceptions

- Do not touch write-policy.ts, deploy-core.ts, docs or tests — a planned test red or wrong is a mismatch returned to A.
- Do not weaken the CSP_STALE checks or the reason strings — existing cases depend on them.
- Do not swallow read errors other than ENOENT/ENOTDIR — a permission error is not "missing".
- Exception to every exclusion: a revised brief from A authorizing it.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` if `node_modules` is absent.
2. Edit `verify-csp-freshness.ts`: import `renderHeaders`, `parseSecurityHeadersFromYaml`; add the whole-file compare per criteria 1-3 (keep the compare inside or after the policy build, inside the existing try or a new one printing `verify-csp-freshness: <err>` exit 1).
3. Update the file's header comment block to describe the whole-file compare (one or two lines — it documents current behavior).
4. Run §7.

Advisory size: 1 file, under ~12 turns.

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/headers-single-writer-u3
akrogon run-check --name u3-freshness -- bun test ./.claude/hooks/tests/csp-headers-freshness.test.ts
```

Never `akrogon verify`.

## 8. Done-when, evidence and report

3/3 `csp-headers-freshness.test.ts` pass (`check u3-freshness: 0 <log>`). Commit your chunk; report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
