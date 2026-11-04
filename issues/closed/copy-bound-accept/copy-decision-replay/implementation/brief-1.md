# Unit 1: copyFindingReferences replay gate

## 1. Goal

Implement plan decisions D1 and D2 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/plan.md`: when the rerun verdict's `findings` and `bound_evidence_sha256` equal the stored `verdict_snapshot`'s, each finding binds to its own snapshot index before new-finding routing, so `f<i>` operator decisions reach the finding the halt named.

## 2. Acceptance criteria

1. `copyFindingReferences(verdict, snapshot)` returns `verdict.findings.map((_, i) => i)` when `snapshot !== null` and the canonical JSON of `verdict.findings` + `verdict.bound_evidence_sha256` equals the canonical JSON of `snapshot.findings` + `snapshot.bound_evidence_sha256`; otherwise the existing `reference`/pages-subset rule runs unchanged.
2. The five `replay:` tests in `.claude/skills/write-satellite-content/test/verify-network.test.ts` pass. They are already committed red; you run them, you do not write or edit tests.
3. `bun run hooks:typecheck` still passes.
4. Every existing `copy cycle bound` and surrounding test in `verify-network.test.ts` still passes (the suite below).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `copyFindingReferences` (~line 1916), callers `routeCopyVerdict` (~2034), `rebaseCopyDecisions` (~1928), `awaitingRecordFor` and `copyDispositions` (~2490-2550).
- `plan.md` D1/D2 at the path above.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the `replay:` tests for the exact expected behavior.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/scripts/verify-network.ts` only.
- Add a private `canonicalJson(value: unknown): string` helper inside `verify-network.ts` (recursive key-sorted JSON serialization; pattern exists at `.claude/skills/_shared/libraries/homepage-design.ts` lines ~216-219 but is unexported — copy the few lines, do not import).
- Signature stays `(verdict: CopyVerdict, snapshot: CopyCycle['verdict_snapshot']) => (number | null)[]`.
- Wave 1, no prerequisite units, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test returns a mismatch.
- Do not change the state schema, baseline or rounds logic — the plan stores nothing new (D3/D5).
- Do not widen the equality beyond findings + bound sha (D2): a whole-verdict hash binds unrelated fields; different findings or bound sha means not a replay.
- Do not touch `advance-phase.ts`, `verify.md`, or any hook file — other unit owns verify.md; advance-phase is out of scope by plan D3.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A.

## 6. Ordered steps

1. Add `canonicalJson` helper and the replay gate at the top of `copyFindingReferences` (acceptance 1).
2. Run the targeted tests (acceptance 2, 4).
3. Commit on the worktree's detached HEAD with message `fix(copy-decision-replay): bind f<i> decisions on a verbatim verdict replay` and any repo-conventional trailer.

Advisory size: 1 file, under ~10 turns.

## 7. Commands

- `bun test --isolate -t 'replay:' ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test --isolate -t 'copy cycle bound' ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun run hooks:typecheck`
- Keep output via `akrogon run-check --name <label> -- <cmd>` per your harness rules; if `akrogon run-check` is unavailable in your worktree, paste the raw command result.

Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first if `node_modules` is missing.

## 8. Done-when, evidence and report

All `replay:` tests green, `copy cycle bound` suite green, typecheck green, one commit on the detached HEAD. Report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
