# Brief U8: spine gated-launch stage and launch-checks stage

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u8` (all paths below are relative to it).

## 1. Goal

Replace the spine's ungated local-import stage with the gated launch and add the launch-checks stage, replaying criterion 8 recordings. Plan D10, D11; criterion C9.

## 2. Numbered acceptance criteria

1. `scripts/spine.ts` stage 2 is the gated launch: `runLaunch` against a second local EmDash (new local ID) with real headless-Chromium `claimSetup` and real `runSiteImport`; L4 (`runEmdashPreflight`, `runPrep`, `runBringUp`) and L5 (`openGate`, `proveGate`, `closeGate`) calls replay the recordings in `.claude/skills/dev-build-emdash/test/recordings/emdash-launch/` (each with date, deployed version, capture command). The old ungated `local-import` stage is deleted.
2. Stage 4 runs `verify-first-boot.ts` checks 1, 4, 5 and the admin sign-in of check 6 on the stage 2 site (via `openAdminSession`), and checks 2 and 3 on the recorded deployed responses. Stage 3 (content fixes) is untouched and runs between them.
3. `spine-report.json` names every stage `real` or `recorded` with its source; the spine exits non-zero on any failed stage.
4. `test/spine.test.ts` expects the four stages (`conversion`, `gated-launch`, `content-fixes`, `launch-checks`) with owners (`emdash-conversion`, `emdash-launch`, `emdash-content-fixes`, `emdash-launch`) and real/recorded modes; `bun run spine:emdash` passes end to end.

## 3. Read-first list

- This brief (contract; D10/D11 copied into sections 2 and 4).
- Current `scripts/spine.ts` (stage table, `runSpine`, report shape to extend), `test/spine.test.ts` (expectations to update), `scripts/launch-core.ts` (`runLaunch`, `LaunchDeps` injection).
- Recordings in `.claude/skills/dev-build-emdash/test/recordings/emdash-launch/` (read every file; format documented in `README.md` there).
- Local-`localhost` rule: passkey ceremonies must run against a `localhost` origin (U3 finding; set `SITE`/`EMDASH_SITE_URL` to `http://localhost:<port>`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `scripts/spine.ts` (extend), `test/spine.test.ts` (update), `test/recordings/emdash-launch/*` (read-only; do not regenerate).
Lands first: U2-U7 (all landed). Consumed outputs: `runLaunch` + `claimSetup` + `runSiteImport` + `verifyFirstBoot` + `openAdminSession` modules; C8 recordings (supplied by A, read-only). Shared test resources: none.

Binding interface:
- `LaunchDeps` injection is the replay seam: pass stub `runEmdashPreflight`/`runPrep`/`runBringUp`/`openGate`/`proveGate`/`closeGate` returning the recorded outputs, and the REAL `runSiteImport` + `claimSetup`. Stage 2 input is stage 1 conversion output (`packagePath`, `entryIdsPath`, `pageEntryMapPath`, `receiptPath`); its output carries `{siteUrl, token, receipt}` for stage 3 (keep stage 3's expected shape: it reads `siteUrl` + `token` — verify against current code before changing field names).
- Recordings index: `test/recordings/emdash-launch/README.md` lists each file (L4 preflight/prep/bringup, L5 gate open/prove/close, checks-2 crawl set, checks-3 cache sequence) with date, deployed `emdash` version, and capture command. Replayer functions live in `spine.ts` (no new lib file unless shared by the test).
- Stage 4 calls `verifyFirstBoot` with injected `fetchImpl`/`spawnImpl`: checks 1/4/5/6-sign-in run live against the stage 2 site; checks 2/3 run against the recorded responses (crawl via a stub `spawnImpl` returning the recorded crawl result; cache health asserted on `check3-cache.json: sequence`, and the MISS→HIT transition asserted on its `cold_pairs`, which are the honest transition recording).
- Report entries gain `mode: "real" | "recorded"` per stage (stages 2 and 4 are `"recorded"` when any call replays, with `source` naming each replay's recording file).

## 5. Do-not, reasons and exceptions

- Do not modify the recordings (they are C8 evidence; a mismatch in them returns to A). No exception.
- Do not reshape stage 1 or stage 3 or their output contracts (L7/L9 own them). No exception.
- Do not weaken the non-zero exit or the real/recorded labeling (criterion 9's proof). No exception.
- Do not use `dev-bypass` in stage 2 (the gated launch proves the real claim). No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: recordings are frozen evidence; stage contracts belong to sibling leaves; bypass would void the launch proof. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Read all recordings + current spine/test code; implement the stage 2 replacement with replayers (AC 1).
2. Implement stage 4 with live/recorded split (AC 2); extend the report (AC 3).
3. Update `spine.test.ts` to four stages (AC 4); run `bun run spine:emdash` green (several minutes; note wall time).
4. Run section 7 command; commit only owned paths with message `emdash-launch U8: spine gated launch and launch checks`; return the commit id.

Advisory size: about 3 files, under 32 turns (browser + local-server debugging is the risk). Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-4 hold with a pasted green `bun run spine:emdash` run (wall time noted) plus the section 7 output and the commit id. The report links C9 to the spine run and names each recording consumed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
