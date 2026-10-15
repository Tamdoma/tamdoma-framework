# Plan: pass-two-review-notes

Debate is off (`debate: "no"`); synthesis is direct from brief + design.
Grounding gap: `akrogon.yaml` configures no `grounding.index`; grounded on the
design's owned surfaces and `learnings/LESSONS.md` instead.

## Decisions

- D1. Completion gate is a script, not prose: new
  `.claude/skills/test-audit-backlink-portfolio/scripts/check-analysis-completion.ts`
  is the single binding authority. `bun <script> --run-root <dir>` exits 0 when
  every required file exists, is non-empty, well-formed, clean and sha256-bound;
  exits 1 printing one `missing|invalid|bound-fail|status|findings` line per
  failing artifact with the artifact path. `phases/whole-skill-analysis` calls
  it as the analysis exit gate after both validators.
- D2. Per-report result files live at `[run_root]/analysis/`:
  `validation-pass-1-team.json`, `validation-pass-1-client.json`,
  `source-citation-team.json`, `source-citation-client.json`. Shape
  `{report, status, findings, report_sha256}`; `findings` carries the existing
  `AntiAiSmellFailure` / `SourceCitationCheckFailure` records. `status` is
  `"pass"` only when findings is empty.
- D3. Notes keep the existing run-root names `pass-2-note-team.md` /
  `pass-2-note-client.md`, gain a YAML frontmatter `report_sha256` field as the
  first line block, then located concerns with suggested rewrites or an
  explicit no-concerns conclusion. Severity advisory; missing or empty notes
  fail analysis.
- D4. Pass-2 removal is total in the four contracted surfaces: `Pass2Verdict`,
  `Pass2Finding`, the sonnet/temperature/`max_tokens`/`structured_output`
  runtime block, the HALT-mode paragraph and message, `PASS_2_MEDIUM_HIGH`,
  `PASS_2_STRUCTURED_OUTPUT_INVALID`, `REQUIRED_HALT_FIXTURES`,
  `PASS2_STABILITY`, `PASS2_HALT_MESSAGE`, `pass2_proof()`, the `blocked`
  verdict branch in `verify-validation-fixtures.py`, the `blocked` expected
  verdicts and `pass-2-stability.json` fixture. No skip branch anywhere.
- D5. `finalize/promote-deliverable` exclusion verification and
  `smoke-promotion.ts` `unknown` top-level enumeration learn `analysis/` as an
  excluded subtree (same status as `raw/`); otherwise a real run HALTs
  `unknown-top-level-artifact`. `createRun` writes `analysis/` result files so
  the smoke mirrors the live layout.
- D6. Real-call proof per standing design: one recorded `claude -p` session
  (`launchSkillSession`, lane consumer seeded by rsync per the
  `composition-spine` capture pattern, `skipPermissions: false`) executes the
  changed validator + note instructions on the existing
  `validation/anti-ai-smell/01-clean-both-reports` corpus reports in a scratch
  run folder. Outputs + session record land under
  `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pass-two-review-notes/`
  with source, revision, date, command. The completion checker's clean case
  replays those recorded artifacts; the dirty-tree gate is avoided by seeding
  the consumer, not by committing mid-unit.
- D7. Fixtures 01 and 10-13 lose their `blocked` verdicts. They become `pass`
  only if their reports are pass-1 clean; any report carrying pass-1 failures
  becomes `fail` with real pass-1 records or is deleted. Verifier and INDEX.md
  updated to match; the decision is recorded against actual `anti_failures`
  output per fixture.
- D8. Env: no new credential. `claude` CLI availability for the capture is
  already proven (`readiness.yaml` proof, operator Claude Code login,
  `claude` 2.1.296). `env_names: []`; nothing in `Missing:` blocks a criterion.

## Read-first paths

- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/source-citation-check.md`
- `.claude/skills/test-audit-backlink-portfolio/SKILL.md` (validator table rows)
- `.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md` (Analysis -> Review handoff)
- `.claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts` (script style, `unknown` enumeration)
- `.claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py` (`pass2_proof`, `verify_case`, REQUIRED_HALT_FIXTURES)
- `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/validation/INDEX.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md` (step 9, exclusions)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `buildArgv`)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` + `recordings/README.md` (lane-consumer seeding, recording layout, meta.json convention)
- `package.json` (`test:backlink-*` lines ~141-148, `framework:verify:rest-b`)
- `.claude/workflow/scripts/run-test-changed.ts` + `test-changed-ownership.json` (auto-detection via `.claude/skills/<name>/` path; no entry needed)

## Interfaces

