# Review A: emdash-launch (check.review)

Base: `e756948db7c46ca57e353214c46ecd2ec0225ef2`.
Reviewed head: `1c29370ab` (36 files, +6483/-18). Debate: no (no positions/rebuttals expected).
Scope judged: whole diff vs plan decisions, criteria C1–C10, design exclusions, report, live contracts.

## What holds

- C1/C2: manifest matches D1 exactly; attach blocks + prose correct in all four
  blueprints (advertising omits `seo-audit-offer` per N1); routes resolve to files.
- C3/C4/C6/C7 suite logic: preflight, pin, launch order/guards/redaction/recovery,
  go-live verifier, client-acceptance over real local EmDash. No mocked unit under test.
- Cross-leaf touches minimal and justified: L5 message line, cf-rest per_page=50
  (live `/subscriptions` cap, fail-first tested), example-registry uncomment.
- Live proven: static deploy, preflight, convert 16/16, one-process gated launch
  (`LAUNCH_OK`, verified import, gate close, post-close proofs), recovery close.
- No AREA.md in diff; no stale doc claims found on changed behaviors
  (`per_page=100`, old gate message: zero hits in docs).

## Fixes

- F1: Five routes unrunnable as documented; three scripts have no CLI.
  Source: any agent walk dispatching `launch-preflight`, `launch`,
  `gate-close-recovery`, `go-live-checks`, or `client-acceptance` per the
  subroutine docs (the extension's own mechanism).
  Consequence today: `bun launch-core.ts --launch ...`, `--preflight ...`,
  `--recover-gate-close ...`, `verify-go-live.ts --domain ...`, and
  `verify-client-acceptance.ts --site-url ...` all exit 0 printing nothing
  (proven this pass: two `exit=0` runs, zero output) — phases silently skipped.
  Additionally the acceptance doc omits `--client-env`, which the labels CLI
  requires (loud USAGE failure). The C8 run itself had to bypass docs with
  hand-written drivers, corroborating that the documented path does not work.
  Hits: C1 (phase→subroutine→runnable script contract), C8 (documented phases).
  Repair: add the missing CLIs (repo pattern) + doc line, with tests.
- F2: First-boot check 4 unreliable live (temp publish + revert).
  Source: any production launch (observed C8: `temp not visible after publish`;
  marker `FIRSTBOOT-612658` persisted on live `/`, breaking check 2).
  Consequence today: failed gate plus junk content left on the served site.
  Hits: C8 check 4 (also C5: stubs cannot catch it).
- F3: Check-5 field fixtures never seeded (hardcoded `č`, `Col1`, `Nested 1a`,
  `/about`, `Hero body first paragraph` no step writes).
  Source: any launch (observed C8: `home missing fixture "č"`).
  Consequence today: check 5 can never pass as coded.
  Hits: C8 check 5.
- F4: Check-3 cache requires MISS-then-HIT with no cold-cache step
  (observed `HIT/HIT`, then `UPDATING/UPDATING` on the warm edge; bringup
  liveness warms `/` before the check runs).
  Source: any rerun or pre-warmed page.
  Consequence today: false failure on healthy caching.
  Hits: C8 check 3.
- F5: Check-3 image probes `/images/brand/logo.svg` (static asset, platform
  `max-age=0`, hardcoded extension) while the middleware rule covers
  `/_emdash/api/media/file/` and `/_image` only (observed live).
  Source: any launch (also any `logo.png` site).
  Consequence today: false failure.
  Hits: C8 check 3. (In-leaf repair available: align probe with rule scope.)
- F6: C8 live remainder never ran: acceptance runner + label check, go-live,
  domain checks, go-live-checks agent part. Cite C8 (criterion-named scenarios).
- F7: C9 spine stages unimplemented (`spine.ts`/`spine.test.ts` untouched).
  Cite C9.

## Nits

- N1: Report staleness (file count 35 vs 36, head field) — verifiable via git,
  immaterial to correctness. Promote if verification depended on it.
- N2: Env helpers (`readEnvValue`/`upsertEnvValues`/`pageFetchJson`/`dataOf`/
  `CodedError`) duplicated across launch-core/setup-claim/admin-session/verifiers.
  Deferred: matches L7 local precedent, no failure today. Promote on first
  divergent bug.
- N3: `finalToken`/`finalAdminId` `as string` casts in `runLaunch`. Deferred:
  control flow guarantees non-null, tests cover paths. Promote if a null path is shown.
- N4: `checkOne` tries `.emdash/seed.json` before `seed/seed.json` though
  fill-local deletes the former (dead first branch post-conversion). Deferred:
  falls through correctly. Promote never unless it misfires.

## Verification evidence

- Independent rerun this pass: `bun run test:emdash-launch` → 74 pass, 0 fail.
- Relied-on report evidence at this exact head (no commits after): skills:scan
  91 compliant, contracts ok, hooks:typecheck exit 0, framework:verify rerun-3
  PASS (inspected: 2907+ passes, zero fail lines, last step SHUTDOWN_PROOF PASS),
  `test:cf-workers-deploy` 320 pass.
- Live evidence read: `launch.json` run 7 (8 steps), `firstboot2.log`,
  `crawl-live.log`, `C8-SUMMARY.md`, gate record. Silent-no-op proofs above.
- No reruns beyond the suite: no code changed by this seat, evidence complete.

## Verdict

`fix` — F1 breaks the documented route contract with silent skips; F2–F5 are
concrete live failures; F6/F7 are unmet criterion scenarios.

## Repair re-check A (check.review after check.fix round 2)

Base: `e756948db7c46ca57e353214c46ecd2ec0225ef2`. Prior reviewed head: `1c29370ab`. Reviewed head: `21047002d` (repair diff 27 files, +4093/-270). Blind: `review-B.md` not read as a reviewer input. Independence note: this seat's session also ran the repair verification (same session), so the evidence below is that session's own runs plus fresh probes.

### Earlier findings

| Finding | Result |
| --- | --- |
| F1 (five routes silent no-op, acceptance doc missing `--client-env`) | Closed. All five scripts have `import.meta.main` entries. Fresh probe: `launch-core.ts --preflight`, `--recover-gate-close`, `verify-go-live.ts`, `verify-client-acceptance.ts` on invalid input each exit 2 (were exit 0 silent). Docs carry `--client-env`, `--project`, `--conversion-receipt`. `route-cli.test.ts` registered in `test:emdash-launch`. |
| F2 (check 4 temp publish + revert) | Closed in code. Revisions are carried from each publish, every revert step reports a finding on failure, restore is proven by `proveServedPage`. Live confirmation: none (see F6). |
| F3 (check 5 fixtures never seeded) | Closed in code. Check 5 creates an isolated entry, round-trips, publishes, proves served and deletes it. Live confirmation: none. |
| F4 (check 3 MISS/HIT without cold step) | Closed in code. First-boot polls to `MISS` after the purge publish. Go-live got the same cold precondition (R10). Live confirmation: none. |
| F5 (image probe on static asset) | Closed in code. Probe uploads a PNG to the media API and checks `public, max-age=3600` on the file URL. Live confirmation: none. |
| F6 (C8 live remainder) | **Open.** See F1 below. |
| F7 (C9 spine) | Closed. `spine.ts` has `conversion`, `gated-launch`, `content-fixes`, `launch-checks` with `mode` and `source` per stage; the old ungated import is gone. `bun run spine:emdash` exit 0 at this head (4 stages, 101s). |

### Fixes

- F1: C8 live proof is still absent at the final head.
  Source: any real launch. The only live evidence is the c8 run (first boot `ok=false`) and the r10 run (gated launch ok, first boot failed on the media upload that R9 has since changed). First boot `ok=true`, the acceptance run and label check, go-live and domain checks, and the go-live-checks agent part have never run live, and R7 to R10 have no live confirmation. The c8 Worker is deleted; r10 resources are retained.
  Consequence today: the live-only contracts (media API allowlist, cache states on the real edge, purge, domain cutover) are unproven at this code, and each earlier live run found a new defect that suites missed.
  Hits: C8 (named scenarios: launch through go-live and agent go-live-checks, full evidence at final commit, list-proven cleanup).
  Repair: a live run on the retained r10 site or a fresh fixture, which needs operator authorization for Cloudflare/R2/GitHub mutation. No in-branch code change is indicated by this review.

### Nits

- N1: Report staleness. The earlier `Final head` lines name `1c29370ab` and `d3689b44d`; the round 2 section names `21047002d`. Verifiable via git. Promote only if verification depended on it.
- N2: Env helpers duplicated across launch-core, setup-claim, admin-session and verifiers (carried from the earlier review; no divergent bug shown).
- N3: Stage 2 of the spine stubs `createCfRestClient` and `commitExactFiles` and compares check 2 on the shared routes only (different source project). Deferred: labeled `recorded`, and the live path owns the real behavior. Promote if a replay-only divergence shows up in a real launch.
- N4: The recordings README and report both say the recordings are r10 captures. If r10 is torn down before a re-record, the replay evidence has no live source. Deferred: recordings are frozen files with date, version and capture command.

### Verification evidence

- `bun run test:emdash-launch` exit 0 (105s, twice at this head). `bun run spine:emdash` exit 0 (101s). `bun run framework:verify` exit 0 (902s, ends `SHUTDOWN_PROOF PASS`). `hooks:parity` 17 pass, `contracts:verify` ok, `hooks:typecheck` exit 0.
- Fresh read of `verify-first-boot.ts` checks 3, 4, 5 and the CLI probes above.
- Docs: no `AREA.md` in the diff (0 matches). The five launch route docs changed one command line each and match the CLI flags. No other documented behavior changed.
- No code changed by this seat. No reruns beyond the above.

### Verdict

`fix`. Only F1 (C8 live proof) blocks. Everything else the earlier review raised is closed at this head. F1 cannot be satisfied by a code change, so check.fix needs either operator authorization for the live run or the failed exit naming C8.

## Live-run re-check A (check.review after repair rounds R12 to R15)

Base `e756948db`. Reviewed head `818d1d0b4`. Prior reviewed head `de169a2ff`. Repair diff: 6 files, +143/-20.

Independence note: this session also implemented R12 to R15 and ran the live C8 run. This review is not independent of that work. Findings below are limited to what the evidence at the head shows.

### Earlier finding

- F1 of the previous section (C8 live proof absent): mostly closed. The r10 live run at the final launch-path code shows first boot `ok=true`, labels `ok`, go-live `ok` after R15, domain checks with only `oauth-linked` (the human GitHub sign-in), and list-proven Cloudflare and Tamdoma-repo cleanup. Launch-path code is unchanged since that run. Two parts remain open, F1 and F2 below.

### Fixes

- F1: The committed acceptance runner has no live pass on the C8 fixture.
  Source: any real launch of the C8 fixture (the kit's `pages` entry has no image object field). `run-acceptance.ts:268` throws `ACCEPTANCE_FAILED: no image object field to change` when the entry has no image field. The live run hit exactly this (`c8-acceptance2.log`). The recorded `acceptance.json` came from a temporary runner copy (deleted) that marks the step as not exercised, so the committed script has never passed live.
  Consequence today: the C8 acceptance stage cannot complete with the shipped script on the launch fixture. An operator or agent running acceptance after first boot gets a hard failure, and the evidence of a pass is not reproducible from the branch.
  Hits: C8 (full evidence at the final commit, named acceptance scenarios) and the "image change" step design.
  Repair: decide the contract and make the code match. Either the runner records the image-change step as `not exercised` when the entry has no image field (with a fail-first test using an entry without one), or the fixture gets an image field. Then rerun acceptance live on a fixture and record it. The lighter option is the runner change plus a live rerun on the retained r10 site if it still exists.

- F2: C8 list-proven cleanup is incomplete for the GitHub fixture repo.
  Source: the live run's cleanup. `ivanjuras/emdash-launch-c8` still exists. `gh repo delete` returned HTTP 403 (missing `delete_repo` scope on the `gh` token).
  Consequence today: a leftover private repo from the C8 fixture, which the operator authorized deleting. The cleanup listing cannot show it gone.
  Hits: C8 (list-proven cleanup).
  Repair: operator action only: `gh auth refresh -h github.com -s delete_repo`, then `gh repo delete ivanjuras/emdash-launch-c8 --yes`, then list-prove with `gh repo list ivanjuras --limit 100`. No code change. If the operator declines, the report must state the repo as a retained resource instead of "cleaned".

### Nits

- N1: `acceptance-labels.test.ts` (139 lines) does not cover the R14 sidebar text locator or the welcome-dialog dismissal. Deferred: both depend on the live admin DOM, and the live run passed them (`acceptance-labels.json`, screenshots). Promote if the admin UI changes and the check breaks without a unit signal.
- N2: Go-live `SITE` variable fix (R15) is tested with a stubbed client (`set-vars` before `trigger-build`). Live confirmation exists in r10 (`verify-go-live` no `GO_LIVE_SITEMAP_HOST` finding). Nothing open.
- N3: Carried from before: env helpers duplicated across launch-core, setup-claim, admin-session and verifiers; stage 2 of the spine stubs `createCfRestClient` and `commitExactFiles`; recordings README names r10 captures that were torn down. No divergent bug shown.
- N4: Docs. No `AREA.md` in the diff. The R12 to R15 changes alter no documented command or flag, so no documented behavior changed.

### Verification evidence

- `bun run hooks:selftest` exit 0 at `818d1d0b4` (2017 tests, 130 files, 91s). Other gate logs (parity, contracts, typecheck, changed tests) green at this head.
- R12 to R15 diffs read in full. Fail-first tests exist for the cached-404 draft probe, the stale sitemap window, a sitemap that keeps the deleted slug, the acceptance draft probe and the go-live `SITE` variable order.
- Live evidence read: `implementation/evidence/r10-live/` (first-boot.json ok, acceptance.json with image-change `ok:false`, acceptance-labels.json, go-live-checks.json with only `oauth-linked`, workers-go-live.json, cleanup listings). Launch timestamps are consistent (gate closed 15:53:26Z after import verified 15:53:23Z).
- `acceptance.json` has no verifier consumer, only SKILL.md and acceptance.md docs. That does not remove F1.
- Confirmed with `gh`: the c8 repo still exists.
- No code changed by this seat. No temp files left.

### Verdict

`fix`. F1 is a code and live-evidence gap the repair seat can close. F2 is operator-only: check.fix should do the F1 repair, record F2's exact operator action in the report, and not fail the leaf on F2 alone.
