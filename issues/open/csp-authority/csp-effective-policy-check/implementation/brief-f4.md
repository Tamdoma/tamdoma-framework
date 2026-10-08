# Repair brief F4: restore account-list absence read (review-B F4)

## 1. Goal

Repair review-B F4: restore the authenticated account Worker list enumeration
as absence read (b) in `live-worker-proof.ts`, and capture read-only evidence
that the deleted proof Worker `tamdoma-csp-proof-20261008-497b` is absent from
the account. No new Worker is deployed (B allows absence of the previously
deleted Worker). Criterion 8 + grant G2 `absence_check`.

## 2. Acceptance criteria

1. Decisive mechanism diagnosis first: reproduce the direct-REST 403 on
   `GET /accounts/d23d2c304cf37df5ba7c6c3bbff282d2/workers/scripts`, then capture
   wrangler's own request for the same endpoint family with
   `WRANGLER_LOG=debug ... deployments list --name <absent>` to full stdout:
   check for an in-memory token refresh ("fetching auth token"/"grant_type")
   and read the exact logged request headers (esp. the real User-Agent).
   Replicate those headers exactly and compare. Record what differs.
2. Authenticated enumeration works from your replication: HTTP 200 with a
   worker-name list in which `tamdoma-csp-proof-20261008-497b` is absent.
   Tokens stay in-process; evidence records only the status, the list count,
   and proof-name-present=false — never the token, never other worker names.
3. `live-worker-proof.ts` absence (b) becomes that enumeration (same
   presence/absence recording, same never-print rule); the re-delete
   substitute and its evidence file are removed; the NOTE comment is updated
   to the working mechanism. Deployments (a) and URL (c) reads untouched.
4. Evidence landed in the leaf folder
   `implementation/live-worker-proof/`: the enumeration log
   (`absence-enumeration.log`: status, count, proof-name absent, date) plus
   the diagnosis trace (wrangler debug excerpt with secrets redacted, replica
   comparison). No capture.json change (no new run).
5. Changed-test command green; spine still green (script-only change).
6. If enumeration proves unsolvable after the decisive experiments: STOP, do
   not invent a substitute, and return a blocker naming the operation
   attempted, the identity used (wrangler OAuth login), every mechanism tried
   with observed results, owner=operator, and the exact next action. A
   decides the operator stop; you do not call it.

## 3. Read-first

- `review-B.md` F4 + `Handed to A` F4 — binding repair scope.
- `implementation/u5-report.md` Deviation + Incidental finding — everything
  already probed (direct fetch/curl/Node/undici 403s; UA variants; no file
  rotation; no refresh in the persistent log — NOTE the persistent log may
  omit what debug stdout shows, which is why AC1 re-captures stdout).
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` —
  NOTE comment, `requireWorkerAbsent`, absence (a)/(b)/(c) blocks.
- `readiness.yaml` grant G2 — bounds; the read-only list is authorized by
  `fixtures[].absence_check` (no deploy/delete in this repair).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts`
  (absence (b) only, plus NOTE update)
- Leaf evidence (registered checkout, not committed):
  `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-effective-policy-check/implementation/live-worker-proof/absence-enumeration.log`
  and `enumeration-diagnosis.log`

Wrangler: `bunx wrangler@4.148.0`. OAuth file:
`/home/ivan/.config/.wrangler/config/default.toml` (in-process only).
Account `d23d2c304cf37df5ba7c6c3bbff282d2`. Proof name
`tamdoma-csp-proof-20261008-497b` (deleted 2026-10-08; absence expected).

## 5. Do-not

- Never print, copy, or write the OAuth token, refresh token, or the config
  file contents anywhere; redact secrets from every saved excerpt.
- No deploy, delete, or any other mutation — this repair is read-only.
  (The script's deploy/delete paths stay for future recaptures; you do not
  invoke them.)
- Do not touch custom domains, DNS, zones, routes, or any Worker without the
  `tamdoma-csp-proof-` prefix.
- Do not invent another substitute read if enumeration fails — return the AC6
  blocker instead.
- Do not touch the evaluator, CLI, tests, capture.json, or any file outside
  the owned paths.
- Exceptions only via a revised brief from A; on conflict return a mismatch
  with evidence.

Reasons restated: credentials stay in-process; the grant bounds are narrow
and this repair needs no mutation; only real enumeration closes F4; the F1
worker owns the CLI concurrently.

## 6. Ordered steps (advisory: ~1 file + live reads, under 60 turns)

1. Reproduce the 403; capture wrangler debug stdout; compare exact headers;
   test the refresh hypothesis (AC1). Timebox the hunt: the debug-header
   comparison is decisive — if byte-identical requests diverge, pursue the
   in-memory-refresh path (client_id + token endpoint are in the cached
   wrangler bundle); if that fails, take AC6.
2. Run the working enumeration once; save evidence (AC2, AC4).
3. Update the script's absence (b) + NOTE; remove re-delete (AC3).
4. `bun install` in your worktree; run spine + changed-test command.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-spine.test.ts
```

## 8. Done-when, evidence and report

AC1-5 green (or AC6 blocker returned), spine green, changed-test green, ONE
commit with the owned script path only. No test file changed: no trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
