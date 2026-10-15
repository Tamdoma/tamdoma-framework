# Saved implementation worker return 3

Source: `/home/ivan/.pi/agent/sessions/--home-ivan-.akrogon-worktrees-framework-hook-replays-u3--/2026-10-14T19-07-13-320Z_01a13bcf-c028-7012-b87e-5f55e7afb6a1.jsonl`

Done. Commit `b081180dc1c51df2ff7a899a9737a15f6e118073` on detached HEAD at `78b0f16bc`.

**Changed files and reasons:**
- `tests/capture-failure-mode.test.ts` — deleted the `CAPTURES` table and `failureCase` helper; two verify-only spawned runs kept (caller + default). Helpers `prepareRun`, `tree`, `trustKeys`, `expectKeptFailure`, `expectNoNewEntries` kept.
- `tests/capture-failure-layouts.test.ts` — six new in-process cases driving each driver's exported writer against a tmpdir holder + sentinel; same regex boundary as the deleted specs (kept the seed's baseline test and walk shape).
- `fixtures/.../capture-{landing,website}.ts` — `export` on `failureDir` and `writeRecording` (both already took `evidenceRoot` params).
- `fixtures/.../capture-{research,local}.ts` — `export` + added `evidenceRoot` param to `failureDir` (was module-level `EVIDENCE_ROOT`), call sites updated.
- `fixtures/.../capture-review.ts` — `export` + `evidenceRoot` param on `keepFailure` (same reason); two call sites updated.
- `fixtures/.../capture-stage-4-pitch.ts` — `export` + `evidenceRoot` param on `evidenceDirFor`/`reduceToKeptSet` (same reason); three call sites updated.

No `import.meta.main` guards were needed; every driver already guards. `capture-verify.ts` untouched.

**Tests run:**
- `bun test capture-failure-layouts.test.ts` — 7 pass, ~0.1 s.
- `bun test capture-failure-mode.test.ts` — 2 pass, 15.0 s (both spawned verify runs green).
- `bun test pitch-capture-cleanup.test.ts` — 2 pass; `client-voice-spine.test.ts` — 135 pass.
- `tsc --noEmit -p tsconfig.hooks.json` and `-p tsconfig.hooks-tests-fixtures.json` — clean. (`tsconfig.tests.json` still reports `capture-review.ts:504` — pre-existing at baseline, verified via stash.)

**Deliberate breaks (hidden via `git update-index --assume-unchanged` so the driver exercises the real failure path instead of the dirty-tree refusal; both reverted):**
- Caller run: deleted `error.txt` write in `capture-verify.ts` → red at "no failure evidence under `<holder>`".
- Default run: skipped `finishEvidenceRun` → red at "unexpected entry under evidence root" (leaked `website-<pin>` consumer dir).

**Known limitations:** the layouts file asserts layout only — no live consumer, no session recordings, per design. `local`'s `writeRecording` shells `claude --version`; the test pins a PATH stub so no real claude is needed.

**Unverified criteria:** none.
