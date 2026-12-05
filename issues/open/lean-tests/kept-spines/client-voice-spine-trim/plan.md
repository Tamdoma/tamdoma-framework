# Plan: client-voice-spine-trim

## Read-first list

- `brief.md`, `design.md` (this leaf)
- `.claude/hooks/tests/client-voice-spine.test.ts` — the six-stage spine, 129 cases
- `.claude/hooks/tests/client-voice-spine-adaptations.test.ts` — 4 cases, post-capture adaptation provenance
- `.claude/hooks/tests/fixtures/client-voice-spine/replay.ts` — shared helpers 7 other test files import
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` — T4 byte-protected capture script and its inputs
- `.claude/hooks/tests/fixtures/client-voice-spine/README.md`, `local/README.md`, `satellite-write/README.md` — per-area fixture contracts
- `issues/chart/lean-tests/forks/fixtures.md`, `forks/cut-rule.md`, `forks/split.md` — binding forks
- `learnings/LESSONS.md` — capture harnesses patch the exact mandated surface; nothing writes inside a deleted scratch; NODE_ENV must not leak into spawned builds
- `docs/reference-index.md` — hooks/workflow/testing references
- `/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md` — spine definition, recorded-output rule

## Decisions

### D1 — Kept-set rule and case-trim ledger

Rule (planner's model choice, standing-design spine line): a spine case stays when its asserts hold a gate verdict, a finding code, or a required field of the pipeline outcome its lane records. It goes when every assert is one of:

- (a) a recording-shape assertion (meta.json key shapes, session-label lists, cost/token counter presence) whose facts the T5 stamp audit already reads out of the same file. Stamps exist so the reviewing seat reads them; re-asserting their shape per lane is test stacking.
- (b) a pure transcript text scan (presence/absence of strings in transcript JSON) with no behavioral check in the same case. Transcript fidelity degrades under D2 compaction (tool_result truncation), which turns a weak scan into a vacuous one; an objectively vague scan that no longer sees its evidence is worse than no scan.
- (c) an instrument self-test whose instrument is deleted with the scan cases in (b).

Dropped cases (titles as committed at base `4726897681`), ledgered with the reason letter above:

| Case | Reason |
|---|---|
| `the worker context and assistant text carry no retired name, path or word cap` (stage 4 website lane) | b — asserts live in the `user`-entry prompt and hook attachments; every other lane outcome for this batch is behavioral and stays |
| `(c) recorded child transcript and handoffs carry no ban list or reroll text` (satellite lane) | b — scan-only; (b) in the same describe checks the briefs themselves and stays |
| `the child transcript names no retired method` (pitch accept) | b — scan-only |
| `copy-execution child transcript carries no formula stock` (landing happy) | b — scan-only |
| `retiredNameHits flags a retired name in synthetic text` | c — the helper's last consumer is the dropped scans |
| `retiredNameHits matches acronyms case-sensitively on word boundaries only` | c |
| `retiredNameHits flags the retired library filename` | c |
| `local capture metadata names the capture command, a 40-hex source revision, a date on or after the tie rule and the seven sessions, with no post-capture edit` | a — the stamp facts are the T5 audit's input; `no post_capture` key and tie-rule date are stamp-shape |
| `meta.json records the real capture-website.ts --case spec-sections run: prep, one write slot, verify` | a — capture_command and revision are T5 facts; the sessions-label list is stamp shape. The lane's existence is proven by its behavioral cases reading the same dirs |
| `meta.json records the real capture-website.ts --case unique-pages run: prep, write slots, verify` | a — same |
| `review/website meta records the real capture invocation, with --lanes website` | a — same |
| `meta.json records one test-verify pin and a 40-hex source_revision` (stage 6 (d)) | a — same |
| `meta.json records the head revision and every session ran at its recorded tier` (ecommerce, per case) | split — the tier half is a tier-check sibling of the kept tier pattern; the head-revision half is (a). Drop the whole case: the tier facts are meta reads the T5 audit covers, and no ecommerce outcome is a model/effort verdict (prep/write/verify behaviors are the per-case batch-lane, sync and review cases, which stay) |
| `scripts.json records exactly the consumer steps this case reached` (ecommerce, per case) | borderline — kept. It is the structural proof each case covers the steps its verdicts are asserted over (coverage integrity, function check), not stamp shape. Rationale recorded for review |

Kept: everything else, including every `checkChildTier` tier case (the objective model/effort verdict that makes a replay what its stamp claims; without it the stamp audit reads facts nothing enforces), the `spine checkers` cases for `REVIEW_PLANTS`/`applyReviewPlants`/`compareLane`/`plantResults`/`ownershipErrors` (instrument self-tests of instruments the review lanes and pitch case still use — cheap, objective, permanent proofs that the planted-review mechanism the spine depends on is intact), and the `local research logs calls and times` case (cost/duration evidence presence is a function check on the paid-run record, not a quality judgment).

Any case the implementer finds is scan-only or meta-shape and missed above joins this table with its reason letter; any case in this table found to contain a behavioral verdict on closer reading returns to kept with the finding recorded. Each such adjustment is a ledger line, never silent.

Adaptations file: all 4 cases keep; no scan-only or meta-shape case among them (they assert transform reproducibility byte-for-byte and diff freshness — the adaptation contract itself).

### D2 — Transcript compaction contract (compact tool-event files)

Applied to every `transcript*.jsonl` under `fixtures/client-voice-spine/` in place, one sweep, before the spine trim. Whitelist transform, no free-form editing:

1. Drop entire entries whose `type` is `api-request`, `api-request-blob`, `api-request-shape` or `data-flow-records`. Verified across the corpus: no tracked test reads these types; they are wire echoes (12.5 MB) and per-request envelopes (1.2 + 1.6 MB).
2. Drop `attachment` entries unless `attachment.type` starts with `hook_` — harness scaffold (skill listings, instructions, environment, snapshots) no scan reads; the worker-context scan explicitly selects `type === 'user' || type === 'assistant' || hook_* attachments`.
3. Strip `rendered` from surviving attachments (it is a re-render of the same payload).
4. Strip harness bookkeeping keys on all surviving entries: `wireToolInputs`, `advisorModel`, `requestedModel`, `cwd`, `gitBranch`, `permissionMode`, `userType`, `version`, `isSidechain`, `isApiErrorMessage`, `apiMetrics`, `cacheControl`. Verified: `wireToolInputs`/`requestRef`/`apiBlockIndex` have no reader outside fixtures; `agentId`, `sessionId`, `uuid`, `parentUuid`, `timestamp`, `message`, `requestId`, `permissionDecision` stay (checks read or may read them).
5. Drop `thinking` content blocks from assistant `message.content` arrays (1.9 MB; no test reads thinking blocks; confirmed zero grep hits across the corpus).
6. Cap `tool_result` content: string content and `.content[].text` truncated at 2048 bytes with the suffix `\n...[trimmed N chars]`. Anything a test asserts — allocate parse blocks (`allocateRequestOf` output is small), verify script outputs, EXHAUSTED/UNRESEARCHED lines — is far under the cap. The 87 KB initial prompt entry is a string `user` message, not a `tool_result` block, so injected subroutine text survives uncapped.
7. Cap `Write`/`Edit`/`MultiEdit` tool_use text (`input.content`, `old_string`, `new_string`, `edits[]`) at 4096 bytes with the same suffix. Verified: no test byte-compares write content against snapshots; the byte-identity cases compare the on-disk snapshot files. Largest write payloads (19–22 KB voc/facts files) lose their tails only.

Measured effect (script run over all 69 transcripts): 44.9 MB → 10.4 MB, zero files over 512 KB (largest 450 KB). `log-ms` timing and token fields inside `api-request` entries die with rule 1 — verified no reader parses them (the cost assertions read `meta.json`/`session.json`, not transcripts).

Malformed or unparseable lines pass through byte-unchanged (fail-safe, never silent: the spine's JSON.parse of every line would fail the suite on corruption).

Risk and its verdict: this is a lossy transform of immutable recordings, accepted because the design's fixtures fork mandates "compact tool-event files" and Chronicle's evidence (compact envelopes caught 100% of mutants, full replays 0%). The deletion run (U4) over all 34 readers is the concrete verdict; if a reader goes red on a compaction-specific loss, the report ledgers it and the class is restored or the case adjusted under D1's ledger rule.

### D3 — Fixture deletion candidates (beyond compaction)

The per-file deletion scan in U4 is the proof. Static pre-scan findings the scan is directed at:

- `local/rebuild/` (80 KB) — rebuild-only sources. No tracked test reads it; `capture-local.ts` does not read it; the rebuild commands in `local/README.md` are a manual operator procedure, not a runner. Deletion candidate; the README rebuild section is updated to name the loss, or the scan refutes the candidacy.
- Everything else is either reader-named or protected. Duplicates like `research-after.md` ×5 copies and `unit-outcomes.json` copies are byte-identity proof pairs or capture inputs — D4's rule decides, never a scan heuristic.
- No re-record, no stamp patching (design exclusions).

### D4 — Non-removable duplicate rule (T3)

A duplicate file is removable only when: no tracked test, capture script or runner reads either copy at its path, or the two paths are never both named and one copy is unread. `wireframes/overrides.yaml` and `rewrite/wireframes/overrides.yaml` under `website/inputs` are byte-locked by T4 (capture-website copies both into consumers) — exempt as capture-named. Snapshot copies across local s1/s2/s3 are the byte-identity proof material the spine compares — exempt as reader-named. The report's dedupe section lists each same-bytes pair found in the kept tree and names its reader or capture line, or the reason it is neither and stays anyway (there should be none).

### D5 — T4 byte-protection list (capture-website.ts and every input it reads)

Statically derived from `capture-website.ts` consts and copy logic; the implementer verifies by reading each copy call site. Byte-unchanged (git-diff empty on the leaf branch):

1. `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` itself
2. `website/business/**` (recursive copy into consumers — also read by capture-local, capture-research)
3. `website/inputs/**` (recursive copy — includes `refine/`, `repair/`, `rewrite/` incl. `saved-source/` removed only inside the consumer copy, `spec-sections/business/`, `unique-pages/business/`, and both `wireframes/overrides.yaml` copies)
4. `research/build/01-research/research-after.md` (`RESEARCH_SOURCE` seed write)
5. `ecommerce/business/**`, `ecommerce/inputs/**`, `ecommerce/records/**`, `ecommerce/pages/**` (record/page variant copies)
6. `.claude/hooks/tests/fixtures/composition-spine/live/design-system/tokens.yaml` — outside the owned folder; the leaf must not touch it (it does not), recorded here so the deletion scan does not misread it as ours
7. Per-case consumed workspace trees: `website/happy/artifacts/...` (rewrite/verify chains read prior case outputs). Read at capture time — input files in the T4 sense — but they are recordings, not seed inputs; compaction (D2) does not touch them because they contain no `transcript*.jsonl` outside the session dirs, and the session dirs of `website/happy` are what stage 3/4 replay reads anyway. The report lists which case trees `capture-website.ts` reads with their copy call sites; only files never read in any capture path are deletion candidates.

`scripts/operator-values/**` (capture-landing inputs), `scripts/fixtures/wireframe.md` and the other capture scripts are inputs to other drivers — byte-locked under the same rule because `bench-parallel.ts` and the drivers read them, and the report lists them.

### D6 — T5 validator map (the "Open for the plan: which prep script applies" answer)

Spine-start validator step: the three-case describe `spine start: committed capture inputs pass their existing validators` written at plan time (committed, green, red-proven below). Validator map:

| Committed input | Owner skill validator | At spine start |
|---|---|---|
| `research/<case>/01-research/research-after.md` (the voc file every replay case's prep consumes downstream) | `write-research-voc/scripts/check-voc-research.ts` | yes — runs over all 4 cases, expects `usable` |
| `local/recording/snapshots/s1/business/facts/local.md` (the facts file every local prep step reads) | `write-research-voc/scripts/check-local-facts.ts` | yes — expects `usable` |
| `satellite-write/seed/**` | `write-satellite-content/scripts/prepare-briefs.ts` (the owning skill's existing prep; a tampered seed fails it or produces divergent briefs) | yes — fresh `makeRepo()` + `prepare()`, expects non-empty briefs |

Inputs with no existing validator — report ledger, no validator built (T5): `website/business/**` shape beyond voc/facts (info.md, voice.md, records), `website/inputs/**` wireframes/page-plan/meta-mapping (the wireframes are script-built per `local/README.md`'s rebuild and gate-checked only in that manual rebuild, not by a committed-input validator), `landing-inputs/**`, `scripts/operator-values/**`, `recordings/stage-4-pitch/*/inputs/**` (the spine's `ownershipErrors` helper is spine-internal, not an owning-skill prep validator), `ecommerce/**` inputs, `review/*/before` trees (produced artifacts, not capture inputs), `local/inputs/**` and `local/sab-inputs/**` wireframes.

For each ledgered input the implementer confirms the gap by grepping the owning skill's scripts for a validate/check entry point that accepts that input shape; a found validator moves the input into the spine-start step instead (that is applying the criterion, not new machinery).

### D7 — Skip audit

Static scan at base: zero `test.skip`, `test.todo`, `test.if` or `describe.skip` in either spine file. The brief's skip line is already satisfied by the spine's load-time `expect(existsSync)` recording gates. The ledger states this with the grep output; the T2 before/after comparison confirms zero skips in both runs.

### D8 — Deletion run command and reader list (T3)

Reader list (34 tracked test files naming the folder, `git grep -l client-voice-spine -- '*.test.ts'` at base, wait-bucket tests included):

```
.claude/hooks/tests/capture-bench-flags.test.ts
.claude/hooks/tests/capture-ecommerce.test.ts
.claude/hooks/tests/capture-failure-layouts.test.ts
.claude/hooks/tests/capture-failure-mode.test.ts
.claude/hooks/tests/capture-local-staging.test.ts
.claude/hooks/tests/capture-review.test.ts
.claude/hooks/tests/check-writing-pages.test.ts
.claude/hooks/tests/client-voice-spine-adaptations.test.ts
.claude/hooks/tests/client-voice-spine.test.ts
.claude/hooks/tests/composition-spine.test.ts
.claude/hooks/tests/landing-composition.test.ts
.claude/hooks/tests/landing-writer-voice.test.ts
.claude/hooks/tests/local-area-facts.test.ts
.claude/hooks/tests/map-unit-types.test.ts
.claude/hooks/tests/pitch-capture-cleanup.test.ts
.claude/hooks/tests/record-design-step-timing.test.ts
.claude/hooks/tests/recording-driver-inputs.test.ts
.claude/hooks/tests/record-satellite-write-stage.test.ts
.claude/hooks/tests/removal-pins.test.ts
.claude/hooks/tests/review-copy-edit.test.ts
.claude/hooks/tests/scratch-root-inventory.test.ts
.claude/hooks/tests/spec-record-pointers.test.ts
.claude/hooks/tests/unit-path-authority.test.ts
.claude/hooks/tests/website-rewrite.test.ts
.claude/hooks/tests/website-writer-voice.test.ts
.claude/hooks/tests/write-review-copy-pin.test.ts
.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts
.claude/skills/_shared/libraries/landing-census.test.ts
.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
.claude/skills/write-satellite-content/test/direction-instructions.test.ts
.claude/skills/write-satellite-content/test/expected-work.test.ts
.claude/skills/write-satellite-content/test/verify-network.test.ts
.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts
integrations/tests/lens-closure-proof.test.ts
```

"Same output" per test file: bun's pass/fail count line and `expect() calls` count, per file, before and after. Cases that are red before stay acceptable only when red after with the same test titles failing (adjacent unmerged audit leaves are expected to have reds — the compare, not green, is the criterion). Where output format lacks per-file attribution in a combined run, each file runs with its own `-t`-less invocation `bun test --timeout=30000 --isolate <file>` and the per-file summary is recorded. This honors "differs only by ledgered cases" for the spine pair and "same output" for the other 32.

Deletion scan procedure: build a corpus of all tracked `*.test.ts`, `*.ts` under `.claude/hooks/tests/fixtures/client-voice-spine/scripts/`, `.claude/scoreboard/*.ts` and `.claude/workflow/scripts/*.ts` (plus their local import closures); a fixture file is a deletion candidate when neither its repo-relative path, nor any path suffix of two or more segments, nor its basename in a directory context that identifies it, appears in the corpus, accounting for directory-level references (a referenced directory protects exactly the file kinds the reader consumes there — resolved by reading the reader code, never by glob alone). Every candidate deletion runs the full reader suite; a red is a wrong deletion, restored. Zero candidates found is a valid result recorded with the scan script output.

### D9 — T1 red-proof matrix

Outcome groups and their red proofs. Existing in-test plants count where they are genuine broken copies; the rest are once-off deliberate breaks run during implementation, red output pasted in `implementation/report.md` with the exact mutation and revert evidence:

| Group | Red proof |
|---|---|
| Stage 1 write gate (opens declared, refuses undeclared) | existing in-test — the `refused` dispatch and sibling-write cases are the negative proofs; plus break: remove the gate call in `pretool-skill.ts` locally, expect stage 1 red, revert |
| Stage 2 research (build/reuse/refresh/empty verdicts) | new break per class: corrupt `research/build/.../research-after.md` frontmatter (usable-case red) and swap s2 snapshot bytes (byte-identity red) |
| checkChildTier lanes (all tier cases) | existing instrument: tier checks fail the suite if a transcript is wrong — one break: mutate a committed transcript's model field (post-compaction copy), expect the lane tier case red, revert. Covers the compaction contract too: if compaction destroyed the fields tier reads, the whole matrix turns red, so compaction's safety is proven by the green full-spine run itself |
| Stage 3 prep (allocation equality, binding order, halts) | new break: perturb `local` s4 allocate request recording or swap two area rows in a spec snapshot, expect allocation cases red |
| Stage 4 website/spec-sections/unique-pages (section order, check-writing-pages clean) | existing in-test plants: `proper-noun planted unsourced credentialed name` is already a deliberate-broken-copy proof in-test; plus break: scramble section markers in one recorded page copy — no, in-test breaks only; the criterion asks each kept outcome go red on a broken copy — the planted cases already do this permanently. Ledger: which groups rely on in-test plants vs once-off breaks |
| Satellite lane (briefs/assemble/finalize/verify) | new break: corrupt one recorded body heading (h1 injection) — the `findBodyH1s` case turns red |
| Stage 5 review lanes | existing: REVIEW_PLANTS mechanism cases + `(d) every planted defect is gone` is the behavior; one once-off break: reinsert a planted claim (already exists as `plantResults fails a gone check` instrument proof) plus a behavioral break: swap before/after tree, expect `compareLane` or `(d)` red |
| Stage 6 verify | existing in-test: `(b) each render-ready prefix planted in one heading` is a deliberate plant caught |
| Ecommerce lane | new break: desynchronize an outcome store entry vs recorded sync, expect the sync-verdict case red |
| Landing chain (drafts, census, gates) | existing: `execution-missing` halt case is the broken-input verdict; plus break: drop one section from landing-page.md copy, expect copy-verify HALT or section-content case red |
| Adaptations (all 4) | once-off break: perturb one adapted byte (or diff.txt), expect byte-reproduce/diff cases red |
| Compaction safety itself | the green full-spine before/after equality of non-ledgered cases (T2) |

Each once-off break: exact mutation, the red run log, the revert, recorded in the report. Implementation may merge breaks that hit the same case cluster, but every row above gets at least one demonstrated red.

### D9b — Service-answer rows (design's second "Open for the plan" answer)

The only service answers in this fixture folder are `satellite-write/seed/artifact/00-network/captures/**` — the CDC dilutor page captures `capture-topic-facts.ts` wrote through the producer's own `runCapture`. Their consuming scripts are `readCaptures`/`buildTopicFactsFile` (the capture driver) and `prepare-briefs.ts`/`verify-network.ts` consuming the composed `topic-facts.json` at spine start and in the satellite lane. The criterion's before/after proof applies where rows are cut; here the captures total well under the size floor (the whole `satellite-write` tree is 912 KB, transcripts compacted under D2), every file is reader-bound through the satellite lane, so the planned verdict is: no rows cut, the deletion scan either confirms every capture file is read or names the unread ones as deletion candidates under D8, and the audit section of the report carries each capture's source URL, date and capture command (T5 service-answer stamp facts) or ledgers the gap.

### D10 — T5 stamp audit procedure

Script (implementation-time, not committed): walk the fixture tree for `meta.json`, `evidence.json`, `PROVENANCE.md`; per kept recording dir check the stamp file it already has carries model, date, commit, capture command (service answers: source, date, capture command). Facts missing are ledgered verbatim, never patched. Known at planning: `landing/execution-missing/meta.json` carries no model field because the case launches no session — ledger entry pre-written with that explanation; the reviewer judges. Count at base: 39 meta.json files, 1 missing model.

### D11 — Serial-solo execution

Every unit shares either the spine test file or the fixture folder resource, so every wave holds exactly one unit and the run is serial-solo: implement-issue A implements alone, no workers, no sub-briefs, wave order as below.

## Interfaces needed (all exist at AKROGON_BASE — verified)

- `check-voc-research.ts`, `check-local-facts.ts` — exit 0 `usable`/exit 1 coded stderr (read at plan time; green/red runs recorded below)
- `prepare-briefs.ts` CLI — `bun prepare-briefs.ts <network_id>` in a seed-placed repo (exercised green/red at plan time)
- `checkChildTier` in `.claude/workflow/scripts/lib/session-trace.ts` — reads `transcript-child.jsonl` entries; needs type/agentId/sessionId/message.model/effort — all survive D2
- `akrogon run-check`, `akrogon verify`, `akrogon verify --known-red`
- `issues/config.yaml` cheap check (no merge_checks additions; the brief names no whole-suite requirement)
- No new proof machinery is needed by any criterion.

## File/criterion checklist (waves; serial-solo)

### Wave 1 — Baselines (no code change)

Owns: nothing committed. Shared resource: reader suite.

- B1: run the spine pair: `akrogon run-check --name impl-baseline-spine -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`; save the full output as the T2 "before" record. Green run already exists at base: `implementation/check-plan-baseline-spine-1796400882786-2354795.log` (202 pass / 0 fail / 1878 expect calls) — rerun anyway on the implementation head.
- B2: run each of the other 32 reader files individually through `akrogon run-check --name impl-baseline-readers` (one invocation per file or one combined run with per-file attribution — implementer's choice recorded); save outputs as T3 "before". Run time minutes; use timeout 3600 for a combined invocation.

### Wave 2 — Transcript compaction (D2)

Owns: `fixtures/client-voice-spine/**/transcript*.jsonl`. Depends on: B1.

- Write the one-time compaction script under `/tmp` (never committed), apply in place, verify: file count unchanged, every file under 512 KB, sizes ledgered.
- Run the spine pair green (T2 interim evidence). Red here means the contract is wrong at the exact case — fix the contract, not the test.

### Wave 3 — Spine trim (D1)

Owns: `.claude/hooks/tests/client-voice-spine.test.ts` (the ledgered cases plus their orphaned helpers/imports), the adaptations file untouched unless the ledger grows. Depends on: wave 2 green.

- Remove ledgered cases; ledger each actually-removed case (title, reason letter) in the report. Remove `retiredNameHits` with its cases; leave other helpers (usage-verified at edit time, not by assumption).
- Run the spine pair; T2 compare: pass/fail counts differ only by ledgered cases, expect-call counts drop only in ledgered cases, zero skips both runs.

### Wave 4 — Deletion scan and deletion run (D3, D4, D8)

Owns: `fixtures/client-voice-spine/**` deletions. Depends on: wave 3 green.

- Corpus scan; candidate list with per-file refutation evidence; delete; run the full 34-file reader suite before/after compare (T3 proof). Any red is a wrong deletion — restore.
- 512 KB sweep: zero test-data files over 512 KB remain; if one cannot compact further and has no waiting reader, the leaf stops with `failed` per T3 rather than exempting it.
- Duplicate ledger per D4.
- Fixture READMEs (`local/README.md` rebuild section if `local/rebuild/` goes) updated only where a deletion invalidates their text — minimal edits.

### Wave 5 — T1 red proofs, audits, report (D6 ledger, D9, D10, T4)

Owns: `implementation/report.md` content decisions. Depends on: waves 2–4 green.

- Run the D9 once-off breaks with red logs (each mutation reverted and verified clean with `git diff`).
- D10 stamp audit script output into the report.
- T4 byte-check: `git diff --stat` empty over the D5 paths vs base; report lists the paths.
- Validator-gap confirmations per D6.
- `akrogon verify` in the leaf worktree on the committed head.

## Done-criteria proofs

### T1 — kept outcomes go red on deliberately broken copies

Proof: the D9 matrix. Command form per row: `akrogon run-check --name impl-red-<group> -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts -t "<case title>"` (or the adaptations file), run with the mutation in place, exit non-zero recorded, mutation reverted. Size: minutes. Rerun trigger: any edit to spine cases, compaction contract or the recording trees the row replays. Model-facing inputs: none fresh — the spine replays committed recordings; no paid call is made anywhere in this leaf (standing-design spine line: "No paid call is made"). The mutation that breaks the recording copy is not a model-facing input change: the re-record trigger never fires because this leaf never re-records (design exclusion).

### T2 — per-case output before/after, ledgered differences only, no skips

Proof: B1 baseline log vs the post-trim full-spine run `akrogon run-check --name impl-final-spine -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/client-voice-spine-adaptations.test.ts`. Compare pass/fail/expect counts and per-case pass set; differences exactly the D1 ledger. Size: minutes. Rerun trigger: any spine or fixture edit after the final green. Model/outside stages: all replayed; recordings named in D5/D6 input map; consumers are the spine cases themselves.

### T3 — no unread file; deletion run; no removable duplicate; no file over 512 KB

Proof: B2 baseline vs post-deletion reader suite run, same command form, plus the scan script output and the `find .claude/hooks/tests/fixtures/client-voice-spine -type f -size +512k` empty output. Command: `akrogon run-check --name impl-readers-after -- bun test --timeout=30000 --isolate <the 34 files or per-file invocations>`. Size: minutes. Rerun trigger: any fixture deletion or compaction change. Note on proof-command scope: the spine pair is inside the 34-file list, so the reader suite subsumes T2's command; both are run as written because T2's compare needs the spine-pair-only output for the ledger match.

### T4 — capture script and inputs byte-unchanged

Proof: `git diff <base-sha>...HEAD -- <D5 paths>` empty, plus a recursive hash list diff for the directory inputs (`capture-website.ts` copies directories — byte-unchanged means every file under them). Command: `akrogon run-check --name impl-t4-bytecheck -- sh -c 'git diff --quiet <base>...HEAD -- .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts && echo capture-script-clean'`. Size: seconds. Rerun trigger: any commit touching the fixture tree. The D5 list in the report names every protected path with the copy call site that reads it.

### T5 — stamps carry facts; validators at spine start; gaps ledgered

Proof, two parts:

1. Validator step: the plan-time test `spine start: committed capture inputs pass their existing validators` in `client-voice-spine.test.ts` (3 cases). Green run: `check plan-validator-green: 0` (`implementation/check-plan-validator-green-1796406111634-3559273.log`). Intended-red evidence, recorded at plan time: `check plan-validator-red2: 1` (tampered facts entry loses its excerpt line — red), `check plan-validator-red5: 1` (voc frontmatter stripped — red), `check plan-validator-red6: 1` (satellite persona.json removed — red); all three mutations reverted and `git diff` verified clean. Size: seconds. Rerun trigger: any edit to the validated inputs or validators.
2. Stamp audit: the D10 report section, produced by the audit script output pasted in the report. The audit itself is a one-time record (3a: proofs are records), not a permanent test — matching the design's recording rule "no single schema and no hand-patching". Size: seconds. Rerun trigger: none within the leaf (recordings immutable).

### Condition checks (per the plan-time rule)

| Decision | Condition its criterion states | Case or traced reason |
|---|---|---|
| D2 compaction | recordings stay replayable — a compacted transcript must still drive every kept case | the full-spine green after wave 2 with zero ledgered differences before the trim starts (T2 interim); the tier matrix row in D9 |
| D2 compaction | `tool_result` caps must not truncate strings cases assert | verified statically at plan time: asserted strings are allocate blocks, EXHAUSTED/UNRESEARCHED lines, verify outputs (all < 2048 B) or live in the uncapped prompt string; the red-proof of `check-local-facts`-ordering cases post-compaction is the wave-2 green |
| D1 case drops | a dropped case must not be the only proof of a kept outcome | the ledger's reason letters are per-case; implementer re-checks each dropped case's asserts against the table before deleting, mismatches returned |
| D3 deletions | no reader output changes | the T3 before/after compare is itself the case, red on violation |
| spine-start validator | fails loud on a tampered copy | red runs red2/red5/red6 recorded above (the plan-time temporary edits, discarded before commit) |

## Plan-time test written

One describe added to `.claude/hooks/tests/client-voice-spine.test.ts`: `spine start: committed capture inputs pass their existing validators` (3 cases, D6 map). Green: `check-plan-validator-green` (3 pass). Red-proven per case as recorded under T5. Committed on the leaf branch with the `Test-Change:` trailer (test file modified), before any product-surface edit. No product code changes in this leaf beyond the spine trim itself — the spine files are the test surface; every commit touching them carries the trailer. No other new test is written: every other done-criterion is proven by records and runs (3a), and the brief's design forbids new test files ("no new test file except the technical-SEO spine itself").

## Environment and grants

- `akrogon status` reports env names `GOOGLE_OAUTH_REFRESH_TOKEN`, `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` with no `Missing:` lines blocking; the spine is pure replay (no network, no claude spawn) and `akrogon verify` consumes `.env` itself at run time. Nothing in this leaf makes a paid or outside call; no grant entry is exercised.
- No `.env` file is read or written by any seat action in this plan.

## Docs affected

- `fixtures/client-voice-spine/local/README.md` — one edit only if the `local/rebuild/` deletion lands (rebuild procedure references it).
- No agent doc, no other doc is affected. `docs/reference-index.md` is not edited (the spine files keep their paths).

## Implementation notes

(recorded during implementation)

## Implementation notes

2026-12-04 (implement A):

- D1 escape clause applied: the ecommerce `meta.json records the head revision and every session ran at its recorded tier` case is kept, not dropped. Its tier half runs `tierCheck` per session — the same recording-integrity verdict class the plan keeps in every other lane — so dropping it would unverify ecommerce replay model identity while every other lane's stays verified. The case stays whole (the head-revision and capture_command asserts ride along). The drop table's ecommerce entry is voided by this finding; 12 cases dropped, not 13.
- D2 refinement: `tool_result` content bearing numbered-lines Read output (the `^ *1\t` reconstruction pattern `website-rewrite.test.ts` uses to rebuild pre-review pages) or the `"candidates":[` JSON `find-repeated-passages` output tests parse is never truncated. Discovered at implementation when reading the readers before writing the compaction script; without the exemption the 2048-byte cap would corrupt every reconstructed page. Measured effect unchanged in outcome class: 44.9 to 10.9 MB, zero files over 512 KB.
- Harness bookkeeping keys dropped by D2 rule 4 additionally include `apiMetrics`/`cacheControl` keys that ride on api-request entries; those entries die under rule 1 anyway, the key list covers the surviving-entry shapes only.

---

## Implementation notes (added by implement-issue A, phase implement)

1. Rebase: on top of main incl. satellite-spine-trim U1/U2 and verify-pin-unlock. Reader list unchanged: same 34 files.
2. Wave 2 applied exactly per D2 with one discovered exemption class: numbered-lines Read tool_results (`^ *\d+\t` line blocks) and find-repeated-passages candidate JSON are never capped, because website-rewrite.test.ts reconstructs pre-review page bytes from them (proven green both ways). Result: 44.9 → 10.9 MB, zero >512K, suite byte-identical output.
3. Wave 3 dropped 12 cases, not 13: the ecommerce `meta.json...tier` case was kept — its tier half runs `tierCheck` per session, which is the same recording-integrity verdict class kept in the website and landing lanes. D1's escape clause applied; recorded here as required. RETIRED_PHRASES/ACRONYMS, webForbidden, dispatchText, transcriptText memo and the scan-only helpers were removed with the cases.
4. Wave 4 deletion scan found exactly two unread trees: `landing/research/` (260K) and `research/*/artifacts/` (80K). `local/rebuild/` was kept: it is the input chain of the documented wireframe rebuild procedure (a capture-input producer), not test data; T3's rule covers test-data reads. Duplicate ledger: no removable duplicates — every duplicated byte string is a copy inside a consumed chain.
5. capture-failure-mode.test.ts branches on worktree dirtiness: after-runs of the reader suite must execute on a clean tree.
6. Red-proof matrix: 10 deliberate breaks, all red, all reverted with git-diff-clean evidence; log names and per-break detail in implementation/report.md. Two first-attempt mutations were no-ops on wrong targets (contact.yaml has no area_facts; adapted bodies copy is not what the satellite case reads) — corrected targets then proved red; the no-op details are in the report so the next implementer does not repeat them.
7. Stamp audit: 37/38 complete; the one verbatim gap is `landing/execution-missing/meta.json` missing `model` — structurally correct (no session launches in that case), recorded unpatched per D10.
8. akrogon verify: leaf bd2d44857e61 green.

## Implementation notes (check.fix, 2026-12-04)

9. F1 repair: the T5 validator execution moved from test bodies to a module-level IIFE before every input-consuming describe. The D6 map, validator inputs and tamper classes are unchanged; the mechanism is the load-time throw, the three cases survive as pins. This refines "at spine start" to its literal meaning — file load, before any stage body — without changing the locked decision.