- `check-analysis-completion.ts --run-root <abs>` -> exit 0 / exit 1 + `FAIL <kind>: <path>` lines; kinds: `missing`, `empty`, `invalid`, `status`, `findings`, `sha-mismatch`.
- Result file: `{"report": "report-team.md"|"report-client.md", "status": "pass"|"fail", "findings": [...], "report_sha256": "<64-hex>"}`.
- Note frontmatter: `report_sha256: <64-hex>` inside leading `---` block.
- Recording meta: `kit/fixtures/recordings/pass-two-review-notes/meta.json` = `{source, revision, date, command}`; `README.md` names capture+recapture command.

## Checklist

### Wave 1

- U1 `scripts/check-analysis-completion.ts` — owns the new script. Implements
  D1/D2/D3 bindings. No shared test resource; depends on nothing.
- U2 Contract docs — owns `subroutines/validation/anti-ai-smell.md`,
  `subroutines/validation/source-citation-check.md`, `SKILL.md` table rows,
  `subroutines/phases/whole-skill-analysis.md`, blueprint
  `backlink-portfolio-audit.md`, `subroutines/finalize/promote-deliverable.md`.
  Applies D3/D4/D5 + notes-at-review handoff. No shared test resource;
  depends on nothing. (Runs in parallel with U1.)

### Wave 2

- U3 Fixture cleanup + real-call capture — owns
  `kit/fixtures/validation/anti-ai-smell/` fixture edits (01, 10-13,
  `pass-2-stability.json`), `verify-validation-fixtures.py`, fixture `INDEX.md`,
  `scripts/capture-analysis-validation.ts`,
  `kit/fixtures/recordings/pass-two-review-notes/` (all new files), and
  `smoke-promotion.ts` (`createRun` analysis files + `unknown` exclusion).
  Depends on U2 (instructions must exist before capture; D6). Shared test
  resource: operator `claude` login session.
- U4 Completion test wiring — owns `scripts/verify-analysis-completion.ts`
  (driver: builds tmp run folders from recorded artifacts, asserts
  exit-code+line contract per case including one deliberate break) and
  `package.json` (`test:backlink-analysis-completion` + `rest-b` entry).
  Depends on U1 (the checked script) and U3 (recorded seeds). 

### Wave 3

- U5 None — merge U4 into wave 3 if U3's recording lands late; otherwise U4
  joins wave 2's tail. Kept sequential after U3 regardless.

## Wave plan

W1: U1 + U2 (disjoint paths). W2: U3. W3: U4.

## Criteria -> proof

| # | criterion | proof command | failure it catches | size | rerun trigger |
|---|---|---|---|---|---|
| 1 | clean pair + notes + 4 results bound -> pass | `bun .claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts` (clean case replays `kit/fixtures/recordings/pass-two-review-notes/`) | script accepts unbound or missing artifacts; recording contract drift | seconds | any edit to `scripts/check-analysis-completion.ts`, `kit/fixtures/recordings/pass-two-review-notes/`, or validator subroutine docs |
| 2 | pass-1 hard-fail or citation failure fails check with the finding | same command (fail-status case + non-empty-findings case; recorded fail artifacts come from an edited report in the scratch run, not a second session) | script ignoring `status`/`findings` | seconds | same as 1 |
| 3 | missing/empty note or result, or sha mismatch, fails + names file | same command (missing-note, empty-result, sha-mismatch cases assert the named path appears in output) | silent acceptance of absent/stale artifacts | seconds | same as 1 |
| 4 | no Pass2Verdict/schema/model-temp contract/HALT/gate, no skip branch | same command (surface scan of the four contracted docs + verifier + fixtures dir for banned tokens: `Pass2Verdict`, `Pass2Finding`, `structured_output`, `structured output`, `temperature`, `max_tokens`, `VALIDATION_BLOCKED`, `PASS_2_MEDIUM_HIGH`, `PASS_2_STRUCTURED_OUTPUT_INVALID`, `REQUIRED_HALT_FIXTURES`, `PASS2_STABILITY`, `mode.*halt`) | residual blocking pass-2 contract or a skip branch | seconds | any edit to the four surfaces or `verify-validation-fixtures.py` |
| 5 | notes never promoted | `bun run test:backlink-promotion-smoke` (existing; strengthened by `createRun` writing `analysis/` so unknown-artifact detection mirrors the live layout) | `analysis/` flagged unknown at promotion; note leak into pack | seconds | edits to `smoke-promotion.ts`, `promote-deliverable.md`, or run-folder layout |

## Planned tests (this pass, red-first)

