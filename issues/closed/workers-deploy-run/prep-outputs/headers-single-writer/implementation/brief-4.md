# Worker brief u4 — docs for the single _headers writer (leaf headers-single-writer)

Worktree: `/home/ivan/.akrogon/worktrees/framework/headers-single-writer-u4`
Leaf branch is `headers-single-writer`; your worktree is detached at its HEAD `2551c71a9` which already contains the planned (red) doc assertions.

## 1. Goal

Update the five doc surfaces so they describe the new behavior (plan D5-D8 docs, criterion 6): the build's CSP writer is the only author of `public/_headers` (whole file: CSP + three baseline headers + a workers.dev noindex rule + `security.headers` overrides), the post-build gate compares the whole file, and prep checks the shipped copy instead of writing it.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/subroutines/phases/setup.md`: the pre-build CSP step (~line 88) states write-policy runs on **every static build** (the planned test asserts the literal phrase `every static build`) with whichever inputs exist — none is valid, `collectContributions` starts from the baseline; `--out-headers` writes the whole `public/_headers` (CSP line + `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`; plus a `https://:version.:subdomain.workers.dev/*` rule holding only `X-Robots-Tag: noindex`); `security.headers` in analytics-config overrides the three baseline names and refuses `Content-Security-Policy`, `Content-Security-Policy-Report-Only`, `X-Robots-Tag`.
2. `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`: the csp-freshness text (~line 126, ~174) states the gate also renders the expected whole `_headers` from current inputs and compares it to `dist/_headers`, failing `HEADERS_STALE` (reason missing/drift) returning the site to the build owner; add a remediation table row for `HEADERS_STALE` beside the `CSP_STALE` row (~line 334): rerun the pre-build write-policy step from phases/setup.md, then rebuild so `dist/_headers` carries the rendered file.
3. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md` (~line 76): the contribution-model section states `--out-headers` writes the whole `_headers` with those contents — the test asserts the literals `X-Robots-Tag`, `workers.dev`, `security.headers` appear — and the freshness paragraph says the whole file is compared (`HEADERS_STALE`), not only the fingerprint.
4. `.claude/skills/dev-cf-workers-deploy/SKILL.md`: the `dist_root` input description (~line 133) becomes "Published build root whose `_headers` must equal `project_root/public/_headers` byte for byte on static prep; a miss halts `HEADERS_STALE` naming both paths; prep writes nothing." (Wording yours; `HEADERS_STALE` must appear.) The emdash prep invariant (~line 285) — currently "skips the finalizer pair, the `public/_headers` write, and the review wrapper" — becomes skips the finalizer pair, the `_headers` check, and the review wrapper (prep writes no `_headers` for any runtime).
5. `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`: the `dist_root` key description (~line 29-32) same change as SKILL.md; step 2 (~line 111) becomes: for static runtime with `dist_root`, require `<dist_root>/_headers` and `<project_root>/public/_headers` to exist and be byte-equal, else halt `HEADERS_STALE` naming both paths; prep never writes `public/_headers`; EmDash skips it. The tokens `csp_headers_absent` must be gone from both files, `ships verbatim into` must be gone.
6. Planned doc assertions in `.claude/hooks/tests/csp-build-materialization.test.ts` (`headers single-writer docs` describe) all pass; the 11 pre-existing assertions stay green.

## 3. Read-first list

- The five files above at their named regions
- `.claude/hooks/tests/csp-build-materialization.test.ts` — the `headers single-writer docs` describe (~line 231) shows the asserted tokens
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

Owns: `setup.md`, `post-build-gate.md`, `csp-security-guide.md`, `dev-cf-workers-deploy/SKILL.md`, `dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`. No other unit touches these. Reference behavior for wording: `write-policy.ts` usage comment and the brief text in `/home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/headers-single-writer/brief.md` (read-only, do not edit anything under issues/).

Prerequisite: none — docs describe the locked design; units u1-u3 implement it in parallel.

## 5. Do-not, reasons and exceptions

- Do not edit code or tests — not your unit.
- Do not rewrite unrelated doc sections; keep edits surgical to the named regions.
- Do not promise behavior outside the plan (e.g. no "prep writes headers", no EmDash `_headers` handling).
- Exception to every exclusion: a revised brief from A authorizing it.

## 6. Ordered steps

1. Read the five doc regions and the assertion block.
2. Edit setup.md, post-build-gate.md, csp-security-guide.md (dev-build-astro side).
3. Edit SKILL.md and emit-deploy-config.md (dev-cf-workers-deploy side).
4. Run §7; all assertions pass.

Advisory size: 5 files, under ~20 turns.

## 7. Commands

```bash
cd /home/ivan/.akrogon/worktrees/framework/headers-single-writer-u4
akrogon run-check --name u4-docs -- bun test ./.claude/hooks/tests/csp-build-materialization.test.ts
```

No other test command; never `akrogon verify`.

## 8. Done-when, evidence and report

15/15 `csp-build-materialization.test.ts` pass (`check u4-docs: 0 <log>`). Commit your chunk; report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
