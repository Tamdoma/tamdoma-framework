# brief-3: homepage chain capture command

Worktree: /home/ivan/.akrogon/worktrees/framework/homepage-chain-recording-u3
Leaf branch base: homepage-chain-recording @ e2297f029 (includes seed + look-alike lib)

## 1. Goal

Plan D1-D8/U3: `.claude/workflow/scripts/record-homepage-chain.ts` — the capture command that runs the one paid two-site run inside a `createReplayConsumer` consumer and writes the spine recordings.

## 2. Numbered acceptance criteria

1. Exported seams the committed test uses: `parseGrantFlag(argv: string[]): string` (returns the grant literal; throws on absent `--grant`, empty value, or a value != the literal), `runPreflight(sourceRoot: string): void` (throws on `git status --porcelain` non-empty — the dirty-worktree break), `spendGate(captureDir: string, spendLedgerPath: string): {ok: boolean, actual: number, recorded: number}` (actual = Σ `total_cost_usd` over `result-*.json` in captureDir, recorded = `cumulative` in the ledger file; `ok=false` when recorded < actual).
2. Flow (grant literal `--grant "G1: the one two-site paid run plus the charting launch proof (2026-10-23)"`; refuse before any consumer work without it):
   a. `runPreflight(sourceRepo)` → `runRoot = mkdtempSync('homepage-variety-run-')` → `createReplayConsumer(path.join(runRoot,'evidence'))` → `applyConsumerEnv(consumer)`, strip `CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, `CLAUDE_CODE_EFFORT_LEVEL` (live-replay `STRIPPED_SESSION_ENV` set).
   b. `bootstrapWorkspaceState(paths)`; copy `seed/` → consumer (control → `.spec/.../<id>/`, `00-network` + `sites/` → `seo/satellite-network/<id>/`); `enterBlueprint --at network-homepage-design`.
   c. W1: `design-prep.ts <id>` → `network-plan.json` handoff on a design slot → record step `plan` → park the handoff to `homepage-design-handoffs-dispatched/` (live-replay pattern).
   d. W2: `design-prep.ts` → display-copy handoffs → `launchSkillSessionAsync` invoking `write-satellite-content` directly (own pin `claude-sonnet-5-5/high`), both sessions side by side → `recordStep(display-copy)`.
   e. W3: `design-prep.ts` → `site-1.json` on a design slot; `site-2.json` is NOT dispatched — instantiate the planted look-alike (`lib/homepage-lookalike.ts`) from site-1's design dir into site-2's `05-design-system/homepage-design/` using `planted/palette.json`; write the site-2 handoff's log file (log-facts `result: done`, unit `site-2`, `kind: planted`) and record its outcome via `evaluateAttempt(handoffAbs, logAbs)`; `recordStep(design, site-2)`; if `evaluateAttempt` cannot produce a `complete` current record for unit `site-2`, fall back to `advanceOrdinary` and note it in the run log; otherwise `advanceChecked --manifest` to `network-build` — the fallback is `advanceOrdinary('network-homepage-design','network-build')` when the manifest close refuses only on the planted unit.
   f. Build: `run-sites.ts --network <id> --dev-source`, then `writeAuditEvidence`, then `run-sites.ts --network <id> --audit-evidence-dir <dir> --upgrade 00-network/renderer-upgrade.json`; `advanceOrdinary` through `review-prep`.
   g. `prepare-rendered-review.ts <id>` (real browser — `SATELLITE_REVIEW_CAPTURE_STUB` unset); review batch: handoffs under `08-review/handoffs` on `test-rendered-satellite-batch` slots via `runBatchChunk`; `advanceChecked --manifest` to `network-review-verify`; `runGatePhase` → verify writes `site-2/05-design-system/design-review-request.json` naming the planted pair. Assert that file exists and `source === 'homepage-variety'` with a pair `[site-1, site-2]` (either order); a site-1 request or missing file stops and reports — never retry.
   h. W5: `enter-blueprint --at network-homepage-design` → `design-prep.ts` → repair handoff for site-2 → dispatch on design slot → `recordStep(repair)` → `advanceChecked --manifest` to `network-build`.
   i. Rebuild both sites (same two `run-sites` passes), re-run `prepare-rendered-review` (recaptures; the request fingerprint changed with dist hashes), review batch wave, `advanceChecked --manifest`, second `runGatePhase` → assert both manifests' `acceptance` is non-null → `advanceChecked --gate-handoff` to `network-human-gate`.
   j. Spend gate: before every launch wave (W1, W2, W3, W4, W5, W6) call `spendGate` and stop when `actual` passes USD 15 or `!ok`; write `<runRoot>/spend.json` `{rounds:[{wave, added}], cumulative}` after each wave.
   k. Tier checks: `checkChildTier` on every dispatch — `claude-opus-5-5/medium` for slot-dispatched children, `claude-sonnet-5-5/high` for `write-satellite-content`; a failed check stops the run.
   l. `readTrapHits(consumer)` must be empty at end; cleanup removes runRoot + `~/.claude.json` projects keys under runRoot on success AND failure, then asserts their absence (record-satellite-write-stage `cleanup()` shape).
3. Recordings at `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/` per plan D8: `s1-display-copy/` (both home-display.json + sessions + meta.json), `s2-network-design-plan/` (directions + meta), `s3-site-1-design/`, `s3-site-2-planted/` (design dirs + planted spec note + meta), `r4-site-2-repair/` (design dir + request file + meta), `s5-review-negative/`, `s5-review-accept/` (variety-findings, both site-review.json, repairs envelopes, design-review-request.json (negative), meta). Each `meta.json`: `case`, `capture_command`, `claude_version`, `source_revision`, `recorded_at_utc`, `grant`, `total_cost_usd`, `session_ids`, `wave`. Transcripts kept per dispatch like record-satellite-write-stage.
4. `.claude/workflow/scripts/test/record-homepage-chain.test.ts` passes unchanged (committed red; edit no test).
5. Usage doc header + `usage:` line in the command.
6. Export `runBatchPhase`/`runBatchRecovery` from `run-satellite-live-replay.ts` only if you actually reuse them; prefer reusing `runBatchChunk` + `advanceChecked` directly like `runDesignPhase` does. Minimal change: export what's needed, no refactor.

## 3. Read-first list

- `.claude/workflow/scripts/record-satellite-write-stage.ts` — structure to copy (consumer, sessions, meta.json, cleanup).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — `runDesignPhase` (W1/W2/W3 wave machinery), `runGatePhase`, `runBatchChunk`, `runBatchRecovery`, `advanceChecked`, `writeAuditEvidence`, `skillPrompt`, `consumerPaths`, `bootstrapWorkspaceState`, `enterBlueprint`, `applyConsumerEnv`, `readPinnedTier`, `slotGroupMembers`, `repoRel`.
- `.claude/workflow/scripts/test/record-homepage-chain.test.ts` — locked API surface.
- `.claude/workflow/scripts/lib/homepage-lookalike.ts` — landed API.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt` signature (handoffPath, logPath).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — emission order and consumed-request semantics.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owns: `.claude/workflow/scripts/record-homepage-chain.ts` (+ one-line export additions to `run-satellite-live-replay.ts` only if reused). Recordings/ dir is written at run time (U4), not in this unit — the command creates it.

