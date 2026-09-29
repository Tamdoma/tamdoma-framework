# Brief 8: e2e + closing doc sweep

## 1. Goal

Land plan D13-e2e and the AC9 closing sweep: one test runs the real
plan → briefs → assembly → verify → render → audit pipeline on a 6-site
network, and no stale v2 per-page client-link claim survives. Prerequisites:
briefs 1–7 landed (the full pipeline is real in the worktree).

## 2. Numbered acceptance criteria

- AC1: new `arch-plan-satellite-network/test/one-client-link-e2e.test.ts` runs
  the real stage CLIs on a 6-site network (5 non-review + 1 review) with
  checked-in fixture bodies standing in for the writer: real network-plan,
  real prepare-briefs, real assemble-page per page, real verify-network, real
  render, real audit link-payload check.
- AC2: the run yields 2 footer / 1 rank / 3 home sites and asserts the
  per-route counts (footer: every route exactly one footer link with planned
  text; home: exactly one on `/`, none elsewhere; rank: exactly one in the
  first ranked-list item of the planned top-N page with the client name, none
  elsewhere).
- AC3: run output (temp repo) lives under the OS temp directory; the report
  records the command, exit result, and path. A rerun picks the same footer
  sites and rank page (assert by running placement twice).
- AC4: closing grep over v2 skills for `body_link_rate|qa_client_cta`,
  `exactly one .*client`, `every page.*client`: zero hits outside the legacy
  `write-network-link-plan` skill and self-match-proof negative tests; any hit
  inside briefs 1–7 owned skills is fixed here, anything outside is a mismatch
  with file + line evidence (not silently fixed).
- AC5: nothing edited under `issues/`; the e2e test green.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts`
  (pattern to copy: real pipeline stages in a temp repo via
  `run-fixture-network` helpers)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  (stage executors to reuse, not re-implement)
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`
  (how plan output is asserted)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`
  (how audit fixtures are built)
- This skill folder's `ponytail.md`
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `arch-plan-satellite-network/test/one-client-link-e2e.test.ts` (new) +
  its fixture bodies (checked in beside it).
- Sweep fixes only inside files owned by briefs 1–7 (AC4).

Stage CLIs (verify against the landed code, prefer the `run-fixture-network`
executors where they cover a stage): `network-plan.ts --config <path>
--control-root <dir> --artifact-root <dir>`; `prepare-briefs.ts <network_id>`;
`assemble-page.ts <brief> <body>`; `verify-network.ts <network_id>
<gate_handoff>`; render via the render skill entry; audit link-payload check.
Fixture bodies must include one home page with writer-phrased partial text
(differing from title and suggestion) and its evidence draft.

Chunks that must land first: briefs 1–7. Consumed by: B's final report.

## 5. Do-not, reasons and exceptions

- Do not mock a stage: every stage runs for real; only the writing session is
  fixture bodies. Exception: none.
- Do not fix sweep hits outside briefs 1–7 skills: mismatch with evidence.
  Exception: a revised brief from B.
- Do not edit anything under `issues/`. Exception: none.
- Do not weaken an assertion to green: a failing count is a pipeline defect —
  mismatch with the failing output. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope
  or an interface; the exception is a revised brief from B authorizing that
  change.
- Restated: real stages only, owned-skills sweep fixes only, no `issues/`
  writes, no weakened assertions — mismatch, not improvisation, when reality
  disagrees.

## 6. Ordered steps

1. Fixture bodies + evidence drafts (AC1): 6 sites, minimal pages per site
   (home + a top-N + one spare suffices where the stage allows).
2. E2E test (AC1–AC3): stage wiring first, then count assertions, then the
   rerun-stability assertion. Red (missing file) → green.
3. Closing grep + sweep fixes (AC4); confirm AC5.
4. Section 7 command + the e2e test run with output path recorded.

Advisory size: about 4 files, under 30 turns.

## 7. Commands

Run `bun install` once in the worktree first. Then only:

```bash
AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run hooks:parity && AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f bun run contracts:verify
```

plus `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`.
Never the full suite.

## 8. Done-when, evidence and report

Done when AC1–AC5 hold with pasted command results and the temp output path.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
