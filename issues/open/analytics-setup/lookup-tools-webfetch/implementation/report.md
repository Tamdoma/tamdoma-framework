# Implementation report: lookup-tools-webfetch

Base: `09f8b8047` (`add issues`) · Head: `5159ac9a9` on branch `lookup-tools-webfetch`.

Delegated mode (config `implement: subagents`), 3 waves, 5 units. All five units landed clean; cherry-picks conflict-free.

## Commits

- `fde05c44a` (U1) — WebFetch unban: orchestrator.md/browser-default.md document-fetch choice; `default-browser-policy.ts` instruction lane removed (`scanInstructionTextFile`, `collectInstructionSurfaceFiles`); tests/fixtures/snapshot updated. Test-Change trailers on the three changed test/fixture files.
- `e6a7d2caf` (U2) — `WebSearch, WebFetch` appended to `tools:`/`allowed-tools:` on arch-create-analytics-config, dev-build-astro, dev-cf-workers-deploy, dev-assemble-batch, meta-batch-slot-1..10, `make-batch-slots.sh`, `_template/SKILL.md` comment.
- `b5f98357f` (U3) — dev-assemble-batch + parallel.md turn shape (read stage → needed lookup rounds → write stage, `Turns:` = 2 + rounds); `context-build.ts` renders `subject_identity`; `handoff-schema.md` field row; inject-context.test.ts case (red→green).
- `83c0fa269` (U4) — `subject_identity` transported: `HandoffFields`/`batchHandoffJson` emit, manifest read on create, envelope `raw` read on repair; batch-scripts.test.ts case; prep subroutine note.
- `8bac6fdc1` (U5) — `run-lookup-tools-proof.ts` driver (478 lines, reuses session-trace + context-acceptance-consumer).
- `5159ac9a9` (A) — F2 fix: dev-assemble-batch log format gains `## Summary`/`Coverage:` block + DONE|PARTIAL|FAILED reply contract (log-route hook requires it; the first live run's log Write was blocked without it); surgical `checksums.json` update for the four leaf-touched hook files only (full regen pulls ~45 unrelated drifted entries per lesson 2026-09-26).

## Commands run and results

| Command | Result | Wall time |
|---|---|---|
| `bun test ./.claude/hooks/tests/default-browser-policy.test.ts` | 9 pass, 0 fail (repo tree: 0 violations / 2219 files) | seconds |
| `bun test ./.claude/hooks/tests/inject-context.test.ts` | 38 pass, 0 fail | seconds |
| `bun test ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts` | 66 pass, 0 fail | seconds |
| `AKROGON_BASE=09f8b8047 bun run hooks:parity` | 17 pass, 0 fail | seconds |
| `bun run contracts:verify` | `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio) | seconds |
| `bun run hooks:selftest` | 2208 pass, 0 fail across 146 files | ~2 minutes |
| `bun run hooks:typecheck` | clean (exit 0) | seconds |
| `bun .claude/workflow/scripts/run-lookup-tools-proof.ts` | **PASS** — arch + batch halves, real WebSearch+WebFetch returning content under `skipPermissions: false` | ~4 minutes |

## Criterion evidence

1. **WebFetch unbanned, scan clean** — commit `fde05c44a`; `default-browser-policy.test.ts` green incl. repo-tree scan.
2. **Tool declarations** — commit `e6a7d2caf`; `grep -l WebFetch` hits all 15 SKILL.md files + generator + template; `contracts:verify` ok.
3. **Live proof** — `.temp/lookup-tools-proof/5159ac9-20261007T121120Z/` (copied to `implementation/proof-5159ac9/`): arch session `4c93f030` dispatched `arch-create-analytics-config` → child WebSearch+WebFetch of GA4 dataStreams docs returned content; batch session `6147caa4` dispatched `meta-batch-slot-1` → `dev-assemble-batch` worker ran WebSearch+WebFetch, wrote `Turns: 3`, `Coverage: complete`. Both `claude -p --allowedTools Skill` at `claude-sonnet-5-5`/`high`, consumer `.temp/proof-34b/consumer` built from this leaf's committed head.
4. **subject_identity transport** — commit `83c0fa269` (emit) + `b5f98357f` (render); emitted handoff in proof shows `subject_identity` verbatim; transcript shows the rendered section.
5. **Turn shape** — commit `b5f98357f`; worker log records `Turns: 3` = 2 + lookup rounds; no cap text remains.

## Decisions and interpretations recorded for review

- **D7 interpretation (pin)**: criterion 3's "(Sonnet 5.5)" applied to the launched `-p` session pin, not the slot fork. The `slot-worker-pin-mismatch` hook (observed live: session `3c6ee9f9` pretool block) forces worker pin == slot pin; `dev-assemble-batch` is `claude-opus-5-5/medium`, so the batch half dispatched via `meta-batch-slot-1`. Design's named worker won over the parenthetical. Sessions still launched at sonnet-5-5/high.
- **F2 (leaf gap found by proof, fixed by A)**: `dev-assemble-batch` log format lacked `## Summary`/`Coverage:` that `validate-log-route.ts` requires — first run's log Write was blocked. Fixed in `5159ac9a9` (mirrors `write-batch` shape).
- **F3 (harness note)**: `.temp/proof-34b/consumer` is shared and wipe-rebuilt per run; the driver detects mid-run overwrite (`consumer-state-overwritten`) and fails fast.
- **Fixture mechanism**: the lookup tasks ride in handoff `objective`/unit spec text — instructions inside handoffs are this leaf's trigger mechanism.

## Known limitations

- `subject_identity` shape is pass-through (no emit-side validation) — by design; upstream authors own the shape.
- The proof's batch half exercises `dev-assemble-batch` via its opus group, not a sonnet slot — see D7 note.
- First proof run's evidence (worker worktree `.temp/`) was lost on `git worktree remove`; the preserved artifacts are the lane re-run at `5159ac9a9` in `implementation/proof-5159ac9/`.

## Unverified criteria

None. All five done-criteria have passing evidence at head `5159ac9a9`.

## check.fix (2026-10-07) — F1 Sonnet-child proof

B's check.repair handed F1 to A: criterion 3 requires a Sonnet-5.5 child in BOTH contexts; the prior proof ran opus/medium children.

### Repairs

- `a728e1f15` — Repinned `arch-create-analytics-config` to `claude-sonnet-5-5`/`high` (the arch half's child IS the dispatched skill, so its frontmatter pin is the child pin; B's "arch context with the required child pin"). Added oracle entry with `paired_check` basis and `pin-record.md` documenting the criterion basis. Switched the batch half to `test-meta-tag-batch` (sonnet/high) through `meta-batch-slot-6` — the plan's intended sonnet group. `test-meta-tag-batch` gained `WebSearch, WebFetch`, lookup-rounds work shape, and the `## Summary`/`Coverage:` log+reply contract (same hook requirement B found on dev-assemble-batch). Driver now runs `checkChildTier` per half and records `child_tier`/`child_models`/`child_efforts`.
- `283c16798` — Driver declares a consumer-local `meta-tag-writing` phase (`skill: test-meta-tag-batch`, `parallelizable`) in the copied blueprint; production blueprints untouched. Resolves `skill-not-allowed-in-phase` — test batch workers are assigned to no production phase by design.
- `b1cc8fe49` — `skill-effort-pins.test.ts` design table moved `arch-create-analytics-config` to SONNET_HIGH and recounted (high 19→20, medium 61→60). Cited outcome: brief criterion 3. `Test-Change:` trailer on the commit; checksums.json entry refreshed.

### Proof at repair head b1cc8fe49

`bun .claude/workflow/scripts/run-lookup-tools-proof.ts` → PASS both halves (~4 min). Evidence at `implementation/proof-b1cc8fe/`:

- arch: `Skill(arch-create-analytics-config)` child, all 19 assistant messages `claude-sonnet-5-5`/`high`; WebSearch + WebFetch returned content.
- batch: `Skill(meta-batch-slot-6)` → `test-meta-tag-batch` child, all 11 assistant messages `claude-sonnet-5-5`/`high`; WebSearch + WebFetch returned content; worker log `Turns: 3`, `Coverage: complete`.
- Both sessions `claude -p --allowedTools Skill` (skipPermissions: false), consumer `.temp/proof-34b/consumer` rebuilt at head `283c167`.

### Checks at repair head

- `hooks:selftest` — 2209 pass / 0 fail (~2 min).
- `hooks:parity` — 17/0. `contracts:verify` — ok. `hooks:typecheck` — 0.
- Focused: contracts-verify, inject-context, batch-scripts, default-browser-policy — 152 pass / 0 fail.

### F2 verification (B's repair, 0f2973c02)

Confirmed in this pass's runs: `inject-context` unavailable-facts test passes (114-file suite above), worker guidance carries owner-return residue path. Not re-repaired.
