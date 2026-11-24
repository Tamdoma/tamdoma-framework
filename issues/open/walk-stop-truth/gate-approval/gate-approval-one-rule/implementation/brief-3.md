# Worker brief 3 — U3: satellite tests/fixtures + design doc updates

## 1. Goal

Implement plan decisions D7–D8 of leaf `gate-approval-one-rule` outside `.claude/hooks/tests/`: every `approveSatelliteGate`/`resolveCheckpointGate` approve call site in skill tests compiles and behaves under the new required proof; the design docs that teach the old shape carry the new one.

## 2. Numbered acceptance criteria

1. Every `approveSatelliteGate` call in the owned files passes a 4th `proof` argument. Resolve legs stamp via the real spawned UserPromptSubmit hook first and pass `{kind:'stamp', stampedGate}` from `getCheckpointGate()`; refuse legs or no-stamp call sites pass `{kind:'recorded_intent', recordedAt: <iso>}`. `approveSatelliteGateFromIntent` call sites stay unchanged — it already supplies `recorded_intent` internally.
2. `resolve-gate.test.ts` (hooks tests): pre-existing tests keep their assertions — approve calls get `proof: {kind:'recorded_intent', recordedAt: '…'}` (they stamp no prompt); `manual-gate-entry.test.ts` needs an `import { getCheckpointGate, … }` if absent, then the same stamping: a gate seeded `awaiting_user` gets stamped by `runPrompt`, and the approve call passes `stamp` proof.
3. `.claude/skills/admin-satellite-approve/test/body-binding-gate.test.ts` and `fixture.ts`: `approveSatelliteGate` call sites get proofs — the approve-from-stamp legs seed a stamped gate (spawn `bun .claude/hooks/userprompt/userprompt-controls.ts` with a `UserPromptSubmit` payload like `resolve-gate.test.ts`'s `runPrompt` does, with env carrying `CLAUDE_PROJECT_DIR=<fixture root>` and `TAMDOMA_TEST_SPEC_ROOT=<temp spec root>`). `fixture.ts` helpers stay helpers.
4. `.claude/skills/admin-satellite-approve/test/purchase-approval.test.ts`: approve legs stamp.
5. `.claude/skills/admin-satellite-reject/test/reject-branch.test.ts`: `approveSatelliteGate` call sites get proofs — the armed `awaiting_user` state where the arm approves stamps first.
6. `spec-fixture.ts` files: their explicit `approve` writes (reject spec-fixture line ~57 `writeResult` approve; discard spec-fixture) become stamped-then-proof or carry the resolved state truthfully — the fixture still represents a resolved gate. No `prompt_stamp` literals hand-written into seed JSON; the old `approve` field in reject spec-fixture is a *result record*, which stays truthful — only code paths that call `resolveCheckpointGate`/`approveSatelliteGate` change.
7. Design docs the leaf changed-code makes stale are updated: `.claude/hooks/infrastructure/resolve-gate-design.md` (L15 prompt_stamp sentence — extend it to record the stamped-vs-intent outcome record), `.claude/hooks/phase-advance-design.md` (L319 — the "approve used to be stamp-gated" sentence now says approve requires a proof: a prompt stamp or a recorded intent), `.claude/skills/admin-satellite-approve/design.md` (L78 `approveSatelliteGate(networkId, nowIso?, caps?)` signature gains `proof`; the prompt-stamp discussion records the two proof kinds). `.claude/skills/admin-satellite-reject/design.md`, `admin-satellite-capture-brief/design.md`, `admin-satellite-discard/design.md` keep their own meaning — edit only where a line states the old approve semantics.
8. Owned files' tests green under section 7; `bun run hooks:typecheck` shows no errors attributable to your files.
9. Fixture corrections in `.claude/hooks/tests/resolve-gate.test.ts` (evidence from wave-1 verification):
   a. The temp-root `.claude` must mirror an installed project's layout — installed repos symlink the whole `.claude` to the framework, so `bun .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` resolves `../../../hooks/infrastructure/...` through the link. The fixture currently copies only `skills`/`workspaces`/`extensions`/`schemas`. Add `symlinkSync(join(sourceRoot,'.claude','hooks'), join(tempRoot,'.claude','hooks'), 'junction')` and the same for `'workflow'` after the existing `cpSync` loop, so the leaf's c4 test (which spawnSync's the refusal-printed command with `cwd: tempRoot`) can resolve the script's `../../../hooks` import.
   b. `readHookState()` caches for ~1s; reads after a spawned subprocess mutates state (the new c1/c4 tests, and any pre-existing test that spawns a CLI) must use `readHookState(true).checkpoint_gate`, the pattern `checkpoint-approval-skill.test.ts` already uses — including when building a `stamp` proof after `runPrompt` (never build `stampedGate` from a cached unstamped read). Apply to every post-subprocess `getCheckpointGate()`/cached read in the file's tests that assert post-CLI state.

## 3. Read-first list

- `.claude/hooks/tests/resolve-gate.test.ts` — its `runPrompt`/`runRejectCli`/`runApproveCli` helpers (the leaf's new tests use them; extend for the pre-existing approve calls).
- `.claude/hooks/tests/manual-gate-entry.test.ts` — approve call sites L313-335.
- `.claude/skills/admin-satellite-approve/test/fixture.ts` — `buildApproveFixture`/`resolvePaths`/`TAMDOMA_TEST_SPEC_ROOT` handling.
- `.claude/skills/admin-satellite-approve/test/body-binding-gate.test.ts` — `approveSatelliteGate` L107, L161-167.
- `.claude/skills/admin-satellite-approve/test/purchase-approval.test.ts` — approve L348.
- `.claude/skills/admin-satellite-reject/test/reject-branch.test.ts` — `approveSatelliteGate` L209, L239-240 and `writeHaltReasons` approve call sites (L115-116, L144).
- `.claude/skills/admin-satellite-discard/test/spec-fixture.ts`, `admin-satellite-reject/test/spec-fixture.ts`, `admin-satellite-approve/test/spec-fixture.ts` — fixture approve fields.
- `.claude/hooks/infrastructure/resolve-gate-design.md`, `.claude/hooks/phase-advance-design.md`, `.claude/skills/admin-satellite-approve/design.md`, `.claude/skills/admin-satellite-reject/design.md`, `.claude/skills/admin-satellite-capture-brief/design.md`, `.claude/skills/admin-satellite-discard/design.md` — the doc lines named in AC7.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Interface (already landed on your HEAD):
```ts
approveSatelliteGate(networkId: string, nowIso?: string, caps?: SpendCaps, proof: GateApprovalProof): Promise<…>
type GateApprovalProof = {kind:'stamp'; stampedGate: StampedCheckpointGate} | {kind:'recorded_intent'; recordedAt: string}
```
`getCheckpointGate()` returns the persisted gate; after a spawned-hook stamp it carries `prompt_stamp`. Pattern for stamping inside a fixture test (copy the `runPrompt` shape in `.claude/hooks/tests/resolve-gate.test.ts`): `spawnSync('bun', [path.join(REPO,'.claude/hooks/userprompt/userprompt-controls.ts')], {input: JSON.stringify({hook_event_name:'UserPromptSubmit', session_id:'<slug>', prompt:'<text>'}), env:{...process.env, CLAUDE_PROJECT_DIR: <fixture target root>, TAMDOMA_TEST_SPEC_ROOT: <spec root>}, cwd:<fixture root>, encoding:'utf8'})` — match each fixture's own env wiring rather than inventing globals.

Owned paths: `.claude/hooks/tests/resolve-gate.test.ts`, `.claude/hooks/tests/manual-gate-entry.test.ts`, `.claude/skills/admin-satellite-approve/test/{body-binding-gate,fixture,purchase-approval,spec-fixture}.ts`, `.claude/skills/admin-satellite-reject/test/{reject-branch,spec-fixture}.ts`, `.claude/skills/admin-satellite-discard/test/spec-fixture.ts`, plus the design docs in AC7. Do not touch `intent-approve.test.ts` or `reject-branch.test.ts`'s result JSON seeds beyond what AC6 allows.

Worker worktree creation commit: filled by A at spawn — record `git rev-parse HEAD` in the report. On your HEAD, `bun .claude/skills/...` printed commands will fail to resolve `../../../hooks` inside the temp root until correction (a) above lands — that is precisely what you fix.

## 5. Do-not, reasons and exceptions

- Write or edit no new tests and change no existing assertions — call-site proofs, fixture seeding and doc lines only; a planned test that is wrong or stays red returns a mismatch.
- Do not touch `hook-state.test.ts` or the other `.claude/hooks/tests/` files in brief-2's ownership, and no product `.claude/hooks/` or `.claude/skills/*/scripts/` files.
- No hand-written `prompt_stamp` in seed JSON — stamps come from the spawned hook only (D7); the exception is a fixture field that records a *result* (a resolved outcome record may carry its truthful fields).
- Never run `git stash` — shared stash; WIP-commit then `git reset --soft <creation commit>` into the returned commit.
- Return a mismatch instead of changing scope or interfaces; the exception is a revised brief from A. Restated: product edits and new tests come back to A.

## 6. Ordered steps

1. `.claude/hooks/tests/resolve-gate.test.ts` — pre-existing approve calls get `recorded_intent` proofs (AC2).
2. `manual-gate-entry.test.ts` (AC2).
3. Satellite approve tests + fixtures (AC3, AC4, AC6).
4. `reject-branch.test.ts` + reject `spec-fixture.ts` (AC5, AC6).
5. Design docs (AC7).
6. Run section-7 commands.

Advisory size: ~10 files, under 50 turns.

## 7. Commands

First: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.

Then:
- `bun test --isolate ./.claude/hooks/tests/resolve-gate.test.ts ./.claude/hooks/tests/manual-gate-entry.test.ts`
- `bun test --isolate ./.claude/skills/admin-satellite-approve/test/body-binding-gate.test.ts ./.claude/skills/admin-satellite-approve/test/purchase-approval.test.ts`
- `bun test --isolate ./.claude/skills/admin-satellite-reject/test/reject-branch.test.ts`
- `bun test --isolate ./.claude/skills/admin-satellite-discard/test/intent-approve.test.ts`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

All acceptance criteria hold; listed tests green; docs updated; one commit on the worktree HEAD with `Test-Change:` trailers — one per changed test file naming what changed (approve-call proof arguments, hook-spawned stamping) and that no existing expectation changed, except reject spec-fixture if its seeded result field needed re-writing, which cites the new proof semantics.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
