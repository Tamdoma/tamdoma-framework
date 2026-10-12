# Review A — copyfile-install

Base: `35bd4ce02` · Reviewed head: `bcecc0977` (branch `copyfile-install`, 6 commits)
Verdict: **nits**

## Verification evidence

- `git diff 35bd4ce02...HEAD` inspected in full: 19 files, helper + test + 2 flagged install sites + 11 caller conversions + 1 stale-expectation fix + 2 AREA.md lines + root bunfig.
- Re-verified on this head: `bun run hooks:parity` 23/0, `contracts:verify` ok, `hooks:typecheck` + `hooks:typecheck:state-fixtures` + `skills:typecheck` all exit 0 (the `@ts-expect-error` comments on `.mjs` imports are load-bearing in the typechecked files).
- `hooks:selftest` 3508 pass/0 fail (includes new `fixture-install.test.ts` 4/4 and converted `csp-spine.test.ts` 18/18).
- `test:e2e:emdash-conversion` reran on lane after the expectation fix: 3 pass.
- Bun 1.4.2 behavior independently reproduced by A: `bunfig [install] backend` is silently ignored (bogus values install), only `--backend=copyfile` works; `find node_modules -links +1` → 0 outside `node_modules/bun/*.exe` self-links.
- No `existsSync(node_modules)`/lstat skip logic remains; no `node_modules` under any converted fixture dir; `git status` clean.

## Judged against plan/design

- D1 kept verbatim (inert line, documented); D4 resolved by flagging `installerFor`/`write-profile.ts` instead of dead bunfig pins — recorded in plan.md Implementation notes, consistent with locked scope.
- All 3a callers converted; disposal covers `process.exit(1)` via `process.on('exit')` in the drivers.
- Timing criterion 4 recorded: 9–760 ms warm per fixture; csp-spine ~+35 ms over baseline — under the operator-report threshold.
- Base-red `test:e2e:emdash-conversion` handled per rule: reproduced identically at `35bd4ce02` (`/tmp/emdash-base-run.log`), expectation contradicted committed worker contract `a7ae4099e` (`withCsp` wraps every response) — assertion fixed to compare against the home page's compiled header, rerun green.

## Nits (deferred)

- **N1**: `live-worker-proof.ts` — `STAGE8_CAPTURE` now lands inside the disposed fresh root, so a verified live run no longer refreshes the committed `recordings/stage-8/capture.json`; the preserved `EVIDENCE/capture.json` (`.temp/csp-live-proof/evidence/`) must be copied manually to re-record. Deferred: keeping the auto-copy would violate criterion 2 (committed tree must stay clean); the proof is manual and the artifact survives in evidence dir. Promote to Fix if re-recording becomes routine and the manual copy is forgotten.
- **N2**: root `bunfig.toml` `[install] backend = "copyfile"` is inert on bun 1.4.2 — a reader may assume flagless installs are copyfile. The report and plan.md Implementation notes record the limitation; a one-line `#` comment in bunfig.toml would make it self-documenting but the locked design text ships verbatim. Promote to Fix if a bun version starts honoring the key and behavior silently diverges.
- **N3**: helper-written `auto = "disable"` is unverified and likely also inert on 1.4.2 (same `[install]` key list). Design-mandated, harmless in either direction.
- **N4**: `@ts-expect-error` on the `.mjs` import is dead in `fixture-install.test.ts` (excluded from every tsconfig, bun strips comments) — cosmetic only; the identical comments in typechecked files are required.
- **N5**: `process.on('exit')` disposal leaks the tmpdir on SIGKILL (bounded; `os.tmpdir()` is OS-cleaned) — no better hook exists for kill paths.

## Fixes

None. Criteria proven, checks green, docs updated, no wrong claims found in touched docs; AREA.md additions verified against live paths.
