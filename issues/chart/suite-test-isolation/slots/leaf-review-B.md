# Leaf review B: repo-root-follows-env

## F13 — Criteria 4–5 prescribe test files and commands

Evidence: draft `brief.md/Done-criteria` 4–5 name test files and require their commands to exit 0. `shapes.md/Preflight and validation` explicitly refuses criteria naming a test file, assertion or count. Proof commands belong in design/readiness. Criterion 4 also describes the snapshot as “before the file ran”; `temp-project-root.ts/createTempProjectRoot` captures it when the helper is called, which the design correctly states.

Replace criteria 4–5 exactly with:

> 4. The provider-pool fixture's teardown restores `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` to their values captured when the fixture was created, including absence, and removes its owned temporary root. Subsequent repo-root resolution uses the restored environment rather than the removed fixture.
> 5. Temporary project-environment bindings during network planning can restore their prior values without manual repo-root cache resets: subsequent content handoff validation resolves its repo-relative inputs under the restored repository, with the existing planning callers unchanged.

Retain the two existing command proofs under design/readiness, with F14's correction. These replacement outcomes require no additional owned surface.

## F14 — The victim proof names a nonexistent file

Evidence: draft `brief.md` criterion 4 and the first `readiness.yaml/proofs` command put rework-content-review under the content skill. `rg --files` at main `cbc1a8d3ba` finds it only at `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts`. B's 44-pass prototype used that workspace path. The recorded command therefore does not describe the measured proof.

In every retained proof command, replace exactly:

```text
./.claude/skills/write-satellite-content/test/rework-content-review.test.ts
```

with:

```text
./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts
```

## F15 — The drawing puts cache reuse before explicit override

Evidence: `design.md/Chosen option's drawing` returns a cached root when env matches, checking override only afterward. Warm root A, bind override B, leave env unchanged: that drawing returns A. This contradicts criterion 2 and decision 1d. B's prototype checked override first and its temporary precedence case covered a warmed cache.

Replace that drawing's code block exactly with:

```text
detectRepoRoot():
  explicit override bound? -> return override
  cached AND env == env at resolution? -> return cached
  otherwise -> existing env-with-guard, cwd walk-up, module-dir resolution
               cache the result with the current env value
claudeDir() -> configured Claude directory under detectRepoRoot()
pool-parity afterAll -> project.cleanup()
```

## F16 — Unchanged production behavior is stated too broadly

Evidence: `design.md/State this change alters` says “In production the variable does not change in-process, so the answer is unchanged.” Its next paragraph inventories executable workflow callers that do change it. At main, `run-log-facts-proof.ts/main` and `run-residue-triage-proof.ts/main` assign consumer roots. The leaf should promise unchanged behavior for stable input, not assume all non-test callers have stable input.

Replace that sentence exactly with:

> For callers that keep `CLAUDE_PROJECT_DIR` unchanged and bind no new override, cached root selection remains unchanged. In-process env writers and deliberate root overrides are covered by the caller inventory below.
