# Sub-brief U2 — Composition chain trim

Worktree: /home/ivan/.akrogon/worktrees/framework/site-build-spine-trim-u2. Creation commit: a68771f027cb807fdd90e9891556d4f9f59483f2.

## 1. Goal

Trim the composition spine chain to important outcomes and trim its fixture folder. Decision IDs from the leaf plan: D1 (important-outcome definition and drop classes), D2 (ledger), D4 (planted reds), D5/D6 (fixture trim + transcript contract), D8 (validator hoist), D3 (junit diff). You own exactly these paths:

- `.claude/hooks/tests/composition-spine.test.ts`
- `.claude/hooks/tests/family-membership-spine.test.ts`
- `.claude/hooks/tests/extract-template-family-spine.test.ts`
- `.claude/hooks/tests/fixtures/composition-spine/`

Nothing else. You execute (never edit) shared readers listed in section 6.

## 2. Numbered acceptance criteria

1. The three test files are trimmed per the keep/drop plan in section 6; every drop/merge is ledgered.
2. After-trim junit run of each file is green; the normalized testcase-name diff vs the baseline XML matches the ledger exactly (no unledgered case vanished, none skipped).
3. `fixtures/composition-spine/` holds only files a reader or capture names, proven by the deletion run: every reader in section 6's list green after deletions. Transcripts stripped per the consumer contract with ≥70% byte reduction target per transcript.
4. T4 frozen paths byte-unchanged: `fixtures/composition-spine/live/**` (22 files) and `fixtures/composition-spine/family/ia/architecture.md` — sha256 verified against `implementation/baseline/t4-frozen-paths.txt` in the leaf folder at the end, every hash equal.
5. Validator hoist (D8): composition-spine invokes `arch-create-ia/scripts/check-page-plan.ts` over the committed family ia inputs at start position (beforeAll or first test); `family-membership.ts check` invocation hoisted to start position; both run once, not per-case.
6. Planted reds recorded: (a) corrupt one byte in `family/content/writer/service-pages/plumbing.md` copy → stage-6 byte-equality red; (b) drop one member from a recorded `pages[]` copy → stage-5 zero-findings red; (c) family-membership: remove one member from writer census copy → stage-1 red; (d) extract-template-family: alter one golden byte → byte-equality red. Each is a temporary in-place mutation, red output captured, then `git checkout` restore. Red proof logs go through `akrogon run-check --name u2-red-<label> -- <cmd>`.
7. No file added outside your owned paths; no capture script, capture input or `live/` file modified.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/composition-spine.test.ts` (whole file, ~2900 lines)
- `.claude/hooks/tests/family-membership-spine.test.ts`, `extract-template-family-spine.test.ts`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/inventory.md` — reader lists, transcript consumer contract, baseline counts
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/baseline/` — junit XMLs (`composition-spine.xml` 106 cases, `family-membership-spine.xml` 24, `extract-template-family-spine.xml` 3) and `t4-frozen-paths.txt`
- `.claude/workflow/scripts/lib/session-trace.ts` — checkChildTier exact reads
- One existing pattern to copy: the csp-spine file's collapsed recording-case shape (`.claude/hooks/tests/csp-spine.test.ts`) for how a collapsed tier+recording case reads.

## 4. Change list and needed interfaces

**Test trim** (three files). Binding definitions:

- KEEP an outcome if it is an objective pipeline result: a gate verdict, a finding/classification code, a required-field presence or shape of a produced artifact, byte/value equality of produced output, a refuse/stop behavior.
- DROP classes with reasons: R-DUP (same outcome proven by a kept case in this file), R-FORM (exact text/wording/format pin beyond a required field), R-DETAIL (internal step detail with no outcome consequence), R-REC (recording-hygiene pin), R-MERGE (several assertions of one outcome collapse into one case), R-STANDIN (stand-in substitution pins), R-SCRATCH (scratch-dir lifecycle bookkeeping).

Per-file keep/drop plan (binding, from plan §4.1/4.5/4.6 — follow it exactly; deviation is a mismatch):

**composition-spine.test.ts (106 → ~40)**: KEEP stage-table single merged check; stage-2 collapsed recording case (dispatch+skill+tier+DONE merged into one); `produced composition is template-composition-v1 service`; `every recorded section carries a contract-shaped binding`; vocabulary-manifest consumer-key case; all six stage-3 normalization cases; stage-5: `unmodified zero findings` plus one negative per distinct rule code (`broken-relation`, `unbound-unit`, `blank-shown`, `n1-unresolved`, `props-misfit`, `unresolved-ref`, `placeholder-target`, `binding-invalid`, `props-unavailable`) and one positive arm each for crossed-claims/link-CTA/ref-list — collapse the V11 P18 set from 8 to 2 (one positive crossed-claim, one negative), the literal-shape set (#643) to 1 merged case, media-asset cases to 1, the cta negative set (~8) to one per distinct rule; `CLI derives shared-source consumers`; `CLI prints unmatched writer unit as EVIDENCE`; stage-6 byte-equality cases; stage-6 envelope case one copy (drop the stage-10 duplicate); stage-7 both; stage-10 collapsed recording case + `output page reads derived data` + handoff root-route + getStaticPaths (drop spec-members pin, R-DETAIL); finalize: `drafted handoff binds ia_path`, `Gate 0 read the IA`, `recorded run finishes with gates passing`, collapsed tier case (drop `resolver draft RESOLVED`, R-DUP); landing: prep-plan classification, composed-page verdict, gates-pass verdict, collapsed tier case (drop `names copy recording` and component-exists pins, R-REC/R-DETAIL); stage-9: zero-findings positive + one negative per action rule not already covered in stage 5 (drop the `placeholder-target` duplicate); flagged-CLI clean-run case; stage-11 both; stage-12 all (each is a distinct classifier outcome); component loader: needs-creation, inline, matched-unreadable, root-resolution cases.

**family-membership-spine.test.ts (24 → ~14)**: KEEP recordings-index, stage-1 manifest members, stage-1 batch assignments+fit, stage-2 writer census, stage-4 resolver, writer/composer tier collapsed to ONE case covering both recordings, wireframe-briefs propagation, all stage-8 hero cases (merge the two negative H1/H2 arms into one case). DROP all stand-in cases (R-STANDIN).

**extract-template-family-spine.test.ts**: unchanged — all 3 kept.

**Fixture trim** (`fixtures/composition-spine/` — 283 files, 7.1MB; transcripts are 6.4MB):

1. Transcript strip: rewrite every `transcript*.jsonl` keeping exactly: per-entry `type`, `agentId`, `sessionId`, `effort`, `message.model`; plus `message.content` blocks ONLY for entries a test inspects — in this folder that is the finalize transcript's IA-read `tool_use` Bash entry (needs `type`, `id`, `name`, `input.command`) and its paired `tool_result` (needs `tool_use_id`, `is_error`, `content`). Grep your own three test files for `transcriptEntries`/`transcript` usages first and keep exactly what they read. Strip everything else. Target ≥70% byte reduction per transcript.
2. Static scan then deletion run: candidates with no reader in the reader list are deleted; then every reader test in section 6 runs green. Red implicates a deleted file: restore it (`git checkout`), ledger as read.
3. Survivors: exactly files a reader/capture names or deletion-run-proven read. Do NOT delete anything under `live/` or `family/` that capture scripts read — the T4 freeze covers `live/` entirely (22 files) and `family/ia/architecture.md`; those paths are untouchable. `family/` beyond architecture.md is trimmable only if no reader consumes it — the family test cluster reads materialized copies; determine file by file.
4. Capture scripts under `fixtures/composition-spine/scripts/` are byte-frozen (T4: capture scripts byte-unchanged).

**Validator hoist**: in composition-spine.test.ts, add a start-position invocation (beforeAll) running `bun .claude/skills/arch-create-ia/scripts/check-page-plan.ts` with `--ia`/`--plan` over the committed family inputs the spine replays (read the CLI's usage first; if it cannot apply to these inputs, do not patch — ledger the gap instead). Hoist the `family-membership.ts check` invocation to start position in composition-spine and family-membership-spine. These are the only test-file additions allowed beyond trim edits.

**Interfaces**: junit baseline XMLs at the leaf-folder baseline path; `akrogon run-check --name <label> -- <cmd>` for every evidence run; ledger file you write at `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/kept-spines/site-build-spine-trim/implementation/ledger-u2.md`.

## 5. Do-not, reasons and exceptions

- Do not write new test files or new permanent tests — the standing design forbids it; the only allowed additions are the validator-hoist invocations inside existing files. Exception: none.
- Do not edit any file outside your owned paths — shared readers are executed, never modified. Exception: none; a red shared reader caused by your deletions means restore the file, never fix the reader.
- Do not modify or re-record any capture script, `live/` content, or recording provenance — byte-frozen by T4. Exception: none.
- Do not weaken an assertion to make a red green — a red you cannot explain is a mismatch returned to A with evidence. Exception: a revised brief from A.
- Do not run the record/capture scripts — they make paid live calls. Exception: none.
- Never run any `git stash` subcommand — every worktree shares one stash; to set work aside commit it as WIP and before returning run `git reset --soft <creation commit>` and make the unit's single returned commit.
- Run commands unattended: no waiting on a human, no poll/sleep loops; a slow command runs once in the foreground with the timeout above its expected run time. Re-express a harness denial inside the same grant (simpler single command, configured runner); never work around secret/.env/grant rules; if no permitted formulation answers, return a mismatch with the denial verbatim. Reason: no human answers a seat's command.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.
- The mutation runs for planted reds are temporary in-place edits restored with `git checkout` immediately after capture — never committed.

Restated: freeze violations, scope violations and assertion weakening are never acceptable; the only escape is a mismatch return to A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in your worktree. Read inventory.md and baselines.
2. Grep the three test files for transcript/fixture reads; write the exact keep-list per transcript and per fixture dir into your working notes.
3. Trim the three test files per the binding plan. Run each trimmed file green via `akrogon run-check --name u2-after-<file> -- bun test --isolate --reporter=junit --reporter-outfile=$TMPDIR/u2-after-<file>.xml ./<path>` (criterion 1, 2 evidence).
4. Normalize both junit XMLs per file (strip time/line attributes, sort testcase names, keep pass/fail) and diff vs baseline; the diff must equal your ledger exactly. Paste the diff summary into the ledger (criterion 2).
5. Validator hoist edits; run the tamper-red proof: corrupt one byte in `family/ia/page-plan.yaml` (in place), run the spine's first test red, capture, `git checkout` restore (criterion 5 evidence).
6. Planted reds (a)-(d) per criterion 6 — in-place mutation, capture red, restore, verify `git status` clean of fixture changes after (evidence: run-check logs).
7. Transcript strip; deletion run: delete candidates, run every reader green: the three spine files plus `client-voice-spine.test.ts conditional-consumer-ts-binding.test.ts family-artifact.test.ts family-resolver.test.ts family-secondary-conflicts.test.ts batch-lane-fixtures.test.ts extracted-entries-regressions.test.ts finished-site-review.test.ts heading-only-ref.test.ts page-data-guidance.test.ts receiving-contract-draft.test.ts recording-driver-cleanup.test.ts recording-driver-inputs.test.ts removal-pins.test.ts wireframe-readers-move.test.ts` under `.claude/hooks/tests/` and `.claude/skills/dev-build-astro/test/section-reader.test.ts` — run each as `bun test --isolate ./<path>` through run-check (criterion 3 evidence). csp-spine.test.ts is NOT yours to run — U4 owns it this wave; note it for A.
8. T4 hash re-verification script over your folder's frozen paths vs baseline manifest (criterion 4 evidence).
9. Write ledger-u2.md with every KEEP/DROP/MERGE line, deleted/restored fixture files with reasons, transcript strip byte counts before/after, red-proof log paths.
10. `git reset --soft <creation commit>` + single commit; commit message ends with `Test-Change:` trailers for each of the three test files (one per line, naming the file, source: leaf plan D1/D8/D9 trim, reason). Fill the report lines below.

Advisory size: about 4 files plus fixture deletions and under 120 turns; clearly beyond returns a mismatch.

## 7. Commands

- `bun test --isolate --reporter=junit --reporter-outfile=<path> ./.claude/hooks/tests/composition-spine.test.ts` (same shape for the other two files)
- Reader tests: `bun test --isolate ./.claude/hooks/tests/<reader>.test.ts` per file
- All evidence runs through `akrogon run-check --name <label> -- <cmd>`; cite the printed `check <label>: <exit> <path>` lines. Never `akrogon verify` — that is A's.

## 8. Done-when, evidence and report

Done when all criteria hold with pasted run-check citations, the ledger file exists, one commit carries everything. Report fills these lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
