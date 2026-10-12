# Review A — root-influence

Base reviewed: `35bd4ce02db82187c70f687f8e65d9fcc378eecf`
Head reviewed: `fcf7a70ff` (3 commits: `36e6ebfd1`, `f63debbea`, `fcf7a70ff`)

## Scope

Diff inspected in full: optimizer `binaryPath` realpath containments + header, C8 rewrite and boundary tests, `detectRepoRoot` env/cwd git-checkout refusal, `setRepoRootOverride` + `withRepoRootOverride` rewiring, three `process.chdir` test adaptations, new `repo-paths.test.ts`.

## Verification evidence

- Lane re-run after all commits: `hooks:selftest` 3515/3515 (pinned bun, `/tmp/selftest2.log`), `hooks:parity` 23/0, `contracts:verify` ok; targeted files each green (23, 7, 31, 52, 135 pass).
- Fail-before evidence recorded by workers: FFMPEG_BIN-outside and outside-symlink refused→encoded pre-fix (red); env-mismatch refusal red pre-fix. C8-missing/NODE_PATH/criterion-1 already green at HEAD — consistent with plan note N1 (exact-path load already present).
- Every done-criterion 1–7 has a criterion-level test or the header claim matches the enforced code.
- All six `Test-Change:` trailers present, correctly formed, cited reasons hold.

## Criteria check

- C1 (outside cwd/specRoot success): real CLI two-run, cwd+specRoot in temp dirs. Pass.
- C2 (NODE_PATH unusable): 4-case matrix, missing pkg named, ancestor copy present. Pass.
- C3 (FFMPEG_BIN outside): refused naming `realpath(FFMPEG)`. Pass.
- C4 (outside pkg symlink refused; `.bun` accepted): both proven end-to-end. Pass.
- C5 (test root, no rename, PATH sentinel): parent removed, no outside mutation, sentinels absent. Pass.
- C6 (detectRepoRoot refusal, names both): 7 child-process cases incl. override, equal/unset/non-git/subdir unchanged. Pass.
- C7 (header states enforced rule): header rewritten; reads true. Pass.

## Semantics check

- Refusal fires only when both env and cwd realpath to *different* git checkouts — matches brief's "different checkout"; every fake-root fixture stays green (plan N2 accepted deviation from the design's literal wording).
- `setRepoRootOverride` is the correct seam: a named `{ repoRoot }` code option is deliberate, not ambient env state; `withRepoRootOverride` now uses it. New case covers it.
- `pinCopyEnv` + client-voice-spine chdir: required by the new invariant, minimal diff, restores in `afterAll`.
- `binaryPath` checks ordered per design 1a (package → binary); messages name package/resolved/expected.

## Nits

- N1 — `setRepoRootOverride` does not invalidate `cachedRepoRoot`: a caller that forgets `resetRepoRootCache()` first silently binds the old root. The sole caller resets first and the docstring says "binds until the next cache reset", so it is deferred; a same-line `cachedRepoRoot = null` would harden it. Evidence to promote: a second caller relying on the setter alone.
- N2 — `FFPROBE_BIN` gets no dedicated test; criterion names only `FFMPEG_BIN`. The binary containment check is shared for both exports and the missing `ffprobe-static` case runs, so coverage exists but not env-name-specific. Evidence to promote: a ffprobe-static export bug passing FFMPEG_BIN tests.
- N3 — `gitToplevel` helper duplicated between `repo-paths/index.ts` and the new test file; trivial and test-local, deferred. Evidence to promote: a second test file needing it.

## Verdict

`nits` — every criterion proven at the real boundary, no Fix defects, three recorded Nits above.
