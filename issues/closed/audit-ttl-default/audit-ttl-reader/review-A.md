# Review A: audit-ttl-reader

Base: `650ef456267d`. Reviewed head: `c87d6f386fb81877da6bb54c757ae6ac1918ef42` (2 commits: tests `13bb1efb91`, product `c87d6f386f`).

## Diff judgment against plan, brief, design

All five done-criteria are proven by the diff plus the kept logs:

1. C1 — `resolve-gate.ts` resolves through `auditEvidenceTtlDays` and fails closed. The kept green run shows `(pass) an audit 31 days old with no configured TTL is refused naming 30 days; 29 days passes the TTL check` (check-c1-gate-proof log). Red at base recorded in plan.md showing the exact bug (#990). Test config builds from the shipped example via `satelliteConfigFixture` with an explicit key delete per design.
2. C2 — reader refuses 0/-1/1.5/'30' with a plain `Error` naming the field; audit halts `AuditHalt` MISSING_INPUTS through the single-call-site translation; the schema-first case shows the gate never sees invalid values. Violation probes red at planning are kept (c2-audit-halt-violation, c2-schema-violation).
3. C3 — `(pass) a readiness whose network_audit_completed_at does not parse is refused, never passed` in the same log; red at base recorded.
4. C4 — `attestationTtlDays` is gone from the diff and my own repo grep (`grep -rn attestationTtlDays .claude/` — no matches). Both typechecks green in kept logs; `verify cheap: 0` on the head covers both again.
5. C5 — full-file greens: resolve-gate.test.ts 42/42, dilutor-liveness.test.ts 30/30; the only test-file diffs are the two planned extensions carrying `Test-Change` trailers citing the brief criteria, which satisfy the trailer rule's cited-source requirement (new cases, no existing expectation touched — verified by reading both diffs).

Live-contract checks I ran independently:
- `!(now - completedAt <= ttlMs)` fail-closed logic confirmed by tracing: NaN on either operand makes the comparison false, refusing. Message still prints `ttl_days=<resolved>`; positive case approved with gate resolved (29-day leg).
- Reader implementation matches D1 exactly: `undefined` falls to the schema default; `null` is refused; corrupt schema default also refuses (same validation path).
- The audit translation's try block contains only the reader call — confirmed by reading the final diff.
- No AREA.md files in the diff; no docs became stale: `admin-satellite-approve/SKILL.md` and `runbook.md` statements about the TTL freshness window stay true under the default-resolving reader (the schema always declared the default 30).
- No out-of-scope edits: diff touches exactly the three owned surfaces plus the three test files.
- Typecheck `probe-bunrun-ver`/`c4-skills-typecheck` ran on the pre-commit working tree, but the same content was committed unchanged and `verify cheap` re-ran both typechecks on the committed head green, so the proof stands.

## Findings

### Nits

- N1 (deferred, no promotion evidence short of a damaged schema file): the audit's translation catch converts any throw from the reader — including an unreadable `satellite-network-config.schema.json` — into `AuditHalt('MISSING_INPUTS', 'strategy.audit_evidence_ttl_days')`, masking the real cause. Consequence today: none — the schema file ships in the same directory the module already reads for validation, so a missing schema breaks the audit far earlier. Promotion evidence: a realistic path where the schema is absent or corrupt yet validation was already passed in-process. Not a Fix: no realistic source reaches this state, and the design permits the unconditional translation form ("the audit catches the refusal at its single call site").

No Fixes. No operator actions. No paid activity in the leaf to compare (grants empty, no model or outside calls).

## Verdict

`ready` — all criteria proven at the real boundaries with red-at-base evidence for both bugs, violation probes for the invariant, and the configured `cheap` receipt green on the committed head.
