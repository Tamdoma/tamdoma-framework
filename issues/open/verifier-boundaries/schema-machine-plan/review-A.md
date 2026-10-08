# Review A — schema-machine-plan

Base `a1805af10e1013460b5c0891f6a5ec7373049cc8`; reviewed head `5044afbbd` (7 commits). Debate: no — no positions/rebuttals expected or read. Reviewed against plan.md (D1-D12 + implementation notes), design.md, brief done-criteria, report.md, and live contracts.

## Verification evidence

- `git diff a1805af10...HEAD`: 169 files, +8848/-307. Inspected: reader, injector, batch-lane repair join, verifier diff (full), all four doc diffs, spine test structure, recording meta.
- Checks evidence from report reproduced on this head during implement end: `hooks:parity` 23/0, `contracts:verify` ok, `hooks:selftest` 2304/0 (156 files, ~102 s), verifier self-test PASS under `bun` and `node` (17 cases). No code changed since those runs; no rerun trigger.
- Criterion tracing: 1 (spine test stages real; grep removed and asserted absent at `schema-spine.test.ts:444-451`), 2 (negative matrix asserts named failures), 3 (meta.json provenance verified: source/revision/date/model/capture_command present per recording), 4 (`SCHEMA_PLAN_MISSING` names migration/new revision; reader never reads unmarked fences), 5 (manifest-row `schema_facts` → `work.items` verbatim; `SCHEMA_FACTS_MISSING` halts dispatch and repair), 6 (ID/token checks bound to plan; `SCHEMA_REVIEW:*` non-blocking with content still verified), 7 (`gate-repairs emit` → `batch-lane repair` carries route facts; finalize writes no graph).
- `checkChildTier` consistency confirmed: recorded worker child ran the SKILL.md-pinned `claude-opus-5-5`/`medium` (parent launcher was sonnet/high, which is the launcher, not the child).
- No AREA.md/index files changed; `.claude/skills/AREA.md` lists selected `_shared` entries, not every library — schema-plan absence is consistent with that file's selection rule.

## Findings

**N1 — stale gate description** (`verification-gates.json` ~:128): the schema-conformance `description` still claims "one Schema.org @graph JSON-LD block per indexable route". The verifier now checks every plan-bound route including noindex, and `@graph` packaging is a `SCHEMA_REVIEW:` finding, not the rule. Reproduce: read the gate entry; compare `inspectRoutes`. Consequence today: misleading description text only — gating itself is by exit code and unaffected. Deferred: no behavior defect; promote if an operator-facing listing or doc depends on that wording.

**N2 — stale sentence in finalize Step 9**: "the `SCHEMA_SPEC_UNCONSUMED` halt is unchanged" — a bound `.md` without the marker now reports `SCHEMA_PLAN_MISSING`; `SCHEMA_SPEC_UNCONSUMED` remains only for unreadable files. Consequence today: doc wording only; the steps above it name the real invocation and codes correctly. Deferred for the same reason.

**N3 — schema-plan not listed in `.claude/skills/AREA.md`**: the file's "Key files" names three `_shared` entries, not a full registry; the plan asked for registration "if the area file lists libraries". Judgment call either way; consequence today: none.

## Verdict: nits

All seven done-criteria have proof (spine + negative matrix + real captures + reader tests). No defect with a concrete consequence today. The Fix bar is not met by any finding; N1/N2 are wording drift worth a line each, N3 is registration preference.
