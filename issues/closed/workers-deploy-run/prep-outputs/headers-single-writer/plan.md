# Plan: headers-single-writer

Debate off (`debate: "no"`): synthesis direct from brief + locked design (workers-deploy-run fork `headers-owner`, Taken "1a | 2a"; shared-contracts item 4). Probe P-headers already PASSED (readiness.yaml) — no live calls in this leaf.

## Decisions

- D1 — Single writer. `write-policy.ts` renders the whole `public/_headers`: a `/*` block holding the compiled CSP line (byte-identical form to today) plus constants `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, then a second rule `https://:version.:subdomain.workers.dev/*` holding only `X-Robots-Tag: noindex`. `X-Robots-Tag` never appears under `/*`.
- D2 — `security.headers` override. In the render step only: each map key matched case-insensitively against the three baseline names replaces that line's value; other keys are emitted as additional lines under `/*` after the baseline lines, in sorted key order for determinism. Keys lowercasing to `content-security-policy`, `content-security-policy-report-only` or `x-robots-tag` are refused through existing `fail(filePath, detail)` naming the analytics file path and the key as written. Refusal precedes any write (render first, write after).
- D3 — Parser moves. New `security-headers.ts` in `.claude/skills/_shared/libraries/csp/` exports a sync `parseSecurityHeaders(artifact: unknown): { ok: true; headers: Record<string,string> | null } | { ok: false; detail: string }` operating on the already-loaded YAML value (the `security.headers` shape, ~15 lines moved from deploy-core's `analyticsSecurityHeaders`, unchanged semantics). It does not throw; each caller raises its own error type.
- D4 — Interfaces added to write-policy.ts: `parseSecurityHeadersFromYaml(filePath: string): Record<string,string> | null` (loads YAML, calls D3, throws via `fail` naming the file) and `renderHeaders(policy: CspPolicyFile, securityHeaders: Record<string,string> | null, analyticsPath: string | null): string` returning the full `_headers` text. `run` writes that text; `--out-policy` unchanged.
- D5 — setup.md runs write-policy on every static build with whichever inputs exist (none is valid; `collectContributions` starts from BASELINE). Comment fix: an absent flag is skipped; a flag naming a missing file fails.
- D6 — `verify-csp-freshness.ts` gains a full-file compare after the record checks: expected = `renderHeaders(toPolicyFile(collectContributions(inputs)), parseSecurityHeadersFromYaml(resolvedAnalyticsPath), resolvedAnalyticsPath)`; actual = `<dist_root>/_headers`. Missing → `HEADERS_STALE reason=missing`; different → `HEADERS_STALE reason=drift`; both with `owner=build-owner action=return_to_build_owner`, exit 1. The no-inputs/no-record early success keeps skipping the CSP-record checks but never the file compare.
- D7 — Prep stops writing. `deploy-core.ts` `runPrep` `dist_root` block becomes a static-runtime check (gated `!emdash`): read `<dist_root>/_headers` via `loadBuiltHeaders` and `<project_root>/public/_headers`; unless both exist and are byte-equal, `halt("HEADERS_STALE", ..., "prep/emit-deploy-config", { dist_root, public_headers })` naming both paths and which side is missing or different. `csp_headers_absent` warning removed. No `dist_root` → no check (today's blueprint passes none). EmDash runtime → no-op.
- D8 — `HEADERS_STALE` added to `halt-codes.ts` HALT_CODES and `deploy-error.schema.json` enum (UPLOAD_KIT_MISMATCH precedent: both lists, no `_schema_version` bump).
- D9 — `loadAnalyticsHeaders` stays exported, same signature/result/`INVALID_CONFIG` halt, now built on D3's parser. Sole caller `write-profile.ts` unchanged (`headers ?? {}`); EmDash never inherits the write-policy refusal.
- D10 — Wave split: W1 = writer+parser (U1), deploy-core+halt codes (U2), docs (U4); W2 = freshness verifier (U3), which imports U1's D4 exports. Disjoint owned paths within W1.
- D11 — Open-for-plan answer: callers of `write-policy.ts`/`collectContributions`/`toPolicyFile` at this base — `verify-csp-freshness.ts` (imports both, changed under D6), `effective-policy.ts` (imports only `BOTPOISON_API_ORIGIN`), `formspark/upload.spec.ts` + `playwright.config.ts` (run CLI, read first CSP line — extra lines harmless), `csp-spine.test.ts` / `csp-compiler.test.ts` / `live-worker-proof.ts` / `write-profile.test.ts` (run CLI; assertions on CSP line hold), `pattern-emdash-worker` comment only. None depends on `_headers` holding only the CSP block.
- D12 — `check-effective-policy.ts` reads `_headers` blocks; the `/*` CSP line form is unchanged and `X-Robots-Tag` lives under a separate rule, so it is unchanged (design: consumers reusable as-is).
- D13 — Adoption edge kept: sites built before this change fail the gate once with `HEADERS_STALE` until the pre-build write-policy reruns; remediation row covers it.

## Read-first paths

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` (writer; `fail` at :48, BASELINE :35, `collectContributions` :345, `toPolicyFile` :364, `run` :375)
- `.claude/skills/_shared/libraries/csp/compile.ts` (`CspPolicyFile`, `compileCsp`)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`analyticsSecurityHeaders` :1364, `loadAnalyticsHeaders` :1381, `loadBuiltHeaders` :1396, prep `dist_root` block :2066-2077)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json`
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts` (early-success shortcut :148, compare tail :160-176)
- `.claude/skills/dev-build-emdash/scripts/write-profile.ts` (:570 `loadAnalyticsHeaders` call; :663 error printer)
- Tests: `.claude/hooks/tests/csp-compiler.test.ts`, `csp-spine.test.ts` (stage 5, `runFreshnessScenario`), `csp-build-materialization.test.ts`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (:2183-2237, :8377, :8713-8731, :9540-9580), `.claude/skills/dev-build-emdash/test/write-profile.test.ts`
- Docs: `dev-build-astro/subroutines/phases/setup.md` (:88), `post-build-gate.md` (:126, :174, :334), `libraries/csp-security-guide.md` (:76), `dev-cf-workers-deploy/SKILL.md` (:132-134, :265, :285), `subroutines/prep/emit-deploy-config.md` (:29-32, :111)

## File/criterion checklist — waves

### Wave 1

- U1 writer+parser — owns `csp/scripts/write-policy.ts`, new `csp/security-headers.ts`. D1-D5. Proves criteria 1, 2.
- U2 prep check — owns `deploy-core.ts`, `halt-codes.ts`, `deploy-error.schema.json`. D3 consumer, D7, D8, D9. Proves criterion 4.
- U4 docs — owns `setup.md`, `post-build-gate.md`, `csp-security-guide.md`, `dev-cf-workers-deploy/SKILL.md`, `subroutines/prep/emit-deploy-config.md`. D5 doc, D6 doc, D7 doc, `HEADERS_STALE` remediation row. Proves criterion 6 (write-policy usage comment is inside U1's file).

### Wave 2

- U3 freshness — owns `verify-csp-freshness.ts`. D6; imports D4/D3 exports from U1 (prerequisite: U1 landed). Proves criterion 3.

Criterion 5 is proven by A's write-profile regression tests (green on base; guards the D3 move U2 performs). No shared test resource between units; waves sized ≤3.

## Criterion → proof map

| # | Criterion (proof boundary, before→after) | Test + command | Size | Rerun trigger |
|---|------------------------------------------|----------------|------|----------------|
| 1 | `write-policy.ts` CLI writes whole `_headers`: `/*` = CSP line equal to `compileCsp(collectContributions(inputs))` output for same inputs + 3 baseline headers; separate `https://:version.:subdomain.workers.dev/*` rule = only `X-Robots-Tag: noindex`; no `X-Robots-Tag` under `/*`; zero-input run same shape with baseline CSP | New cases in `csp-compiler.test.ts` (`write-policy CLI` describe): full-shape analytics-on, zero-input shape. `bun test ./.claude/hooks/tests/csp-compiler.test.ts` | seconds | write-policy.ts, security-headers.ts |
| 2 | Override + refusal: `x-frame-options: SAMEORIGIN` → exactly one `X-Frame-Options` line = SAMEORIGIN; keys `content-security-policy`, `Content-Security-Policy-Report-Only`, `x-robots-tag` → exit 1 naming analytics file + key, no file written | New cases in `csp-compiler.test.ts`. Same command | seconds | same |
| 3 | Freshness full-file: equal render+file → exit 0; missing `<dist>/_headers` → `HEADERS_STALE reason=missing`; drifted file → `reason=drift`; no inputs + no record + missing file → HEADERS_STALE (early success no longer skips compare) | New `.claude/hooks/tests/csp-headers-freshness.test.ts` running real `verify-csp-freshness.ts` CLI on tmpdirs. `bun test ./.claude/hooks/tests/csp-headers-freshness.test.ts` | seconds | verify-csp-freshness.ts, write-policy.ts |
| 4 | Static prep `dist_root`: missing or differing `<dist>/_headers` vs `public/_headers` → `DeployHalt HEADERS_STALE` phase `prep/emit-deploy-config` naming both paths; `public/_headers` untouched; equal files → success, no write; emdash runtime → block skipped | Changed + new cases in `deploy-core.test.ts`. `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '_headers'` then full file | minutes | deploy-core.ts, halt-codes.ts |
| 5 | EmDash regression guard: `security-headers.json` written identical map incl. `x-robots-tag` key (refusal not inherited); absent map → `{}`; malformed map → exit 1 stderr `INVALID_CONFIG` | New cases in `write-profile.test.ts` via existing CLI fixture. `bun test ./.claude/skills/dev-build-emdash/test/write-profile.test.ts` | minutes | deploy-core.ts parser wrapper, security-headers.ts |
| 6 | Docs describe new behavior: setup.md every-static-build + no-inputs valid; post-build-gate.md pre-check + HEADERS_STALE row; csp-security-guide.md whole-file contract; SKILL.md + emit-deploy-config.md `dist_root` as static check naming HEADERS_STALE; write-policy.ts usage comment | Doc assertions added to `csp-build-materialization.test.ts` + reviewer diff of doc hunks. `bun test ./.claude/hooks/tests/csp-build-materialization.test.ts` | seconds | the five doc files |

No new proof machinery: every command is `bun test`/`bun <cli>.ts` on existing runners. `checks.cheap` (`bun run framework:verify:cheap`) covers the leaf at verify; no whole-run added.

## Planned tests written this pass (red record on base)

- `check c1-c2-writer: 1 .../check-c1-c2-writer-1792131924573-355336.log` — 20 pass / 6 fail: the 6 new cases fail on base (`writes the whole _headers`, `same shape with the baseline CSP`, `security.headers overrides`, refusal ×3, all `expect(result.status).toBe(1)` received 0 / missing header lines).
- `check c3-freshness: 1 .../check-c3-freshness-1792131945350-398496.log` — 0 pass / 3 fail: missing-file and drift cases exit 0 on base (no whole-file compare exists).
- `check c4-prep: 1 .../check-c4-prep-1792131955357-411745.log` — 3 pass / 5 fail: the 4 HEADERS_STALE cases get no halt on base (prep copies/warns instead); `emdash prep skips the headers check` fails because base overwrites `public/_headers` for emdash too. The 2 equal/no-dist_root cases pass on base.
- `check c5-emdash-parser: 0 .../check-c5-emdash-parser-1792132014353-463532.log` — 3/3 pass on base: criterion 5 is a green regression guard for the parser move, per design (existing behavior must not change).
- `check c6-docs: 1 .../check-c6-docs-1792131971664-423832.log` — 11 pass / 4 fail: the 4 new doc assertions fail on base (`every static build`, `HEADERS_STALE`, `X-Robots-Tag`/`security.headers`, `dist_root` check text).
- `check spine-stage5: 0 .../check-spine-stage5-1792132055155-497378.log` — 2/2 pass on base: changed stage-5 expectations hold under both contracts (equal files shipped = equal files checked). Earlier run `check-spine-stage5-1792132030623-482249.log` caught a test-authoring bug (baseline run used spine inputs); fixed, rerun green.
- `check prep-halts-order: 0 .../check-prep-halts-order-1792132062335-503288.log` — 8/8 pass: upload-scope and stale-record halts still fire before the dist_root block; kept `public/_headers` assertions unchanged.

Log paths are under `<leaf>/implementation/`. Intended-red comparisons are not run at plan.synthesis per the seat rule.

## Implementation notes

- 2026-10-16 (implement A): regrouped waves — U2's `loadAnalyticsHeaders` rewire imports U1's new `csp/security-headers.ts`, so U2 cannot run in the same wave as U1. Wave 1: U1 (writer+parser) + U4 (docs). Wave 2: U2 (deploy-core, consumes `parseSecurityHeaders`) + U3 (freshness, consumes `renderHeaders`/`parseSecurityHeadersFromYaml`). No plan criterion changed; only wave membership moves.
- 2026-10-16 (implement A): `renderHeaders` emits the `/*` block, a blank line, then the workers.dev rule — `_headers` rules are blank-line separated; csp-compiler tests parse unindented rule lines either way.
