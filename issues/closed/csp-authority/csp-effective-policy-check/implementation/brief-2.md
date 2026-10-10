# Sub-brief 2: csp-spine stages 7-8 (plan U2, D11)

## 1. Goal

Replace the two `test.todo` stand-ins in `.claude/hooks/tests/csp-spine.test.ts` with real stages: stage 7 runs the effective-policy check CLI on the built fixture site; stage 8 replays a committed served-headers capture (hand-written until the live run replaces it). Update `stages.json` and `recordings/README.md` provenance.

## 2. Acceptance criteria

1. Stage 7 executes `check-effective-policy.ts --built --dist-root <site>/dist --base-url https://csp-spine-fixture.tamdoma.workers.dev` via `spawnSync` against the dist produced by the existing `ensureBuiltSite()`; exit 0, no findings output.
2. Stage 7 red case: the same CLI over a scratch copy of the built dist whose `_headers` has the YouTube `frame-src` grant removed fails with exit 1 and output naming `frame-src` (or the youtube URL).
3. Stage 8 replays `fixtures/csp-spine/recordings/stage-8/capture.json` through the CLI `--served` mode; the committed capture (hand-written, door-proof shape) passes: `/` 200 with `_headers` CSP, `/index.html` 307 with `_headers` CSP, `/dyn` 200 with `default-src 'none'` via `expected_csp`.
4. Stage 8 red case: a mutated capture where the served `/` policy drops a directive the built pages need (e.g. remove the youtube `frame-src` token) fails the check.
5. `stages.json` stages 7/8 updated: stage 7 `mode: "real"`; stage 8 `mode: "recording"` with provenance naming `recordings/stage-8/capture.json` and its hand-written-until-live-run status. `recordings/README.md` gains a stage-8 entry describing the capture format and that it is replaced by the live Worker run's capture.
6. Test file header comment updated to describe stages 7-8 (replace the "stand-ins" lines).

## 3. Read-first

- `plan.md` D7, D8, D11 — binding; capture schema is copied below.
- `.claude/hooks/tests/csp-spine.test.ts` — whole file; reuse `ensureBuiltSite`, `runWritePolicy`, `scratchDir`, `SITE`, `FIXTURES`, `cspLine`. The two `test.todo` lines at the bottom are what you replace.
- `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts` — the landed CLI (see Interfaces below; read the file for exact flags before writing the stage).
- `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md` — conventions (source/date/command/revision provenance; committed recordings, never fabricated claims).
- `readiness.yaml` proof record in the leaf folder — the door proof's three observed response kinds for the hand-written capture shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/hooks/tests/csp-spine.test.ts` (edit: header comment + replace the two `test.todo`s)
- `.claude/hooks/tests/fixtures/csp-spine/stages.json` (edit stages 7-8 entries)
- `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json` (new, committed)
- `.claude/hooks/tests/fixtures/csp-spine/recordings/README.md` (add stage-8 section)

CLI contract (from U1; verify against the landed file):

```
bun .claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts
  --built --dist-root <dir> --base-url <url>     # exit 0 clean / 1 findings
  --served --capture <capture.json> [--dist-root <dir>]
```

Capture schema: `{ provenance: { source, date, command, revision_hint }, routes: [{ path, status, headers: { "content-security-policy": "..." }, body?, expected_csp? }] }`. `expected_csp` asserts exact CSP equality (normalized whitespace) — use it for the `/dyn` route. For `/` and `/index.html` provide `body` = the built index.html content so the served policy is evaluated against the page's requests, OR omit body and pass `--dist-root` — pick whichever the landed CLI supports; if it supports both, use `body` (self-contained capture).

Hand-written capture content: shape it on the door proof — `/` status 200 with the compiled policy text as `content-security-policy`, `/index.html` status 307 with the same CSP, `/dyn` status 200 with `content-security-policy: default-src 'none'` and `expected_csp: "default-src 'none'"`. `provenance.source` = "hand-written, shaped on cf-worker door proof 2026-10-06 (to be replaced by live Worker run capture)", `command` = "n/a — hand-written", `date` = today, `revision_hint` = current HEAD sha.

## 5. Do-not

- Do not modify stages 1-6 tests or their fixtures; do not change `ensureBuiltSite`, `runWritePolicy`, `SITE_GENERATED` cleanup.
- Do not mark stage 8 as live evidence — `provenance.source` must say hand-written.
- Do not run wrangler or any network call; this unit is offline.
- Do not weaken `assertPolicySurface` or existing expectations.
- Do not commit `site/dist`, `site/node_modules`, `.temp`, or `csp-policy.json`/`public/_headers` artifacts — `afterAll` cleanup already handles site generated files; do not add to that list.
- Exceptions only via a revised brief from A; on conflict return a mismatch with evidence.

## 6. Ordered steps (advisory: ~4 files, under 50 turns)

1. Read the landed `check-effective-policy.ts` and its test for exact flags and output shape.
2. Write `recordings/stage-8/capture.json` (hand-written provenance, three routes).
3. Replace the `test.todo`s with `describe`/`test` blocks for stages 7-8 per ACs; update the header comment, `stages.json`, README.
4. `bun install` in your worktree; run `bun test ./.claude/hooks/tests/csp-spine.test.ts` (stage 4 builds the fixture site — needs `bun install --frozen-lockfile` inside `fixtures/csp-spine/site/` on first run; the test does it).
5. Run the changed-test command below.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-spine.test.ts
```

## 8. Done-when, evidence and report

All ACs green, spine test green end-to-end, changed-test command green, ONE commit with only owned paths. Note the commit must carry a `Test-Change:` trailer because it changes `csp-spine.test.ts`, an existing test file: `Test-Change: .claude/hooks/tests/csp-spine.test.ts added stage 7-8 implementations replacing test.todo stand-ins; no existing expectation changed` (final trailer block of the commit message).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
