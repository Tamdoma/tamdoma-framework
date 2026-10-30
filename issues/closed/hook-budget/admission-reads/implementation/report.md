# Implementation report: admission-reads

Serial-solo run (plan waves degenerated after landing during synthesis: A implemented all units itself per the plan's own wave order U1→U2→U3 then U4 proof). Base `4561e7959c` (= origin/main at refresh; fetch found no new commits), head `152c6e35eb`.

## Changed files and reasons

| Commit | Files | Reason |
|---|---|---|
| `63cf9d2` test | `.claude/hooks/tests/admission-tail-reads.test.ts`, `admission-skill-catalog.test.ts`, `admission-timing.test.ts`, `admission-scratch-479.test.ts` | Criterion proofs, committed red-first before product code (plan.synthesis). |
| `152c6e3` product | `.claude/hooks/infrastructure/effort-evidence.ts` | New exported `readTranscriptLinesBackward` generator (tail-windowed `openSync`/`readSync`, grows to complete lines); `latestVersionStamp` consumes it, stopping at the stamped line; non-object JSON lines skipped (named exception). |
| | `.claude/hooks/infrastructure/hook-state-tracking.ts` | `sessionTranscriptEnded` reads the tail via the shared reader; same last-non-blank-line → `cost-state` semantics; stays module-private (tested through `openDeclaredOutputWindow` reclaim). |
| | `.claude/hooks/infrastructure/skill-registry.ts` | `findSkillFiles` no longer recurses: one `readdirSync` at `.claude/skills`, collects `<dir>/SKILL.md` for name-pattern dirs (symlinks followed, `_template` skipped), same order so first-registration wins. |
| | `.claude/hooks/infrastructure/admission-timing.ts` (new) | `ADMISSION_TIMEOUT_MS=8000`, `WARN_FRACTION=0.75`, `warnAdmissionTiming`, `admissionStartedAt` with `TAMDOMA_TEST_ADMISSION_STARTED_MS` seam (mirrors `leaseNow`'s `TAMDOMA_TEST_NOW_MS`). |
| | `.claude/hooks/pretool/pretool-skill.ts` | `main()` marks `stdin`/`registry`/`admission` stages and calls `warnAdmissionTiming` before every return that follows a parsed Skill admission (allow, block, non-framework allow). |

## Proof results (all on head 152c6e3)

| Criterion | Command | Result |
|---|---|---|
| C1 tail reads | `akrogon run-check --name tail-reads -- bun test ./.claude/hooks/tests/admission-tail-reads.test.ts` | 15/15 pass — check-tail-reads-1793263406091-2695643.log |
| C2 catalog | `akrogon run-check --name catalog -- bun test ./.claude/hooks/tests/admission-skill-catalog.test.ts` | 4/4 pass — check-catalog-1793263409421-2695771.log |
| C3 timing warning | `akrogon run-check --name timing -- bun test ./.claude/hooks/tests/admission-timing.test.ts` | 5/5 pass — check-timing-1793263409719-2695864.log |
| C4 #479 parity | `akrogon run-check --name scratch-479 -- bun test ./.claude/hooks/tests/admission-scratch-479.test.ts` | 2/2 pass (exit 0 allow, reclaim applied, no warning) — check-scratch-479-2b25f6b9-4c16-481c-b63d-5a4e7ae05a3b... log |
| Regression | `akrogon run-check --name adjacent -- bun test effort-evidence skill-registry pretool-skill` | 89/89 pass — check-adjacent-1793263421202-2696180.log |
| Typecheck | `bun run hooks:typecheck` | clean |
| Verify | `akrogon verify` | `verify leaf 152c6e35eb401cfe65a6023468ab43a06f214b0e: green` |

Red-first evidence (base): tail-reads 9 fail (`readFileSync` caught on transcript; named exception returned null), catalog 2 fail (24 body readdirSync calls; nested lib registered), timing 4 fail (no warning, module absent), scratch-479 green by construction — logs recorded in `plan.md`.

## Refresh

`git fetch origin` before report: no new commits on `origin/main`; `AKROGON_BASE=4561e7959c` equals merge-base — refresh a no-op, no rebase needed.

## Deviations and limitations

- `assertTailOnly` relaxed once after first green run (`toBeLessThan` → `toBeLessThanOrEqual`): when the transcript's last line spans the needed boundary, the reader legitimately consumes the whole file; amended into the test commit `63cf9d2`.
- D5 emits on every `main()` return path after stdin parse (incl. slow non-framework allow); `toolName !== 'Skill'` and invalid-stdin emit nothing — no admission exists on those paths.
- `stage_durations_ms` serializes as a JSON string (hook-logger truncates meta values at 80 chars; object would print `[object Object]`); test asserts parse + disjointness (sum ≤ duration_ms).
- Known limitation: the `admission-timing` warning measures wall time inside `main()`; a hook killed by the host mid-write emits nothing — per criterion 3, no guarantee is made after host cancellation.
- Docs: none affected (plan.md line confirmed; no doc claims the touched internals).

## check.fix repairs (2026-10-29)

B's `check.repair` landed F1 (`753ce8e`, `64fd7f0`) and F2 (`ec627ea`, `13c91b6` + `9e659a2` citation). Handed to A: F3, F4.

- F3 — commit `dbeb9a1`: `assertTailOnly(surface, size, { allowWhole? })` — strict `totalBytes < fileSize` on every short-tail fixture (both consumers), `allowWhole` kept only for the two >100KB-last-line cases. Deliberate-break evidence: replacing the reader with `readSync(fd, buf, 0, size, 0)` (whole file at position 0) failed exactly the 5 strict cases and passed both `allowWhole` cases — `check f3-deliberate-break: 1 implementation/check-f3-deliberate-break-1793264561555-2846583.log`. Green after revert: `check tail-reads-f3: 0 implementation/check-tail-reads-f3-1793264568335-2847217.log` (16 pass).
- F4 — proof-command correction under the plan.synthesis rule. Old commands: `bun test .claude/hooks/tests/admission-<file>.test.ts` (4 criteria). New commands: `bun test ./.claude/hooks/tests/admission-<file>.test.ts`. Reason: Bun 1.4.4 treats the bare path as a name filter — zero test files match (`check repair-f1-red: 1 implementation/check-repair-f1-red-1793264061430-2771694.log` shows Bun's "filters did not match" error). Equivalence guard: same test files and cases run, and the F3 deliberate break turns the corrected command red (`check-f3-deliberate-break` above); every green cited in this report already used the `./` form. `plan.md`'s proof table now carries the corrected commands plus this correction note.

Refresh at check.fix end: `git fetch origin` — no new commits; `AKROGON_BASE=4561e7959c` still the merge-base, no rebase. Reruns after F3's test-file change: C1 rerun (`tail-reads-f3` above, green); C2/C3/C4 proofs unchanged inputs, keep prior green (B's `repair-final-*` runs on `a7bd6667`, tree-identical to `9e659a2d` — B's verify receipt reused; my only commit since is the test-only `dbeb9a1`). `akrogon verify` on committed head `dbeb9a1d`: green.
