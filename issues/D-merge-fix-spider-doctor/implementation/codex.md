# Position

The implementation plan is directionally correct and execution-ready, but it needs one important tightening before implementation: split primitive retry verification from doctor rendering verification. The plan currently describes doctor tests that mock `runtime.sshExec` with a sequence like `[transport-error, transport-error, remote-exit]`. That will not test retry inside the primitive, because `runtime.sshExec` is already the post-retry boundary. If a test replaces that function, it bypasses the retry loop entirely.

The implementation should keep the approved architecture:

- `integrations/_internal/ssh.ts` owns the real `sshExec`, classification, retry policy, typed transport/timeout errors, and `unwrapRemoteExit`.
- `integrations/seo-spider/shared.ts` owns seo-spider-specific doctor rendering through `buildRemoteStep`, transport-aware `nextDoc`, and the existing runtime hook surface.
- `scpDownload` remains seo-spider-local.
- Every remote-command doctor step, including optional `version`, goes through `buildRemoteStep`.
- Every non-doctor `sshExec` call site is either wrapped with `unwrapRemoteExit` or explicitly handles the union.

The implementation should not create a second global override system for `_internal/ssh.ts`. The lower-complexity route is: keep seo-spider's `RuntimeHooks` for integration tests, and make the shared primitive accept per-call injectable dependencies for primitive unit tests. That gives us two clean test layers without adding global mutable state to `_internal/ssh.ts`.

# Recommended Direction

Use the implementation plan, with these execution refinements.

First, design `integrations/_internal/ssh.ts` around explicit dependencies, not module globals:

```ts
export interface SshExecDeps {
  spawn: (args: string[], options: SshSpawnOptions) => SshProcess;
  delay: (ms: number) => Promise<void>;
  cwd: string;
}
```

Exact names can differ, but the pattern matters. The production `sshExec(options)` supplies real Bun process spawning, real delay, and a resolved repo root/current working directory. Tests can call `sshExec(options, fakeDeps)` to verify retry behavior without touching seo-spider's runtime hooks.

Second, make timeout detection explicit. The current implementation kills the process in a timer and then returns the process exit code. The new union cannot infer timeout solely from `exitCode`; it needs a local `timedOut` flag set before `proc.kill()`. If `timedOut` is true when the process settles, return `{ kind: 'timeout', ... }` regardless of stderr signature matching.

Third, keep streaming behavior intentionally boring. For `stream: true`, run once with inherited stdio, no retry, no signature classification, and return `remote-exit` with empty captured strings. The plan's streaming exclusion is correct. Do not try to guess transport classification from exit 255 when stderr was not captured.

Fourth, keep the doctor helper simple and local. `buildRemoteStep` should receive an already-classified `SshExecOutcome` and produce a `DoctorStep`. It should not know retry counts, stderr signatures, or process details. Its only job is faithful UI/result translation.

Fifth, use two categories of tests:

- Primitive tests against `_internal/ssh.ts`: fake spawner returns exit 255 plus retryable stderr twice, then success; assert 3 spawned processes, 2 delay calls, and final `remote-exit`. Also test persistent transport failure, non-retryable auth failure, timeout, and streaming exclusion.
- Seo-spider doctor tests: mock `runtime.sshExec` to return already-classified outcomes; assert `detail`, `kind`, short-circuit, and `nextDoc`.

This keeps the proof aligned with the architecture. Retry is verified where retry lives. Doctor wording is verified where wording lives.

# Risks

The highest risk is false test confidence. If the retry-then-success test is written only at the doctor layer with a mocked `runtime.sshExec`, the retry loop can be broken while the test still passes. The implementation plan must require direct primitive tests through fake process spawning or an equivalent dependency seam.

The second risk is `_internal/ssh.ts` accidentally depending on seo-spider utilities. The current `sshExec` calls `repoRoot()` from `integrations/seo-spider/shared.ts`. The lifted module must not import that helper back from seo-spider, or the architecture becomes circular and the shared primitive is not actually shared. The shared module should resolve cwd independently or receive it as a dependency/default.

