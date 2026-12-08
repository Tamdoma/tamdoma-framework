# Plan: cut-heavy-emdash

## Read first

- `brief.md` and `design.md` in this leaf folder; standing design `/home/ivan/.akrogon/releases/1b80d927fd3dcce6f198b247c521c8f647b941d9/skills/chart-issues/assets/standing-design.md` (proof-order line, model-choice line, deletion-of-heavy-regression-test line). The pinned release `517a3622` is not installed locally; the installed newest release carries identical text of the lines this leaf uses.
- `docs/reference-index.md` → `.claude/skills/AREA.md`; the skill docs of the area itself: `.claude/skills/dev-build-emdash/SKILL.md` and `kit/quickref.md`.
- `learnings/LESSONS.md` — active mechanisms that bind this leaf: bulk trims end with a structural scan plus per-file test-count reconciliation because green cannot see orphaned dead code (2026-12-06, array row trim orphans); never signal a process outside this leaf's runs — a foreign wedged run is recorded as evidence and waited on (2026-12-06); `bun test -t` joins describe and test titles with a plain space and a non-matching filter yields 0 pass 0 fail — copy exact titles and confirm nonzero pass counts (2026-12-05); a fixture server on the main thread hangs a blocking `spawnSync` child that calls back — host it in a Worker thread or keep calls in-process (2026-09-26, binds the mock-API replacements); never wrap heavy promises in async `.rejects` — assert thrown halts in try/catch (2026-11-21; the replacements are fast mocks so the hazard is latent, but the form is settled).
- `issues/verify-runs.jsonl` in the main checkout `/home/ivan/Work/infra/tamdoma/framework/issues/verify-runs.jsonl` (untracked, absent from the worktree) plus the first-leg log the nomination reads: `issues/open/lean-tests/test-trim/verify-area-lanes/implementation/check-verify-1796593982300-3904682.log` (D1).
- The merged siblings' shapes: `issues/open/lean-tests/test-trim/heavy-out/implementation/heavy-list.json` (the 15 unwired emdash files, the six kept-wired only-catchers and their named risk rows, the port-0 survivors) and `issues/open/lean-tests/test-trim/emdash-trim-area/implementation/report.md` (report-row shape, plant-record format, the 0.7 ms pagination catcher).
- Live wiring: `package.json:22,24,60,66-69,194` and `.claude/hooks/tests/verify-aliases.test.ts:1405-1560` (the area-pair ownership and serial-shape pins), `.claude/hooks/tests/verify-on-demand.txt` (15 emdash entries already listed).
- `test/unit/emdash-api.test.ts` — the existing port-0 mock-EmDash harness that replacement cases reuse.

## Gap decisions

