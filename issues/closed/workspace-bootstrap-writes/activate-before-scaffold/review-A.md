# Review A: activate-before-scaffold

Base: 786aead6e0516fe5179605fb257bfde36dfab394
Reviewed head: d7a0e2c0a (activate-before-scaffold: write workspace sentinel before runtime scaffold)
Debate: off — no positions/rebuttal files, expected.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts` → 4 pass, 0 fail.
- `AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394 bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → contracts: ok (pre-existing warnings in `test-audit-backlink-portfolio` subroutines, unrelated).
- `bun run hooks:selftest` → 1320 pass, 0 fail across 91 files.
- `bun run skills:scan` → compliant=79, failures=0.
- Live surface: `decideSpecPath` is the admission function — `validateSpecPath` (write hook, `index.ts:81`) and `classify-spec-bash-mutation.ts:959` both route through it; the test exercises the real decision path, not a mock.
- Replay constants verified against live patterns: `orchestrator/handoffs/.+\.json` is the only hooked write shape under `handoffs/`; `deliverables/[category]/[skill?]/.gitkeep` and `logs/[category]/[skill?]/.gitkeep` require a category segment, so `administration` (the `admin` prefix's category, line 12) is the legal placeholder; bare `.gitkeep` under those dirs is malformed. `administration` is in the built-in known-agents list (lines 120, 130), so the temp root needs no `orchestrator.md`.
- SKILL.md read in full: sentinel step is now step 3, before the `/.spec/workspaces/<name>/` runtime-state step 4; the added clause states the hook constraint; Ownership, When To Use, Acceptance Criteria and Must Not contain no ordering prose that contradicts the new order.
- No AREA.md files in the diff; nothing to path-check.

## Findings

None.

## Verdict

ready — all four acceptance criteria hold: sentinel precedes workspace writes in the skill (criterion 1); the test replays the ordered sequence under `null` and `'seo'` with every write allowed (criterion 2); the old order is blocked in both workspace states (criterion 3); `hooks:selftest` and `skills:scan` exit 0 (criterion 4). Diff is minimal (2 files, +66/−4), matches D1–D6, and respects every do-not in the brief.

## Merge evidence

- Rebased onto `origin/main` 680c5f2b7 (was 786aead6e); new head d92938b96, no conflicts.
- `AKROGON_BASE=680c5f2b7e23e8ae93a5c9043e55ec2efd10ece2 bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → contracts: ok (pre-existing warnings only).
- `bun run hooks:selftest` → 1320 pass, 0 fail across 91 files.

---
