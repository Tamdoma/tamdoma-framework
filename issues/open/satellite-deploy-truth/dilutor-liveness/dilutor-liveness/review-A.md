# Review A: dilutor-liveness

Base: `a050863d7` · Reviewed head: `6c99a07f0c42fcf6329f76785a654c3682794b99` (4 commits).

## Evidence reviewed

- `git diff a050863d7...HEAD`: audit-core.ts engine, check-dilutor-liveness.ts header, SKILL.md + subroutine wording, run-fixtures.ts fixtures + 12 cases, new dilutor-liveness.test.ts.
- `implementation/report.md`: proofs match plan commands; verify receipt green on reviewed head (`implementation/check-cheap-1792278332071-972808.log`).
- `check dilutor-liveness-test: 0` and `check audit-fixtures-dilutor: 0` logs: 8/8 and 12/12 green on the reviewed head.
- `check audit-satellite-full: 0`: 157 pass, 0 fail — no regression from the fixture/manifest shape change.
- Test-Change trailers on the branch: `run-fixtures.ts` named in both test commits with cited source (Bun 1.4.3 idleTimeout behavior, observed ECONNRESET).

## Checks against plan and criteria

- D1/D6 loader path: `loadDilutors` + narrow `ArtifactLoadStop`→`AuditHalt` adapter; `dilutors.json` correctly out of `requiredInputPaths` so `DILUTORS_MISSING` carries code+file+field. Verified by the missing/invalid cases.
- D3/D4 probe: manual redirects with visited set and 5-hop bound; `cf-mitigated` checked on every hop; retry once only on timeout/connection/5xx. Verified by redirect/loop/hop-limit/flaky/timeout cases.
- D5 halt precedence and zero-URL backstop present; evidence rides `details` into `deploy-readiness.json` post-rename (mixed case).
- D7 fixtures: every `makeSite` manifest is the real 0.1.0 shape pointed at the in-process server; `{urls: []}` leftovers converted to valid manifests on unprobed paths.
- C6: SKILL.md/subroutine name direct HTTP; zero `browser` hits (doc test + own grep).
- AREA.md check: `.claude/skills/` files touched carry no AREA.md in this diff; doc claim consistency verified by the doc-assertion test.
- No `merge_checks`/whole-suite added beyond plan; `checks.cheap` receipt exists.

## Findings

### F1 (Fix) — Malformed redirect `Location` crashes the check outside the evidence path

- Source: a real dilutor site answering a redirect with a malformed `Location` header (e.g. `Location: http://[unclosed`). Reproduced: `new URL("http://[unclosed", "http://x/")` throws `TypeError` on Bun 1.4.3.
- Location: `fetchDilutorOnce` (`audit-core.ts`, `const next = new URL(location, current).href;`) — outside the `try` that wraps `fetch`.
- Consequence today: the `TypeError` propagates uncaught through `probeDilutorUrls` → `checkDilutorLiveness` → `runNamedCheck`. It is not an `AuditHalt`, so `runPerSite` does not run `failPerSite`: no failed `deploy-readiness.json`, no audit report, no `08-audit.failed.event-*` evidence — the whole audit dies on a raw stack for a condition criteria 4/5 say must be recorded per-URL (a redirect outcome "halts dead with its observed reason", and criterion 5 requires evidence through the per-site failure path). The CLI exits with an unhandled rejection instead of a named halt code.
- Criterion: 4 (every other outcome halts dead with its observed reason) and 5 (failed readiness + readable evidence).
- Fix shape: classify the URL-parse failure inside `fetchDilutorOnce` like a fetch throw (`connection_failure`) or a dead `redirect_*` reason, so the row records `status`/`reason` and retry semantics stay honest — `connection_failure` is retried, matching "a redirect outcome is transport-flaky until proven".

### N1 (Nit) — `requests` semantic is attempts, not distinct URL probes

`details.requests` sums `row.attempts`, so a retried URL counts 2 while its redirect hops count 0. The plan's wording ("one logical probe and one evidence record") tolerates both readings; tests assert both `requests === distinct_urls` for clean runs and per-URL `attempts`, so nothing wrong today. Promotion evidence: a consumer interpreting `requests` as URL count.

## Verdict

**fix** — one Fix (F1), one Nit (N1). Everything else verified against the reviewed head.