The third risk is TypeScript coverage. `bun run hooks:typecheck` does not include `integrations/**` in `tsconfig.hooks.json`. It is still useful for framework hooks, but it will not prove the new integration module type-checks. Verification must include `bun test integrations/tests` and `bun run integrations:verify`; if implementation wants TypeScript-only coverage for integrations, it should add or use an integration-specific typecheck rather than assuming `hooks:typecheck` covers these files.

The fourth risk is public report shape drift. Adding `DoctorStep.kind` is approved, but all pre-remote local steps (`env`, `ssh-key`, `ssh-binary`, `scp-binary`) also need `kind`. They should be `kind: 'ok'` on success and `kind: 'remote-failure'` or a better local-failure name only if the approved union is expanded. Because the approved kind union has no local-failure variant, use `remote-failure` for failing preflight/domain setup steps or revise the type before implementation starts. Do not leave these steps untyped with casts.

The fifth risk is over-wrapping the non-doctor command files. Repo search shows most non-doctor SSH calls are centralized in `integrations/seo-spider/shared.ts` helpers, not necessarily inside `commands/pull.ts`, `commands/resolve.ts`, and `commands/project.ts` directly. Implementation should enumerate actual `runtime.sshExec` call sites in `shared.ts` and update those; do not spend time hunting for nonexistent direct command-file calls beyond verification.

The sixth risk is error class design. `TransportError` and `SshTimeoutError` should carry structured fields (`reason`, `stderr`, `exitCode`, `attempts`, `elapsedMs`) because non-doctor callers will initially propagate them. Avoid string-only errors; otherwise the new classification is lost at the exact boundary where it might later be rendered better.

# Simpler Alternative

If implementation discovers that adding a dependency-injected spawner to `_internal/ssh.ts` is too much churn, the fallback should still preserve the architecture: keep `sshExec` in `_internal/ssh.ts`, but unit-test retry by exporting a small pure classifier and retry-decision helper, then use one integration-style test for the full process boundary. This is weaker than fake-spawner tests because it does not prove the loop orchestration, so it should be used only if Bun process mocking is impractical.

Do not fall back to testing retry via `setSeoSpiderRuntimeForTests`; that mock seam is above the primitive and cannot verify primitive retry.

# Checklist

- [ ] Keep the approved A2/B3/C/D1 decisions unchanged.
- [ ] Create `integrations/_internal/ssh.ts` without importing from `integrations/seo-spider/shared.ts`.
- [ ] Include explicit `timedOut` tracking in the lifted `sshExec`.
- [ ] Keep `stream: true` single-attempt and unclassified beyond `remote-exit`.
- [ ] Export `SshExecOutcome`, `SshTransportFailureReason`, `TransportError`, `SshTimeoutError`, `unwrapRemoteExit`, and the retry constants from `_internal/ssh.ts`.
- [ ] Keep seo-spider `RuntimeHooks.sshExec` as the integration-level mock seam returning `Promise<SshExecOutcome>`.
- [ ] Add primitive tests that exercise retry through fake spawner/deps, not through `setSeoSpiderRuntimeForTests`.
- [ ] Add doctor tests that exercise `buildRemoteStep`, `DoctorStep.kind`, and transport-aware `nextDoc` through classified outcome mocks.
- [ ] Update every local doctor step to include the new `kind` field.
- [ ] Enumerate actual `runtime.sshExec` call sites with `rg` and wrap/branch each one.
- [ ] Verify with `bun test integrations/tests` and `bun run integrations:verify`.
- [ ] Do not claim `bun run hooks:typecheck` validates integration TypeScript unless an integration tsconfig is added or the command is changed.

## Rebuttal Addendum

