# Implementation report: emdash-header-parity

Base: `1f2201dea` (refresh-rebased; planned on `35ac65ec9`). Head: `d18d3df79`.
Mode: delegated, two waves (W1: U1 csp library, U3 kit worker/middleware, U4 docs; W2: U2 write-profile/export).

## Refresh record

- `git fetch origin` + rebase onto `origin/main` `1f2201dea` (pinned-builds merged mid-plan): prior base `35ac65ec9`, prior head `67cfddb4a` (tests only) → new head `707e00eeb`. No conflicts; `AKROGON_BASE` refreshed.

## Changed files and reasons

- `67cfddb4a`/`707e00eeb` — test commit (A, plan.synthesis): red-first proofs + fixtures; trailers per path.
- `0ded46e66` — `write-policy.ts`: exported `mergeSecurityHeaders` (baseline order, case-insensitive override replacement, sorted additions, no reserved refusal); `renderHeaders` builds its `/*` block from it, byte-identical output (D3).
- `050f81c20` — `pattern-emdash-worker.ts`: `withCsp` → `wrapResponse(response, request)`; sets merged `security-headers.json` outside `/_emdash`, then compiled CSP, then `X-Robots-Tag: noindex` on `url.hostname !== canonical-host.json.host` (D1). `pattern-emdash-middleware.ts`: merge loop + import removed; media cache and 404 rules kept; comment states wrapper ownership + `/_emdash` reason (D6). Site copies synced byte-equal (D7, Test-Change trailers).
- `757bfe14f` — `convert.md` step 1 (merged map + `canonical-host.json` + wrapper ownership), `kit/README.md` worker/middleware entries, `kit/quickref.md` lines (D8).
- `d18d3df79` — `write-profile.ts`: required `worker.canonical_host` (`INVALID_CONFIG`), merged-map `security-headers.json`, `canonical-host.json` write (D2, D4); `export.ts`: `computeWrittenPaths` lists the host file (D5).

## Criterion proof results (head `d18d3df79`)

| # | Command | Result | Log |
|---|---------|--------|-----|
| 1,2,3,4,6 | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/worker-response.test.ts` @`050f81c20` | 7 pass / 0 fail, green | `check u3-worker: 0 …/check-u3-worker-1792138586345-2584263.log` |
| 5 | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/cache-response.test.ts` @`050f81c20` | 3 pass / 0 fail | `check u3-cache: 0 …/check-u3-cache-1792138594469-2584851.log` |
| 1,3,7 | `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` @`d18d3df79` | 15 pass / 0 fail | `check final-write-profile: 0 …/check-final-write-profile-1792138740474-2592041.log` |
| 8 | `bun test baseline.test.ts` + `route-fidelity.test.ts -t "canonical host file"` @`757bfe14f` | green | `check u4-docs: 0 …/check-u4-docs-1792138598710-2585238.log`, `check u4-baseline: 0 …/check-u4-baseline-1792138607558-2585662.log` |
| — | `bun test ./.claude/hooks/tests/csp-compiler.test.ts` @`0ded46e66` | 26 pass, byte-identical `_headers` | `check u1-csp-compiler: 0 …/check-u1-csp-compiler-1792138578494-2583836.log` |
| — | `akrogon verify` (checks.cheap) @`d18d3df79` | green | `verify cheap: 0 …/check-cheap-1792139064944-2617920.log` |

Worker-run copies (same commands, worker worktrees): `check-csp-compiler-…2580163`, `check-u3-worker-response`, `check-u3-cache-response`, `check-header-parity-baseline`, `check-header-parity-route-doc`, `check-emdash-header-parity-u2-write-profile-test` — all 0.

Wall times (minutes-class): `write-profile.test.ts` 24s; `route-fidelity.test.ts` full file ~51s (fails, below); e2e not run (Playwright, not in `checks`).

## Known limitations

- Design-carried: wrapper sets the compiled site CSP on `/_emdash` responses, possibly replacing EmDash's admin CSP — binding keeps it (D10).
- `convert-fit-check`'s generated-file check will see `canonical-host.json` for regenerated sites only; first conversion under this leaf writes it.
- W1 head `757bfe14f` is transiently inconsistent (worker imports `canonical-host.json` before write-profile writes it); resolved by `d18d3df79`, recorded in plan notes.

## Inconsistent checks (retry rule)