- D1 — The nomination reads merge run `fd76d3cc-4900-4114-becb-e047d0fa584f` (verify-area-lanes land, sha `396c2a3b`), not heavy-out's own land `800d73e8` at the leaf's base sha `6d6d14c107`. Reason: the design's nomination rule selects the latest `scope: "merge"` run before the leaf's base with a full first-leg log; heavy-out unwired the 15 heavy emdash files before its own verify, so its log cannot time them, while fd76d3cc's first leg ran every owned file and is the same log heavy-out's audit used. Rejected: heavy-out's land log ("latest green land" literal reading) — it leaves the deletion targets uncovered for time, defeating the criterion.
- D2 — Runner seconds come from `Done in` lines of the nomination log for the bun lanes; only `spine:emdash` and `test:e2e:emdash-conversion` are timed once live through `akrogon run-check` because no log line measures them (spine runs inside a bun case, the Playwright lane runs nothing in verify). Rejected: re-timing every lane live — re-pays exactly the cost this leaf removes, the failure heavy-out's D3 already rejected.
- D3 — `scripts/spine.ts` goes whole with `spine:emdash` set to `true`: no product caller exists — the only references are the `kit/quickref.md:39` doc line, the `spine.test.ts` proof file and one test-only import of `CONVERSION_STEPS` in `test/gates/conversion-dist-root.test.ts`. That import is replaced by the test owning its own `--dist-root` argv derivation — after spine.ts's deletion the test is the definition's only copy, so the no-hand-copied-list rule cannot apply (no other source exists to read). Rejected: keeping `spine.ts` as an argv-export module (a dead runner kept alive to export one constant) and treating quickref as a product caller (a doc reference is not a caller; the doc line is edited instead).
- D4 — Replacement cases land in fast files certain to survive the same diff: the import pair (TARGET_NOT_EMPTY guard before analyze, token absence) into `test/import-validators.test.ts` (already fast, imports `scripts/import`); the receipt STEP-LEVEL data-loss cases (RECEIPT_DRIFT, ENTRY_ID_CONFLICT, first-boot rollback undo) into `test/unit/emdash-api.test.ts`-style port-0 mocks hosted in the fast validator half of `test/add-offer.test.ts` if that half survives, else in `test/import-validators.test.ts`; the spine stand-ins (JSON/template conversion on tiny input, route-map lookup, conversion stage refusal) into the fast `test/unit/` files of the module each case exercises. Reason: criterion 4/5 require existing wired files with no new file added, and a host deleted in the same diff would take the replacement with it. Rejected: pinning `add-offer.test.ts` as the sole host (its heavy describes are deleted in this leaf and the file's fast survival is a trim outcome, not a certainty).
- D5 — The mock EmDash REST API for the data-loss replacements is the in-process harness `test/unit/emdash-api.test.ts` already runs (Bun.serve port 0, scripted responses, captured request log), reused in-process — no child spawns — so the spawnSync-fixture-server hang lesson never engages. `scripts/add-offer.ts`'s receipt functions (`verifyReceipt`, `createDraftEntry`, `runAddOfferSchema`) already take an `EmDashApi` object, so the smallest real boundary exists. Rejected: a new shared mock helper module (criterion 5 allows cases in existing files; the harness is already present).
- D6 — P11's sitemap half is answered by surviving cases, not new ones: `test/gates/sitemap-emdash.test.ts` already fails a noindex page listed in the sitemap (`SITEMAP_NOINDEX_LISTED`) and passes a noindex inventory offer omitted from it. The new P11 work is only the conversion robots-parity half (noindex meta carried through conversion, canonical excluded) as a tiny-input case at the conversion module boundary. Rejected: adding duplicate sitemap emitter cases (the duplicate rule — one surviving check per bug is enough).
- D7 — Pagination needs no replacement: `listEntries` paging with `nextCursor` is already covered in `test/unit/emdash-api.test.ts` in well under a second, matching the design's form-to-follow note. It is recorded in the report as the surviving catcher, not re-implemented.
- D8 — Product scripts under `scripts/` (`run-acceptance.ts`, `run-upgrade.ts`, `run-gates.ts`, `export.ts`, `import.ts` and the rest of the convert/launch/offer chain) are not runners of tests: SKILL.md names them as the product operations of the convert, acceptance and upgrade subroutines, so the ownership clause leaves them untouched. The runners this leaf deletes are `test/spine.test.ts`+`scripts/spine.ts`+`spine:emdash`, `test/e2e.spec.ts`+`test/playwright.config.ts`+`test:e2e:emdash-conversion`, and the `test/live/*-live.ts` runners, with test-only helpers under `test/helpers/` swept per criterion 7. Rejected: treating every `run-*.ts` as a test runner (they are the product's own operations a skill invokes on live sites).
- D9 — The one-time end-to-end proof question answers itself as none: this leaf builds, boots and browses nothing itself and changes no tool that does; it only deletes. L1's trigger (a later leaf changes the conversion) fires in future leaves, not here. The sole product-code-adjacent edit (D3's argv rederivation inside a test file) is test code. Rejected: re-running the spine once "for the record" (L1 is a proof of first-built capability, not a farewell run; the spine's red-before/green history already lives in the merge logs).

## Criteria proofs

### C1 — nomination script and output in `implementation/`

Proof form: reviewing seat's reading plus a recorded sweep run. No suite test can hold — the artifact is a one-shot leaf lifecycle file (model-choice line: a record in a seat's own lifecycle file is read by the reviewing seat with no case); a permanent test of a leaf artifact violates the no-stacking rule, so forms two through four fail.

- Observation: `implementation/heavy-cases.json` and its generator script read by the reviewing seat — the named run id and sha (D1), per-file build/boot/browser file:line evidence, per-case seconds from the log, uncovered-for-time paths listed, per-runner seconds (D2). One end-of-nomination recorded run through `akrogon run-check` validates the JSON parses, every evidence line resolves inside its file and every listed path is tracked; log cited in `implementation/report.md`.
- Size: minutes for the read-and-confirm pass; seconds for the validation run.
- Rerun trigger: rerun only if review rejects the nomination's completeness.

### C2 — build/boot/browser cases and runners deleted; spine whole; mock doubles named with times

Proof form: recorded run plus the reviewing seat's read of the diff. A deletion is a diff fact, not a behavior; the re-nomination of C6 doubles as the mechanical sweep, so no separate permanent test is possible or needed, and the green lane run proves survivors still pass.

- Observation: the diff showing every C1-listed file and case gone, `test/spine.test.ts` + `scripts/spine.ts` + `spine:emdash` removed per D3, `test:e2e:emdash-conversion` and `spine:emdash` set to `true`; the surviving port-0 doubles (`unit/capture`, `unit/compare`, `unit/emdash-api` cases and any other confirmed) named in `implementation/report.md` with their measured seconds from the criterion-3 lane run.
- Size: seconds to read the diff; the lane run is C3's.
- Rerun trigger: none — merge-time evidence.

### C3 — 5 s rule applied; no per-case timeout above 10000; lanes green fast

Proof form: recorded run — the criterion names its own observation (one `akrogon run-check` of the area's lanes). No permanent test form applies: the K2/K3 ongoing locks are `verify-scoped-collapse`'s, and a local permanent guard would duplicate them.

- Observation: `akrogon run-check` of `test:emdash-conversion` and `test:emdash-conversion:serial` after the cut, log in `implementation/report.md`, showing no owned case at 5 s or more; a diff-scoped scan in the same run showing no surviving owned file carries `}, <n>)` or `timeout:` above 10000. Decision check recorded per the condition rule: the only decision that could violate the no-timeout condition is D4's choice of hosts, and it cannot — hosts are existing fast files with no overrides, and the same scan that proves the criterion catches any violation in the same run.
- Size: minutes (the lane pair is what remains of the area).
- Rerun trigger: the lanes rerun inside `framework:verify` on every merge.

### C4 — only-catcher replacements in the same diff, green on head, red under plant

Proof form: recorded run for the plant evidence and the greens; reviewing seat's reading for the only-catcher mapping. The replacements are permanent fast cases inside existing files — but their criterion proof is the plant run made once in a scratch worktree (form one), and no additional test of a test is meaningful.

- Observation: per replacement group (D4-D7: P11 robots-parity; TARGET_NOT_EMPTY guard plus token absence; RECEIPT_DRIFT and ENTRY_ID_CONFLICT; rollback undo; spine JSON/template conversion, route-map and stage-refusal stand-ins), `implementation/report.md` names the failure the deleted case caught, the replacement case title and host file, the green-on-head run log, and the scratch-worktree plant log showing the same case red; every other deleted case with another catcher names that catcher (D6, D7 record two of them). Per-case times of the replacements come from the C3 lane run, each under 5 s.
- Size: minutes per plant; handful of plants.
- Rerun trigger: redo a plant only if review rejects its causal fit; the replacement cases themselves rerun inside `framework:verify` on every merge.

### C5 — case titles name the wrong outcome; smallest input; no new test file

Proof form: reviewing seat's reading of the diff and titles, backed by the recorded file-count sweep. The title/input-quality judgment is a model choice with no one-right-answer source, so no script check can hold it; the no-new-file half is a diff fact.

- Observation: `git diff --name-status <base>...HEAD` in a recorded run showing zero added `*.test.ts` paths, log cited; replacement titles read by the reviewing seat against criterion 5's naming rule.
- Size: seconds for the sweep; minutes for the read.
- Rerun trigger: none.

### C6 — re-run nomination clean after the cut

Proof form: recorded run — the criterion names its own observation. No permanent form: the L3/K1 ongoing locks belong to `verify-scoped-collapse`/`verify-scope-gate`.

- Observation: the nomination script re-run post-cut through `akrogon run-check`, output in `implementation/report.md`, listing no build/boot/browser call in owned files; any surviving hit is itself the failure the run exposes.
- Size: minutes (same read-and-confirm pass as C1, over fewer files).
- Rerun trigger: none — one-time post-cut evidence.

### C7 — wiring lines edited in the same diff; fixtures and helpers swept

Proof form: recorded run plus reviewer reading; the ongoing half is already covered by the kept wiring test `verify-aliases.test.ts` (form two — it recomputes ownership, ignore lists and the serial shape live from the tree, so a wrong edit fails cheap without any new case).

- Observation: the diff showing `test:emdash-conversion`'s ignore list, `test:emdash-conversion:serial`, `test:e2e:emdash-conversion` (set to `true`), `spine:emdash` (set to `true`) and the matching `verify-on-demand.txt` line removals in the same commits as their file deletions, the serial `true` pin edit in `verify-aliases.test.ts` if the script empties; implement-end `akrogon verify` cheap receipt green (the wiring test inside it); the fixture/helper sweep run over every surviving tracked reader giving the same result before and after, per the shared-fixture rule, logs cited.
- Size: seconds for the cheap run; minutes for the reader sweep.
- Rerun trigger: the wiring test reruns inside cheap on every merge.

### C8 — counts and seconds in the report

Proof form: reviewing seat's reading. A count table in a lifecycle file has no one-right-answer check beyond the rows and logs it cross-references.

- Observation: the counts block in `implementation/report.md` — deleted count and summed seconds (from the C1 nomination), before/after seconds of each reduced case or runner, count of replacements — cross-read against the C1 output and the C3 lane log.
- Size: minutes.
- Rerun trigger: none.

### C9 — `Test-Change` per deleted or modified test file, written by script

Proof form: existing lifecycle machinery plus reviewer reading — akrogon's phase move refuses a modified or deleted test file no trailer names (`src/phase.ts`), so a missing line blocks mechanically; nothing a repo test observes exceeds that gate.

- Observation: leaf-branch commit messages carrying one `Test-Change: <exact path> <verdict citing this leaf's rule>` line per touched test file, generated by a throwaway script whose invocation is recorded in `implementation/report.md`; completeness enforced by the phase-move gate.
- Size: minutes.
- Rerun trigger: none.

### C10 — grouped commits with recorded scope

Proof form: reviewing seat's reading of the leaf-branch `git log` against `implementation/report.md`'s per-group scope records. No test form holds for commit structure.

- Observation: one commit per coherent group in the design's order (replacements proven first, then catchers, then heavy cases by seconds descending, then the 5 s list), each group recorded in the report as completed scope.
- Size: minutes.
- Rerun trigger: none.

## Docs

- `.claude/skills/dev-build-emdash/kit/quickref.md:39` — the `scripts/spine.ts` line is edited in the same diff as the spine deletion; implementation re-greps the skill docs before each deletion and edits any further stale line found.
- No human doc (`docs/`) is affected: `docs/reference-index.md`'s only emdash-test-adjacent match is generic area indexing, and `docs/`, `.claude/guides/`, `.claude/agents/` hold no reference to the deleted test paths or runner scripts (planning grep, re-run at implementation).

## Red run

Red run: none. This leaf adds no test file at planning and no product behavior — its product is deletions, wiring edits and fast replacement cases decided once in code by the implementing session. Under `implement: inline` no violation proof is made at planning, and no existing done-criterion test exists to run red: every criterion's proof is a recorded run produced during implementation (nomination validations, lane runs, plant runs, sweeps, the cheap receipt) or the reviewing seat's reading of `implementation/report.md`, the diff and the commit trailers.

## Implementation notes

- 2026-12-07, check.repair B: add the missing fast proofs of writeOfferEntryId's conflicting-file no-write refusal and successful import receipt/output token-and-header exclusion, using existing wired add-offer.test.ts and import-validators.test.ts with the Bun runner and temporary file/preload fixtures. Brief criterion 4 and design's only-catcher rule/import item 3 require these outcomes. Product code stays unchanged.
