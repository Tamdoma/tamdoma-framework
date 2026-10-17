# Review A — headers-single-writer (check.review, blind)

Base: `6badb4648` (origin/main). Reviewed head: `1b3e20f3e`. Diff: 22 files, +670/-121 (7 commits).

## Verified against the plan/design

- D1 writer shape: `renderHeaders` emits `/*` (CSP line unchanged + 3 baseline constants) then the `https://:version.:subdomain.workers.dev/*` rule with only `X-Robots-Tag: noindex`. `X-Robots-Tag` never under `/*`. Baseline values match `pattern-middleware.template.ts` per design.
- D2 override/refusal: case-insensitive baseline-name merge inside `renderHeaders` only; reserved names refuse via `fail(analyticsPath, …)` naming file + key; render inside the existing try so refusal precedes any write. `security-headers.ts` carries no refusal — EmDash uninherited, matching the locked design.
- D3/D9 parser: `parseSecurityHeaders` moved verbatim to `csp/security-headers.ts` (same semantics, `ok` union, never throws); `loadAnalyticsHeaders` keeps export/signature/`INVALID_CONFIG` halt and identical message wording ("analytics config " + detail = old string). Sole caller `write-profile.ts` unchanged; c5 tests green on base and head.
- D6 verifier: `hasCspRecord` gates only the record checks; the whole-file compare always runs; `missing`/`drift` + `owner=build-owner action=return_to_build_owner`, exit 1; ENOENT/ENOTDIR = missing, other errors propagate. `CSP_STALE` still wins precedence when a contribution changed (correct ordering).
- D7 prep: `dist_root` block now `!emdash`-gated byte-compare via `loadBuiltHeaders` on both sides, halt `HEADERS_STALE` phase `prep/emit-deploy-config` naming both paths + which side is missing; no write, no `csp_headers_absent`; ordering preserved (upload-scope/stale-record halts still precede — proven by kept tests).
- D8: `HEADERS_STALE` in `HALT_CODES` + `deploy-error.schema.json` enum + quickref row; schema-valid `workers-deploy-error.json` proven by the new prep test reading `error_code`.
- D11/D12 single-writer sweep re-verified live: no other `_headers` writer remains (grep), `check-effective-policy` CSP-line read unchanged (stage-7 green), formspark spec reads first CSP line only.
- Docs: all 6 criterion-6 surfaces updated incl. the quickref halt row and `whole-skill-default.md` checklist line; `csp_headers_absent`/`ships verbatim` gone.
- Test-rule audit: `Test-Change:` trailers present on every test-matched change in `2551c71a9`, citing the headers-owner Taken binding for changed expectations and noting added-only cases elsewhere. Criterion tests shown red on base at planning (recorded in plan.md), rerun green on head (`u1-verify`, `u3-verify`, `u2-verify`, `u4-verify`, `c1c2-final`, `c5-emdash-full`, `csp-spine-full`). `akrogon verify` green on `1b3e20f3e` (`verify cheap: 0`).

## Checks

- `verify cheap: 0` — …/check-cheap-1792133388085-1601351.log (full suite green in fresh checkout, including `deploy-core.test.ts`).
- Known environmental flake (not a leaf defect): `join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields` times out (5 s, gitfile error `unchanged-output.ts:955`) under parallel worker load — reproduced on head (`retry-join-upload`) and on clean `origin/main` (`basetest-join-upload`); `git diff` touches nothing on that path; passed inside `verify`'s fresh checkout. One retry taken per rule; red result does not trace to the leaf.

## Findings

Fixes: none.

Nits:
- N1 — `renderHeaders` non-baseline `security.headers` keys are emitted as extra `/*` lines (sorted) with no planned test. Design allows extras (precedent: EmDash wrote the whole map); no done-criterion covers it. Deferred: promotion needs a real analytics config declaring a non-baseline header.
- N2 — `renderHeaders` refusal falls back to `'security.headers'` when `analyticsPath` is null; unreachable today (callers pass a path whenever a map exists). Deferred wording nit.
- N3 — Stash-race lesson landed in framework `learnings/`; the mechanism (shared `refs/stash` in parallel akrogon worker worktrees) is arguably akrogon-owned. Judgment call, kept local since the incident happened here; operator may move it.
- N4 — `emit-deploy-config.md` step 2's new wording is dense ("which side is missing or different" is in the halt, not the doc). Doc-style nit only.

Verdict: **ready**.