Claude's implementation position is strongest where it calls out Step 2 and Step 9 as the danger zone. I agree. The local `CommandResult` removal, new union import, `RuntimeHooks` return-shape change, and test mock migration are the places where a stale flat result could survive if the type shape is too permissive. Synthesis should preserve Claude's pre-flight greps for `sshExec(`, `CommandResult`, and `DoctorStep`.

I also agree with these Claude refinements:

- `SshExecOutcome.kind` must be required, never optional.
- `DoctorStep.kind` should be required unless a concrete external consumer forces a different shape.
- `buildRemoteStep` should take an `onRemoteExit` callback returning only `{ ok, detail }`, so callers cannot forget to populate `kind`.
- `unwrapRemoteExit` should be exhaustive and `TransportError` / `SshTimeoutError` should set `name` and structured fields.
- Timeout must win over stderr classification when the kill timer fired.
- Each retry attempt needs its own timeout timer scope.
- The docs should land after code behavior is settled, so `ssh-troubleshooting.md` describes the actual emitted reasons and wording.

Where I disagree is Claude's proposed micro-simplification: "try the harness-only path first; add DI only if harness-only is insufficient." Harness-only mocking is insufficient by construction for the most important new primitive behavior. `setSeoSpiderRuntimeForTests` replaces `runtime.sshExec`; it cannot prove that `_internal/ssh.ts` retries a real process result before returning a final `SshExecOutcome`. It can only prove that doctor renders the outcome it was handed. That is useful, but it is a different layer.

The implementation needs a dependency seam in `_internal/ssh.ts` or an equivalent primitive-level fake process path before the retry acceptance criteria can be honestly verified. This does not need to become a generic DI framework. A second optional argument such as `{ spawnFn, delayFn, cwd }` is enough. Without it, the retry-loop tests either sleep and spawn real SSH, or they mock above the loop and miss the bug.

I also disagree with making primitive tests temporary. Claude suggests a small `_internal/ssh.test.ts` could be deleted if duplicated by doctor-layer tests. It should stay. Doctor tests and primitive tests do not duplicate each other:

- primitive tests prove retry, classification, timeout precedence, streaming exclusion, and non-retryable auth handling;
- doctor tests prove `detail`, `kind`, short-circuit, and `nextDoc` routing.

The final test set may exceed the implementation brief's "four new tests" count, and that is acceptable because the brief's count was a minimum behavioral contract, not a cap. If we try to compress primitive retry and doctor rendering into the same four tests, we will either over-mock or under-test.

I partially disagree with Claude's ordering recommendation to keep the old `sshExec` imported but unused for one compile cycle. That might help in a human PR sequence, but inside this issue implementation it risks extra churn and accidental dead code. The safer executable sequence is: add `_internal/ssh.ts` with primitive tests, update the import and runtime hook type, then immediately remove the local `sshExec` in the same focused change. Use `rg` and test failures to drive the remaining rewrites. Do not intentionally leave two primitives in the tree longer than necessary.

Claude's warning about local pre-remote doctor steps is important. `env`, `ssh-key`, `ssh-binary`, and `scp-binary` must receive `kind` too. I prefer keeping the approved union unchanged and assigning these failures `remote-failure` only if synthesis accepts that as "domain/setup failure" wording. If that label feels semantically wrong, the implementation synthesis should add a fifth kind such as `local-failure`. That is technically a small plan change, but it may be cleaner than calling a missing local SSH binary a `remote-failure`. Either way, every step must be typed without casts.

One more correction: `bun run hooks:typecheck` should not be used as a gate for the integration rewrite unless the implementation also adds integration files to a typecheck config. Claude repeatedly lists `hooks:typecheck` as a verification step. The repo's `tsconfig.hooks.json` includes `.claude/hooks/**` and `.claude/workflow/**`, not `integrations/**`. The authoritative gates for this issue are `bun test integrations/tests` and `bun run integrations:verify`, plus any new integration-specific typecheck the implementer adds.