Consumed: `lib/homepage-lookalike.ts` `instantiatePlantedLookalike` (landed); `seed/` (landed); `planted/palette.json` (landed); helpers named above.

## 5. Do-not, reasons and exceptions

- Do not edit committed tests — mismatch return instead.
- Do not dispatch the site-2 design handoff — the plant replaces it; no gate bypass means the manifest/outcome path must be honest, not faked.
- Do not relaunch a session to replace a result (grant bound); a failed session stops the run and cleans up.
- Do not write `.env` or read env files; the consumer env comes from `applyConsumerEnv`.
- Do not add product-code fixes inside this unit — the brief's repair scope applies at run time (U4); structural bugs found now return as mismatches with evidence.
- The two `run-sites` passes mirror live replay's two-pass build; do not collapse them.

## 6. Ordered steps

1. Read `record-satellite-write-stage.ts` + `runDesignPhase`; write the command skeleton (preflight, grant, run root, consumer, seed copy, cleanup).
2. Wire waves W1-W3 (prep/readPrep/jobFor pattern from `runDesignPhase` — you may extract its loop or call it where the semantics match; the design wave is custom because of the plant).
3. Wire build + review + verify + W5/W6.
4. Recordings + spend ledger + meta.
5. Run the committed test green; `bun run hooks:typecheck` clean for your files.

Advisory: 1 big file (~600-800 lines) + small exports, under 60 turns.

## 7. Commands

- `bun test ./.claude/workflow/scripts/test/record-homepage-chain.test.ts`
- `bun run hooks:typecheck`
- `bun ./.claude/workflow/scripts/record-homepage-chain.ts` (must exit 2 with usage, no launches) — report its stderr
- `bun ./.claude/workflow/scripts/record-homepage-chain.ts --grant "wrong"` (must exit non-zero before consumer build)

Keep output via `akrogon run-check --name record-cmd -- <cmd>`; cite `check record-cmd: <exit> <path>` lines.

## 8. Done-when, evidence and report

Committed test green, usage/refusal exits verified, typecheck clean for the new file. Commit `feat(homepage-chain-recording): homepage chain capture command` on the detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