- `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts -t "documented convert"` — red on leaf head (`check-rf-head-retry`, bare `run-gates` returns `DIST_ROOT_MISSING` per-gate where the test expects `CONSENT_MISSING_CONFIG`) AND red identically on base `1f2201dea` (`check-rf-base-run`) and old base `35ac65ec9` (`check-rf-old-base`). No leaf diff cause (`git diff` shows no `run-gates`/`gate-script-execution`/ordering touch). Base defect: `run-gates` dist-root ordering drift vs the test's consent-first expectation. My new standalone doc test in that file passes (`check-u4-docs`).

## Unverified criteria

None — all eight criteria carry green proof on the committed head. The e2e media assertion (`e2e.spec.ts:303`) stays an existing Playwright coverage point outside `checks`.

## check.fix repair (2026-10-16)

Reviewed head `d18d3df79`; repaired head `cc9c024af`. Base `1f2201dea` unchanged (branch already current; fetch+rebase no-op).

- F1 repaired by `af1b3e857`: the F5 control now runs `run-gates --project <dir> --dist-root <built_root>` — bare `--project` halts `DIST_ROOT_MISSING` under empty-arg substitution before consent, so the control supplies the real built root and keeps asserting `CONSENT_MISSING_CONFIG` (the regression's actual contract). `gate-script-execution` gets the same `--dist-root`; without it the inner verify halts `DIST_ROOT_MISSING` before `script-execution` could run. Red-before evidence: `check route-fidelity-full: 1`, `check rf-head-retry: 1`, `check fix-f1-route-fidelity: 1` (consent control green, scriptExec red). Green-after: `check fix-f1-full: 0` — full planned file `bun test ./.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`, 3 pass / 0 fail / 37 expects (73s wall), including the real `script-execution: ok` non-noop run. The earlier "base defect" claim was wrong: the control was misaligned with the current CLI contract, now reconciled.
- F2 repaired by `cc9c024af`: prose/layout regexes removed from the criterion-8 assertions in `baseline.test.ts` and `route-fidelity.test.ts`; fixed-reference checks (`canonical-host.json`, `worker.canonical_host`) retained. Green: `check fix-f2-baseline: 0` (8 pass), `check fix-f1-doc-test: 0` (1 pass), `check fix-head-docs: 0` on the committed head.

Post-repair proof: `akrogon verify` green on `cc9c024af` (`verify cheap: 0 …/check-cheap-1792139808377-2704815.log`). All other criterion proofs unchanged by the repair diff; green runs stand.

Criterion 8 ownership prose is human-reviewed per review B's read ("prose is correct on human review").

## check.fix A: merge-attempt red handoff (2026-10-16)

B's merge attempt `dcbf3377` hit a second red on `32d7750ac`: its stage-6 csp-spine fixture repair resolved the JSON sources under `ROOT/.claude/…`, doubling the `.claude` segment (ENOENT). Handed to A.

- Red before repair: `check fix-merge-red: 1 …/check-fix-merge-red-1792140271890-2833658.log` — exact reproduction command `bun test ./.claude/hooks/tests/csp-spine.test.ts -t 'a redirect response carries Content-Security-Policy equal to the policy header'` on `32d7750ac`, ENOENT at `csp-spine.test.ts:662`.
- Repair `6d527a2dc`: source path resolves under `ROOT/skills/dev-build-astro/test/emdash-kit/site/src/emdash` (ROOT is already `.claude`). No assertion or expected value changed.
- Green after: `check fix-merge-green: 0 …/check-fix-merge-green-1792140285480-2834221.log` — same test now passes (6 expects).
- Recorded merge command: `akrogon verify --attempt dcbf3377-068b-4322-9b2e-9630091408cc` refused to run under check.fix (`No merge leaf for attempt` — attempt-scoped verify requires the leaf in merge). Plain `akrogon verify` is **not** equivalent: under current config it runs only `checks.cheap` (`framework:verify:cheap`), not the rejected `merge_checks.verify` (`framework:verify`). The cheap run `verify cheap: 0 …/check-cheap-1792140326343-2835576.log` is recorded for completeness only.

## check.fix A: F3 — red-merge rerun (2026-10-16)

Rejected run: base `1f2201deabfb746929853efb5d92e1fd97a48330`, head `32d7750aca748cf4c443d40fe590d06f40b93640` — `verify verify: 1 …/check-verify-1792140103013-2772700.log` (stage-6 ENOENT, doubled `.claude` segment).

Exact recorded command rerun, base `1f2201deabfb746929853efb5d92e1fd97a48330`, head `6d527a2dc29be04a888613d5787c38427ebf2b2b`:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `check verify: 0 …/check-verify-1792140736213-2857622.log` — all `framework:verify` stages pass (`framework:verify:core` wall_time 234.5s exit 0). F3 repaired: full merge-check command green on the repaired head; the earlier equivalence claim corrected above.