Net update for synthesis:

- Adopt Claude's pre-flight greps and type-level defenses.
- Require primitive-level tests to remain, not be temporary.
- Require `_internal/ssh.ts` fake spawner/dependency seam or an equivalent way to test retry below `RuntimeHooks`.
- Keep doctor-layer outcome mocks for doctor rendering tests.
- Resolve local pre-remote step classification explicitly before implementation.
- Remove or qualify `hooks:typecheck` as an integration verification gate.

### Rebuttal of Claude's Rebuttal

Claude's rebuttal absorbs the material issues. The implementation synthesis should treat the following as settled:

- Primitive retry tests are mandatory and must exercise `_internal/ssh.ts` below `RuntimeHooks`.
- Doctor tests use single post-classification outcomes, not retry sequences.
- `_internal/ssh.ts` must not import seo-spider helpers such as `repoRoot()`.
- `hooks:typecheck` is not an integration verification gate unless the command/config is changed.
- Non-doctor wrapping should follow actual `runtime.sshExec` call sites discovered by `rg`, mostly in shared helpers.
- `TransportError` and `SshTimeoutError` should preserve structured fields.

The remaining nuance is local-step classification. Claude accepts using `kind: 'remote-failure'` for local precondition failures to avoid changing the approved union. I think synthesis should allow a tiny union expansion to `kind: 'local-failure'` if implementation finds it cleaner. A missing `.env` value, missing SSH key file, missing local `ssh`, or missing local `scp` is not remote and not transport. The report's `ok` field remains canonical, so adding one informational literal is low risk and gives `addAndMaybeStop` clearer routing:

- `transport-failure` / `timeout` -> `ssh-troubleshooting.md`;
- `local-failure` / `remote-failure` -> `vps-setup.md`;
- `ok` -> no stop.

If the implementer wants the smallest literal set, `remote-failure` is acceptable for local failures because the user-facing route remains correct. But my preferred implementation contract is to add `local-failure` rather than stretching the meaning of `remote-failure`.

I also want synthesis to be precise about the "fallback" to pure classifier tests. That fallback should not replace all primitive retry tests unless the fake process seam proves genuinely impractical. The acceptance criterion is not merely "classifier recognizes stderr"; it is "the primitive retries through a transient SSH transport failure." A pure helper test can prove the retry decision, but not that the loop invokes spawn three times, scopes timers per attempt, delays between attempts, and returns the final outcome. So the fallback should be worded as:

- preferred: fake spawner/deps test the full loop;
- fallback only if Bun process typing makes fake spawner unreasonable: pure retry-decision tests plus one higher-level process-boundary test, with the residual risk recorded.

Finally, implementation synthesis should remove stale wording in `implementation/plan.md` that says the doctor retry-then-success test uses `[transport-error, transport-error, remote-exit]` through `runtime.sshExec`. That exact wording is now known wrong. The rewritten plan should split W4 into primitive tests and doctor tests so the eventual implementer does not accidentally follow the old path.

Net final Codex position for implementation synthesis:

- Keep the architecture unchanged.
- Rewrite the test section before marking `I-ready`.
- Prefer `DoctorStep.kind` = `ok | local-failure | remote-failure | transport-failure | timeout`; accept the original four-literal union only if synthesis explicitly documents local failures as `remote-failure`.
- Require fake-spawner primitive tests unless the fallback is explicitly justified.
- Keep docs after code, and make docs reflect the final emitted reason labels.

## Addendum Log

- Initial independent implementation position written on 2026-04-24 from `implementation/plan.md`, sibling `planning/plan.md`, and live repo inspection, without reading `implementation/claude.md`.
- Rebuttal addendum written on 2026-04-24 against Claude's independent implementation position only; Claude's rebuttal addendum was not read or answered.
- Second implementation rebuttal addendum written on 2026-04-24 at explicit user request, responding to Claude's implementation rebuttal addendum.
