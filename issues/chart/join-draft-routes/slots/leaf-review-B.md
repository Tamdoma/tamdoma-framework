## join-draft-stage (#120)

no disagreement

## emdash-prep-refusal (#121)

1. **B1 — Missing owned file.** `emdash-prep-compare/emdash-prep-refusal/design.md:19` omits `scripts/libraries/halt-codes.ts`. Its `HaltCode` union and `halt` parameter require the new code there (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts:63-66,92-98`). The existing enum-agreement test also requires it (`test/deploy-core.test.ts:4935-4939`). Add that file to ownership and update its enum alongside the error schema and quickref.

2. **B2 — Presence does not prove HTTP success.** `emdash-prep-compare/emdash-prep-refusal/design.md:20` claims every dist capture was served 200. Counterexample: `dist/release/v1.0/index.html` is discovered as `/release/v1.0`, but the server treats `.0` as an extension, checks only the directory, and returns 404 (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:113-124,139-152`). Capture still records that route without checking status (`:532-533,603-605`). Both sides can therefore compare identical error pages and pass. Taken requires successful responses on both sides (`issues/chart/emdash-prep-compare/forks/emdash-compare-runtime.md:27`). Own the minimal capture change needed to expose response status, require successful captures, and add this refusal case. The current exclusion of `unchanged-output.ts` prevents that direct fix.

3. **B3 — Contradictory fail-first claim.** `emdash-prep-compare/emdash-prep-refusal/design.md:16` says criterion 1 passes on current code. `brief.md:12` correctly says its refusal test fails because current prep passes. Change the design to say the test fails on current code.