- `scripts/verify-analysis-completion.ts` (new): proves criteria 1-4. Cases:
  clean replay (1); fail status + non-empty findings (2); missing note,
  empty note, missing result, malformed result JSON, sha mismatch — each
  asserts the named path in output (3); banned-token scan of the four
  surfaces (4). Intended red at this pass: `check-analysis-completion.ts`
  does not exist -> every case exits nonzero without the pass line, and the
  banned-token scan still finds `Pass2Verdict`/`VALIDATION_BLOCKED` in the
  docs. Recording fixtures absent at plan time -> clean/fail cases carry an
  explicit `missing recording seed: <path>` precondition failure (still red).
- `test:backlink-validation-fixtures` goes red at this pass only through the
  fixture edits landing in U3, not at plan time; existing `blocked` proofs
  stay green until then.
- `test:backlink-promotion-smoke` stays green at plan time (exclusions already
  name pass-2 notes); U3's `analysis/` write is covered by the same script.

Observed red at plan.synthesis, `bun .claude/skills/test-audit-backlink-portfolio/scripts/verify-analysis-completion.ts` -> exit 1, 25 failures: banned-token hits in `anti-ai-smell.md` and `verify-validation-fixtures.py`, `pass-2-stability.json` still present, and six `missing recording seed` lines. That is the intended red for criteria 1-4: the checker script does not exist, the banned contract is still in the docs, and the recorded seeds are not captured yet.

## Implementation notes

2026-10-12, constraints discovered after planning:

- U4 landed at plan.synthesis (verify-analysis-completion.ts + package.json
  committed at e9f6183ba); remaining units are U1 (checker + smoke-promotion),
  U2 (contract docs), U3a (fixtures + verifier + corpus INDEX) in wave 1, U3b
  (capture + recordings) in wave 2.
- Seed reports for the recording are `validation/anti-ai-smell/01-clean-both-reports/`
  report-team.md + report-client.md: they compute clean under both validators'
  current verifier logic. `source-citation-check/01-clean-both-reports` reports
  trip the crude `--` density proxy through table separator rows.
- The recorded session runs a prompt stage (not a Skill dispatch): the skill's
  own route resolves to the whole analysis, far past the changed stage. The
  launch passes `allowedTools` for file tools, reads the two subroutine docs,
  and writes the six artifacts into a consumer lane dir.
- Consumer path: `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-pass-two-review`,
  lane-dedicated (siblings are raced); `acceptConsumerTrust` runs before
  `createAcceptanceConsumer` because the path is fresh (satellite pattern).
- Fixture 10-13 disposition rule (D7): keep only fixtures whose reports
  produce real pass-1 failures under the verifier's anti_failures; rename the
  dir to drop `pass-2-`; delete fixtures whose reports are pass-1-clean
  (redundant with 01).
- Commit order inside U3b's lane is safe because capture reads the lane's
  committed HEAD via git archive; U2's docs must be cherry-picked to the lane
  before capture runs.

2026-10-13, implement pass:

- U1 (e597dfe12: checker + smoke-promotion analysis/ handling) and U3a
  (807971739: fixtures 10-13 deleted after anti_failures confirmed all four
  pass-1-clean, verifier stripped, INDEX updated) landed on the lane before
  this pass. Remaining work regrouped to U2 (contract docs) then U3b
  (capture + recordings); one unit per wave, so the run executed
  serial-solo with no sub-briefs.
- The session is a prompt stage per the note above; `verify-analysis-
  completion.ts` expects the six artifacts under
  `kit/fixtures/recordings/pass-two-review-notes/run-artifacts/` and copies
  reports itself from the 01 fixture, so recorded report_sha256 values must
  bind to the 01 reports byte-for-byte (enforced inside the capture
  script's verifyArtifacts before anything is recorded).
- A new `test:backlink-*` package.json script must be registered in
  `.claude/workflow/scripts/test-changed-ownership.json` or the
  `test:changed-reads` stage of `framework:verify:cheap` fails
  (`resolves repoAll; mark it "always"`). Discovered when cheap went red;
  fixed in the leaf diff. Biome lint output in that suite is pre-existing
  warnings (1954 on base) and does not fail the stage.

## Notes and limits

- `analysis/` subtree under run_root is new; promote-deliverable's
  `unknown-top-level-artifact` and `smoke-promotion.ts`'s `unknown` filter
  both grow an `analysis/` exclusion or real runs HALT (D5).
- Fixture 10-13 verdict flips are decided by running `anti_failures` over
  their existing reports during U3 (D7), not assumed pass.
- The completion script is the only runtime; validators keep emitting
  HALT/VALIDATION_FAIL on their own failures, and the script's failure
  becomes the analysis exit signal via `whole-skill-analysis`.
- No new env var, no paid call except the single `claude -p` capture (D6/D8).
- Operator reads both notes at `backlink-review`; approval status itself
  stays with phase-lifecycle (excluded).
