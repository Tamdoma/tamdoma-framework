# Plan: shared-pack-recovery

A shared deliverable root that exists with no `promotion.yaml` blocks promotion forever (#684). The record-less refusal names a checked recovery command bound to the blocked handoff; that command renames the whole root (every site pack) to `.spec/shared/archived-deliverables/<category>/<name>-<UTC stamp>/` — outside every discovery walk, which reads only `.spec/shared/deliverables/` — and prints the recheck command. The recheck replay then takes the normal first-promotion path: it writes `promotion.yaml` and moves the local output to the shared root.

## Decisions

- **D1**: `.claude/hooks/infrastructure/shared-promotion.ts` exports `sharedPromotionRecordState(sharedRootPath)` returning `{ state: 'absent' | 'unreadable' | 'present', record: PromotionRecord | null }`; `readPromotionRecord` becomes a wrapper returning `.record`. Only the refusal site switches on `state` — `sharedRecordMatches` and `validatedPromotionRoots` keep the collapsed read (absent and unreadable are equally non-matching there).
- **D2**: The `record === null` refusal in `promoteSharedDeliverableForHandoff` splits on state. `absent` returns `unrecordedRoot: true` on `PromotionResult` and an error ending `… Recover: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <inputPath> (archives every pack under the root; the recheck then promotes the local output)`. `unreadable` keeps today's message verbatim and sets no flag.
- **D3**: `.claude/hooks/posttool/posttool-core.ts` emits one more WARN line `shared-promotion-archive` — `Archive: bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <params.handoffPath>` — only when `promotionResult.unrecordedRoot` is true, beside the existing `shared-promotion-recheck` emit. Emits truncate at 260 chars (`MAX_CHARS`); the command also rides the untruncated `blockedReason`/error line.
- **D4**: New `.claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <path>` parses the handoff (`parseHandoffFile`), takes `outputs.deliverable_dir`, and calls `deriveSharedDeliverableRoots`. It refuses (prints `refused: <reason>` naming the shared root, exit 1, changes nothing) when: the handoff does not parse or names no `deliverable_dir`; `deriveSharedDeliverableRoots` returns null; the shared root does not exist; `promotion.yaml` exists at the shared root; or the computed archive target already exists. Otherwise it `mkdirSync`s `.spec/shared/archived-deliverables/<category>/` and `renameSync`s the shared root to `<name>-<stamp>`, then prints the archived path and `Recheck: bun .claude/hooks/scripts/recheck-completion.ts --step <handoff.phase || handoff.skill>` (the same step rule as posttool-core:260-263). Exit 0.
- **D5**: `<stamp>` is `new Date().toISOString().replace(/[:.]/g, '')` — UTC, sortable, millisecond-resolved. An existing computed target refuses rather than merging; a rerun gets a fresh stamp.
- **D6**: `.claude/workflow/orchestrator/invoke-contract.md` (:127 shared-promotion-failed sentence) gains one clause: when the root has no `promotion.yaml`, the refusal names `archive-unrecorded-shared-root.ts --handoff <handoff>` to archive the whole root before the recheck.
- **D7**: All criterion tests are committed on the leaf branch before product code (`e927b592a2`), with red evidence below; temp-edit violations V1–V3 were shown red and discarded uncommitted.

## Gaps

- No `grounding.index` is configured in `akrogon.yaml`; the read-first list below is built from the brief, the design, and the live surface.

## Read-first

- `.claude/hooks/infrastructure/shared-promotion.ts` — `readPromotionRecord` (:200), the `record === null` refusal in `promoteSharedDeliverableForHandoff` (:326), `deriveSharedDeliverableRoots` (:138), `PromotionResult` (:31).
- `.claude/hooks/posttool/posttool-core.ts` — `evaluateVerificationDisposition` promotion block (:256-275), `shared-promotion-conflict` probe (:237).
- `.claude/hooks/scripts/recheck-completion.ts` — `parseArgs` (:120) for CLI style; `completeDispatchResult` re-entry (:937-957).
- `.claude/hooks/infrastructure/paths.ts` — `rootSpecPath` (:52), `sharedDeliverablePath` (:105), `normalizeRepoRelative` (:61).
- `.claude/hooks/tests/promotion-recheck.test.ts` — fixture (`buildFixture`, `runPosttoolSync`, `runRecheck`, `HANDOFF`, `LOCAL_ROOT`, `SHARED_ROOT`, `promotionYamlText`); `a record-less partial shared root stays refused` is the C5 anchor.
- `.claude/hooks/tests/shared-promotion.test.ts` — `promotionModule` require + `writeFile`/`tempRoot` helpers.
- `.claude/workflow/orchestrator/invoke-contract.md` — :127 shared-promotion-failed recovery sentence.
- `learnings/LESSONS.md` — `bun test <path>` needs `./` prefix (2026-09-13); worktree needs `bun install` before trusting reds (done this pass: baseline went 0 pass → 39 pass).
- `issues/chart/installed-site-recovery/forks/recovery-shape.md` — Q5 carry: archive-first, refusal names it, malformed/foreign still refuse; `deriveSharedDeliverableRoots` drops the workspace, so origin is not derivable (D).

## Interfaces

- `sharedPromotionRecordState(sharedRootPath: string): { state: 'absent' | 'unreadable' | 'present'; record: PromotionRecord | null }` — new export; `record` non-null iff `state === 'present'`.
- `PromotionResult` gains `unrecordedRoot?: boolean`.
- `deriveSharedDeliverableRoots(deliverablePath): CanonicalDeliverableRoots | null` — existing; gives `sharedRootPath`, `category`, `name`, `sharedRootRelative`.
- `parseHandoffFile(path)`, `rootSpecPath('shared', 'archived-deliverables', ...)`, `normalizeRepoRelative` — existing.
- CLI: `bun .claude/hooks/scripts/archive-unrecorded-shared-root.ts --handoff <handoff-path>`.

## Waves

### Wave 1 — U1: record-state export + command-naming refusal + archive emit + doc

- Owns: `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/hooks/posttool/posttool-core.ts`, `.claude/workflow/orchestrator/invoke-contract.md`.
- Shared test resource: none (tests already committed; the suite is the shared verifier run at the end).
- Prerequisites: none.

### Wave 1 — U2: `archive-unrecorded-shared-root.ts`

- Owns: `.claude/hooks/scripts/archive-unrecorded-shared-root.ts` (new file only).
- Shared test resource: none.
- Prerequisites: none — the script reads `existsSync(promotion.yaml)` directly and needs none of U1's exports.

Two units in one wave is allowed (disjoint owned paths, no shared resource, no dependency). **Not serial-solo.**

## Docs affected

- `.claude/workflow/orchestrator/invoke-contract.md` — one clause added to the shared-promotion-failed recovery sentence (D6). `verification.md` keeps its recheck sentence unchanged (still true).
- No SKILL.md, AREA.md, blueprint or human doc names the old refusal wording; `.claude/hooks/AREA.md` has no promotion section.

## Criterion → observation

### C1 — record-less root refused naming the recovery command + every pack archived (#684 done-criterion 1)

- Test: `a shared root with no promotion record refuses naming the archive command and every pack under the root` in `promotion-recheck.test.ts`. Fixture: shared root exists holding two site packs, no `promotion.yaml`; `runPosttoolSync` on the seeded blocked handoff.
- Boundary: real PostToolUse hook process (spawnSync) in a temp repo.
- Before: error names only the recheck; After: output contains `archive-unrecorded-shared-root.ts --handoff .spec/workspaces/site/orchestrator/handoffs/promote.json` and matches `/every pack/i`; phase stays `promote`; root unmoved by the refusal.
- Product failure caught: the #684 dead end — a refusal naming only a recheck that refuses again.
- Command: `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "no promotion record refuses naming"`. Size: seconds.
- Rerun trigger: any change to the record-state switch (D1/D2) or the `shared-promotion-archive` emit (D3).
- Condition check: "command named only on absent record" is breakable two ways — error text naming it on `unreadable` (V1) and emit firing on every failure (V3); both shown red below.
- Shown red before code: `check red-criterion-tests: 1` (assertion on absent command); discrimination `check v1-violation-red: 1`, `check v3-violation-red: 1`.

### C2+C3 — the command moves the root to `archived-deliverables/` and the printed recheck promotes; no named walk lists the packs (done-criteria 2, 3)

- Test: `the archive command moves every pack outside the discovery walk and the recheck promotes the local output` in `promotion-recheck.test.ts`. Fixture: shared root with `site-a/` and `site-b/` packs, no record; run posttool (blocked), then `runArchive()`, then `runRecheck('promote')`.
- Boundary: real script process, then real recheck script.
- Before: script does not exist (red on module-not-found). After: archive exits 0; `SHARED_ROOT` absent; exactly one entry under `.spec/shared/archived-deliverables/design/` named `tokens-<UTC stamp>` holding both pack files byte-identical; output names `recheck-completion.ts --step promote`; recheck exits 0, phase `finish`, `SHARED_ROOT/tokens.yaml` + `promotion.yaml` written, marker repaired.
- Product failure caught: archive path left inside `.spec/shared/deliverables/` (readers re-list it), packs dropped, or a printed recheck that cannot promote.
- Command: `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "moves every pack"`. Size: seconds.
- Rerun trigger: changes to the script's target computation, record check, rename, or recheck print.
- Condition check: `renameSync` moves the directory whole — there is no per-pack copy loop to drop entries; the stamp is fresh per run and an existing target refuses (traced: a second run inside one stamp instant refuses rather than merging, the root stays put). Wrong-step print is covered by the asserted `--step promote` literal.
- Shown red before code: `check red-criterion-tests: 1`; `check v2-violation-red: 1` (stub skipping the record check fails every refusal case).

### C4 — no command named, command refuses and changes nothing: readable record, unparsable/non-mapping record, no derived root (done-criterion 4)

- Tests in `promotion-recheck.test.ts`:
  - `the archive command refuses, changing nothing, on a shared root that still holds a promotion record file` — three record contents (foreign-readable, `\ta: 1` unparsable, YAML list non-mapping), each in a fresh fixture: archive exits 1 naming the shared root, record and root byte-unchanged, no archive entries.
  - `the archive command refuses a handoff whose outputs derive no shared root` — handoff rewritten to `deliverable_dir: .spec/shared/deliverables/design/elsewhere/`; archive exits 1, nothing archived.
  - `a promotion refusal over a present record file names no archive command` — posttool refusal for each of the three record contents contains `shared-promotion-failed` and not `archive-unrecorded-shared-root`; phase unchanged.
- Unit tests in `shared-promotion.test.ts`:
  - `sharedPromotionRecordState distinguishes an absent record file from an unreadable one and a readable one` — absent / unparsable / non-mapping / readable states on a plain temp dir (proves D1's discrimination the criterion depends on).
  - `a shared-owned handoff whose outputs derive no shared root refuses without naming a recovery command` — `promoteSharedDeliverableForHandoff` error contains `Non-canonical` and no command.
- Boundary: script process and hook process; unit case at the exported function.
- Product failure caught: the recovery command deleting a root whose record proves foreign ownership, or being offered where it cannot help (criteria B, C, E).
- Command: `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "refuses"` and `bun test ./.claude/hooks/tests/shared-promotion.test.ts -t "sharedPromotionRecordState"`. Size: seconds.
- Rerun trigger: the record check in the script, the `unrecordedRoot` gate, or the state switch.
- Condition check: all three violation shapes demonstrated — V1 (unreadable names command in error) `check v1-violation-red: 1`; V3 (emit unconditional) `check v3-violation-red: 1`; V2 (script skips record check) `check v2-violation-red: 1`.
- `a promotion refusal over a present record file names no archive command` is green at base (guard already holds); V1/V3 reds prove it catches the violation.

### C5 — a record-less root left alone stays refused (done-criterion 5)

- Existing tests prove it unchanged: `a record-less partial shared root stays refused with the local payload kept` and `bare shared root folder (no record) is never proof: refusal with paths` — both green in `check red-final` and after implementation; the second asserts `no marker written`, i.e. nothing auto-adopts or self-heals.
- Command: `bun test ./.claude/hooks/tests/promotion-recheck.test.ts -t "stays refused"`. Size: seconds.
- Rerun trigger: any relaxation of the record-less branch (D2 keeps `promoted: false`).

## Condition trace summary

- "named only for an absent record" (D2/D3): breakable at the error text (V1) and the emit gate (V3) — both cased and red-shown. `sharedRecordMatches`/`validatedPromotionRoots` cannot reach the condition; they never print commands (traced).
- "moves every pack" (D4): `renameSync` on the root is atomic over all entries; a selective copy cannot exist in the design. Asserted end to end by two pack payloads.
- "changes nothing on refusal" (D4): refusal returns before any `mkdirSync`/`renameSync`; V2 (rename without the check) shows every refusal case red.
- "archive path no walk reads" (D2/C3): the walk roots are literal `.spec/shared/deliverables/` prefixes in `technical-seo-fix.md:85`, `promote-deliverable.ts:15`, `diff-vs-prior-run.md:9`, `resolve-voice-engine.md:5`, `spider-findings-triage.md:76`; the archive parent is a sibling (`archived-deliverables`). Asserted by `SHARED_ROOT` removal plus the `archived-deliverables/` destination; `main-session-writes` changing `technical-seo-fix` discovery is a merge-order matter only (design).

## Verification of this pass

- Red evidence (before product code):
  - `check red-criterion-tests: 1 implementation/check-red-criterion-tests-1794993654445-3478997.log` — 5 new assertions fail on missing behavior (module-not-found, missing export, missing command naming); 41 pass.
  - `check v1-violation-red: 1 implementation/check-v1-violation-red-1794993694582-3536807.log` — temp edit naming the command on unreadable records; discarded.
  - `check v3-violation-red: 1 implementation/check-v3-violation-red-1794993704503-3541495.log` — temp edit emitting the archive line unconditionally; discarded.
  - `check v2-violation-red: 1 implementation/check-v2-violation-red-1794993716626-3548723.log` — temp stub script skipping the record check (renames any root); deleted, never committed.
  - `check red-final: 1 implementation/check-red-final-1794993743478-3567974.log` — clean tree: same 5 reds, 41 pass.
  - Baseline: `check baseline-promotion-files: 0 implementation/check-baseline-promotion-files-1794993468136-3394034.log` — 39 pass at base after `bun install` (`check baseline-shared-promotion: 1` before install = the missing-deps trap, not a product red).
- Tests committed at `e927b592a2` with `Test-Change:` trailer naming both files and the added cases.
- Green gate for the leaf: `bun test --isolate ./.claude/hooks/tests/shared-promotion.test.ts ./.claude/hooks/tests/promotion-recheck.test.ts` — all green after implementation, run through `akrogon run-check`.

## Notes for review

- Brief vs design: none conflicting. The design's "root is `<category>/<name>` and can hold several sites' packs" is asserted literally by two packs in C2.
- `shared-promotion-conflict` WARN (`posttool-core.ts:237`) still fires on a record-less root during verification (`!sharedRecordMatches`); unchanged and correct — it names no command.
- No credentials: `readiness.yaml` `env_names` empty, `akrogon status` shows no `Missing:` lines; no grants needed — all proofs are local fixture runs.
- Restart boundaries: none needed; every proof run is seconds.
