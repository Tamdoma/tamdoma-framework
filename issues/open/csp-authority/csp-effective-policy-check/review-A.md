# Review A: csp-effective-policy-check (check.review)

Base: `0b980618412a2ebfcf487598b5076bba53050d0c`. Reviewed head: `73a4ac795`
(U1-U5 + manifest repair + empty trailer commit). Worktree clean. Blind review;
peer's review not read.

## Verification evidence

- Read plan (incl. D1-D13), design, brief, implementation/report.md,
  u1-u5 reports, and the full diff (29 files, +2235/−59). No AREA.md in diff.
- Excluded surfaces untouched: `compile.ts`, `directive-model.ts`
  (`CspDirective` not widened), `review-csp-contract.ts` (parser/overlay reused,
  not modified). No custom-domain cutover changes.
- Live probes on the committed CLI (scratch dists under mktemp, removed after):
  - Lens origin in shipped header → exit 1, one `review_grant` naming
    `https://lens.tamdoma.ai` + `script-src` (criterion 2).
  - Header `default-src *` + meta `default-src 'self'` with external img →
    exit 1, one `blocked` naming meta `default-src` (criterion 3 intersection).
- Relied on implement-pass proof for suites (observed in-thread, same code):
  parity 23/23, contracts ok, effective-policy 30/30, spine 18/18 (live
  capture replay + red cases), lens 82/82, go_live 29/29 incl. 3 new CSP cases,
  selftest 2465/2465, `csp_hints` grep clean. No rerun triggers (no code change
  since proof except the empty trailer commit).
- Live evidence inspected: `implementation/live-worker-proof/` holds run.log,
  deploy/delete logs, three raw route captures (status lines + headers
  verbatim), three absence logs (10007, 10090, HTTP/2 404), capture.json, and
  the deployed package files. Committed stage-8 capture carries live
  provenance for `tamdoma-csp-proof-20261008-497b` with routes `/` 200,
  `/index.html` 307, `/dyn` 200.
- Docs traced to code: security-audit.md CLI invocation, exit codes, fallback
  chains, and capture schema all match the landed CLI; go-live.md line matches
  the `runGoLive` wiring and halt codes; SKILL.md/whole-skill-validation pass
  `dist_root` consistently; stages.json/README provenance match the live run.

## Findings

No Fix. Four Nits:

- N1 (criterion 8b form): absence read (b) is re-delete not-found (10090 via
  the `/services/` endpoint), not the account-list enumeration the criterion
  names, because direct REST list calls 403 with the granted OAuth identity
  and wrangler ships no list command. Deferred: the deviation is honest and
  evidence-backed (probing + substitution recorded in u5-report.md and a
  script NOTE), and the outcome the criterion names — cleanup verified absent
  three ways — holds via three distinct not-found signals (10007, 10090, URL
  404) with no leftover worker. Promoting evidence: a working enumeration
  method under the granted identity, at which point re-verify (b) literally.
- N2 (matcher approximations in `effective-policy.ts`): source expressions are
  case-folded before path comparison (a mixed-case path-scoped source could
  false-block), unquoted `@import url(...)` is not collected, and
  nonce/hash-only inline policies read as blocking (only `'unsafe-inline'`
  satisfies inline kinds). Deferred: the pipeline compiler emits none of
  these (approved `unsafe-inline` posture, no path-scoped sources), and each
  is documented in code. Promoting evidence: a real built policy + request
  pair that mis-evaluates.
- N3 (stale test name): `csp-spine.test.ts` stage-8 test is still titled
  "the hand-written capture passes --served" though the capture is live
  evidence. Cosmetic; the assertions are capture-agnostic and green. Rename
  anytime; no promotion needed.
- N4 (live-proof delete robustness): `live-worker-proof.ts` attempts the
  grant-required delete once; a failed delete aborts loudly before the
  absence reads, leaving recovery to the operator. Deferred: no delete
  failure observed (the live run deleted cleanly) and failure is loud, never
  silent. Promoting evidence: an observed delete failure.

## Verdict

`nits` — criteria 1-7 and 9 fully proven; criterion 8's outcome proven with
the N1 form substitution recorded; no defect with a realistic source and a
concrete consequence today.
