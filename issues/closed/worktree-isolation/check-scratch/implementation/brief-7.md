# Brief: W3-A unowned workflow drivers + docs audit

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u7

## 1. Goal

Plan decisions D3+D5 + done-criterion 6: move the remaining non-sibling `.temp` drivers in `.claude/workflow/scripts/` and the `client-voice-spine` capture-script defaults to `mkdtemp` roots under `os.tmpdir()` (kept evidence caller-named or printed), then audit docs/script comments so no framework test/script/doc text tells a writer to use `<checkout>/.temp` for scratch.

## 2. Numbered acceptance criteria

1. Each owned file no longer writes a default under `<checkout>/.temp`; scratch/kept defaults are `mkdtemp` roots under `os.tmpdir()` (kept-evidence dirs are printed in output or caller-flag-named).
2. `check-gate-run-receipts.ts` `root.temp` → mkdtemp; `check-apply-change-proof.ts:132` staging → mkdtemp; `test-satellite-network-blueprint.ts:641` tempRoot → mkdtemp.
3. `record-mockup-bundle.ts:56`, `record-mockup-video.ts:84`, `record-satellite-write-stage.ts:55`, `run-batch-lane-trace.ts` (if still `.temp` — W2-B may have it; skip if already moved) defaults → mkdtemp under `os.tmpdir()`, header lines updated.
4. `client-voice-spine` capture script defaults under `ROOT/.temp` (`capture-landing.ts` `DEFAULT_EVIDENCE_ROOT`/`FAILURE_ROOT`, `capture-research.ts`, `capture-website.ts`, `capture-review.ts`, `capture-verify.ts`, `capture-local.ts`) → `mkdtemp` under `os.tmpdir()` with the resolved path printed; `--evidence-root` flags keep working verbatim.
5. After a grep audit (`grep -rn "\.temp" .claude/workflow/scripts .claude/hooks/tests/fixtures/client-voice-spine`), every remaining `.temp` hit is either (a) contract string (consumer `.temp`, `proof-34b` owned by the sibling leaf, `/.temp/` handoff paths) or (b) a real path now under `os.tmpdir()`; docs/comments that instruct checkout `.temp` scratch are updated.
6. Owned scripts' self-tests / nearest tests stay green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/harness/scratch-repo.ts` (mkdtemp + cleanup precedent)
- `.claude/workflow/scripts/check-effort-guard-live.ts` (argValue pattern)
- `issues/open/worktree-isolation/recording-consumers/design.md` (what the sibling owns — do NOT touch `proof-34b` consumers, `run-*-proof.ts`, `context-acceptance-consumer.ts`)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts`

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/workflow/scripts/check-gate-run-receipts.ts` (root.temp at :330,:338,:378-380,:483)
- `.claude/workflow/scripts/check-apply-change-proof.ts:132` (staging — verify `run-apply-change-proof` is sibling-owned and untouched)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts:641`
- `.claude/workflow/scripts/record-mockup-bundle.ts:56`, `record-mockup-video.ts:84`, `record-satellite-write-stage.ts:55`
- `.claude/workflow/scripts/run-batch-lane-trace.ts` (only if `.temp` still present — W2-B may have moved it)
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts`, `capture-research.ts`, `capture-website.ts`, `capture-review.ts`, `capture-verify.ts`, `capture-local.ts`, `capture-stage-4-pitch.ts` — only their `ROOT/.temp` defaults (`DEFAULT_EVIDENCE_ROOT`, `FAILURE_ROOT`, `*_TMP_REL`, `EVIDENCE_ROOT`); consumer-side `.temp` reads (e.g. `<consumer>/.temp/hook-capture`) stay.
- Docs/comments: update each edited file's header Usage/default line; scan `.claude/docs/`, `.claude/skills/` md files for instructions pointing checkout scratch at `.temp` (contract docs like `input-manifests.md`, `dev-lens-connector` `.temp/integrations/` stay).

Prerequisites: none. Shared resource: none. Owned paths: the paths above.

## 5. Do-not, reasons, exceptions

- Do not touch `record-composition-spine.ts`, `run-*-proof.ts` files, `run-context-acceptance.ts`, `run-shape-inline-trace.ts`, `run-variant-count-proofs.ts`, `check-variant-count-proofs.ts`, `run-satellite-live-replay.ts`, `run-satellite-update-replay.ts`, `lib/context-acceptance-consumer.ts`, `lib/session-trace.ts`, `stop-excluded-worker.ts`, `dispatch-costs.ts` — sibling leaf or other units own them.
- Do not change what drivers record, only where their defaults live.
- `.temp` *strings* inside fixture/recording data stay verbatim.
- Keep `--evidence-root`/flag overrides working exactly; only defaults move.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

Restating: defaults move to os.tmpdir; consumer/contract/sibling paths untouched.

## 6. Ordered steps

Advisory size: ~15 files, ≤50 turns.

1. Workflow checkers (`check-gate-run-receipts`, `check-apply-change-proof`, `test-satellite-network-blueprint`) → mkdtemp. AC2.
2. Drivers (`record-mockup-*`, `record-satellite-write-stage`, `run-batch-lane-trace` if unmoved) → mkdtemp + headers. AC3.
3. client-voice capture defaults → mkdtemp + print; keep `--evidence-root` verbatim. AC4.
4. Grep audit + comment/doc updates. AC5.
5. Run nearest self-tests for each changed file; paste ignored-entry before/after.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/client-voice-spine.test.ts
bun test ./.claude/hooks/tests/test-satellite-network-paths.ts 2>/dev/null || true
```

Plus each changed script's documented self-test where cheap (`bun .claude/workflow/scripts/check-gate-run-receipts.ts --help`-style smoke if no real test exists).

## 8. Done-when, evidence and report

Defaults moved, audit clean of real checkout `.temp` writers (contract hits listed), tests green; `Test-Change:` trailers as applicable. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
