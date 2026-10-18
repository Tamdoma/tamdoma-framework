# brief-3 — U3: criterion-3 recapture + coverage proof (plan D6)

Worktree: `/home/ivan/.akrogon/worktrees/framework/shown-prop-coverage-u3`
(created at the leaf lane HEAD after wave-1 commits land — it already
contains the code and doc changes.)

## 1. Goal

Implement plan D6 / brief done-criterion 3: a fresh real composition run at
this leaf's head, produced by real `claude -p` sessions (Sonnet 5.5, medium,
`--allowedTools Skill`), whose `binding.shown` lists only rendered props and
which passes composition coverage; refreshed recorded fixtures committed;
revision, date and commands recorded for A's report.

## 2. Numbered acceptance criteria

1. `bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts
   --stage 2` exits 0; then `--stage 6`, then `--stage 10`, each exits 0 and
   prints its `captured:` line.
2. Every section `binding` in
   `.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/output/templates/service.json`
   has `shown` ⊆ keys of `binding.props`, no duplicated `shown` entries, and
   no duplicated top-level values (`binding.props` remains the single
   authority — nothing re-added as an entry field by you).
3. `verify-composition-coverage.js` over a scratch project assembled from the
   captured outputs exits 0 with `0 violation(s)` for
   `SECTION_FIELD_EMPTY`/all rules.
4. `bun test .claude/hooks/tests/composition-spine.test.ts` exits 0 against
   the refreshed bytes (stage-5/7/9 replays inside it re-prove the recorded
   binding and extraction checks).
5. One commit containing only
   `.claude/hooks/tests/fixtures/composition-spine/recordings/` changes,
   ending with `Test-Change: <exact path> <reason>` trailers naming EVERY
   changed path under `tests/` or `fixtures/` (akrogon's phase move refuses
   untrailer-ed test-path changes).
6. Your report records: `git rev-parse HEAD` of this worktree, the capture
   date (UTC), the exact three capture commands, the coverage command, the
   `check <name>: <exit> <path>` log lines (or pasted output when run-check
   was unavailable), and the stage-2 transcript path.

## 3. Read-first list

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` —
  usage lines 16–21; stage functions; `CONSUMER` constant (~line 43).
- `.claude/hooks/tests/fixtures/composition-spine/recordings/README.md` —
  layout of each stage dir.
- `.claude/hooks/tests/composition-spine.test.ts` — which recorded paths the
  suite replays (STAGE2/STAGE6/STAGE10/FINALIZE consts ~line 127).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` —
  CLI arg names in the header (lines ~120–180 show the layout it expects).
- `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` — trust rule
  the capture relies on.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths: `.claude/hooks/tests/fixtures/composition-spine/recordings/**`
(via the capture driver — no hand edits) and your scratch dir under
`.temp/`.

Chunks that must land first: wave-1 code+docs (already in this worktree's
HEAD). Shared test resource: the trusted consumer
`/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-action` —
verify it is absent before starting; if it exists mid-capture by another
lane, stop and report, never delete or force it.

Interfaces:
- capture.ts args: `--stage <n>` as a SPACE-separated pair (line ~416 parses
  `process.argv.indexOf('--stage') + 1`), values `2|6|10`, run in order.
- Coverage scratch layout the gate expects:
  `<scratch>/composition-maps/templates/service.json` ← recordings/stage-2
  output; `<scratch>/project/src/data/pages/<slug>.json` ← recordings/
  stage-6 `output/page-data/services/*.json`; component library and root
  both point at
  `.claude/hooks/tests/fixtures/composition-spine/family/component-library`
  (holds `_component-map.json` + `sections/*.astro`).
- Command form:
  `node .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js
  --project-path <scratch>/project --composition-maps-path
  <scratch>/composition-maps --component-library-path
  .claude/hooks/tests/fixtures/composition-spine/family/component-library
  --component-root .claude/hooks/tests/fixtures/composition-spine/family/component-library`

## 5. Do-not, reasons and exceptions

- Never edit committed test expectation code (`composition-spine.test.ts`,
  fixture JSON under `test/`, runner scripts). Reason: workers edit no
  tests; refreshed recorded bytes are fixture state, committed under the
  Test-Change trailer. A red `composition-spine.test.ts` on your bytes is a
  mismatch returned to A with the failing test name and output.
- Never hand-edit files under `recordings/` — they come verbatim from
  capture. Reason: recorded bytes are evidence, not authored content.
- Never touch `consumer-action` if present or held; never pass
  permission-skip flags; trust check failure is a report, not a workaround.
  Reason: acceptance-consumer trust is operator-granted per path.
- Do not run `record-composition-spine.ts` or `akrogon verify`. Reason: the
  plan's implementation note binds criterion 3 to capture.ts; verify is A's.
- Do not stop processes by command-line pattern. If a capture session hangs,
  report it; `akrogon stop-run` applies only to akrogon `run` records.
- Set generous timeouts (3600+s) on capture runs — each launches a real
  `claude -p` skill session.
- Restating: capture-only changes, no test edits, no consumer force, no
  extra recorders; mismatch returns to A beat local fixes.

## 6. Ordered steps

Advisory size: ~3 capture runs + 1 scratch assembly + 2 checks + 1 commit,
~30 turns.

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun
   install --frozen-lockfile --backend=copyfile'`; `command -v claude`;
   confirm `consumer-action` absent. (AC1 prereq)
2. `akrogon run-check --name 'capture-stage-2' -- bun
   .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts
   --stage 2` (fallback: run directly if run-check fails to resolve the leaf
   in a detached worktree; paste full output into your report file). (AC1)
3. Same for `--stage 6`, then `--stage 10`. (AC1)
4. Check `shown` contract on the captured composition (AC2) with a small
   `node -e`/bun script over `stage-2/output/templates/service.json`.
5. Assemble the scratch project under `.temp/shown-prop-coverage/` and run
   the coverage command; expect `0 violation(s)`. (AC3)
6. `bun test .claude/hooks/tests/composition-spine.test.ts`. (AC4)
7. `git status` → `git add` only `recordings/`; commit
   `test(composition-spine): shown-prop recapture at <rev>` with a
   `Test-Change:` trailer per changed recorded path (message template:
   `Test-Change: <path> shown-prop-coverage leaf criterion-3 recapture at
   <rev>; session bytes refreshed, no expectation changed`). (AC5)
8. Write your report file
   `.temp/shown-prop-coverage/worker-report.md` with the section-8 lines,
   revision, date, commands, log paths, transcript path. (AC6)

## 7. Commands

- `bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts
  --stage 2` / `--stage 6` / `--stage 10` (timeout ≥ 3600s each)
- `node .claude/skills/dev-build-astro/scripts/verify-composition-coverage.js
  --project-path ... --composition-maps-path ... --component-library-path ...
  --component-root ...` (the form in §4)
- `bun test .claude/hooks/tests/composition-spine.test.ts`

## 8. Done-when, evidence and report

Done when AC1–AC6 hold: three captures green, shown contract verified,
coverage 0 violations, spine suite green, one committed change with
Test-Change trailers, report file filled.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
