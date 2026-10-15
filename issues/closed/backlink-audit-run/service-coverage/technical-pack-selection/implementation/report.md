# Implement report: technical-pack-selection

- leaf: `issues/open/backlink-audit-run/service-coverage/technical-pack-selection`
- worktree: `/home/ivan/.akrogon/worktrees/framework/technical-pack-selection`
- base at pass end: `48367c333` (refreshed from `5870a83d1` mid-pass; refresh recorded below)
- head at pass end: `8f4dadd44`

## Units and commits

| Unit | Brief | Commit(s) | Content |
|------|-------|-----------|---------|
| planned-red tests | — | `4bb893c75` | `test/pack-selection.test.ts` (16 cases, `test:backlink-pack-selection` wiring) |
| test path fix | — | `3b2559bd2` | move test out of `ahrefs-env-runner` coverage (`scripts/test` → `test`) |
| U1 provenance contract | brief-1 | `573bfb844` | `findings.json` `provenance.target_host` declared in consumer-design-notes + ingest |
| U2 selector + manifest | brief-2 | `e12106eeb` | `select-technical-pack.ts` (`select`/`verify`), `init-run-manifest.ts --technical-pack` |
| U2-adjacent direct fix | — | `d4da9b03e` | restored ingest step-7 verbatim sentence `test:integrations` greps; provenance moved to step 8 |
| U3 doc wiring | brief-3 | `ef891686a` | setup/analysis/coverage subroutines forward + read the pack |
| U4 recording | brief-4 | `965693df9`, `dab5db44d` | capture driver + real `claude -p` recording under `kit/fixtures/recordings/technical-pack-selection/` |
| ownership fix | — | `3c8fb160d` | `test:changed-ownership.json` `always` for the new unit (test:changed-reads remedy) + deps regen |
| citation | — | `8f4dadd44` (empty) | `Test-Change:` trailers for the two frozen-record paths |

## Refresh record

- prior base `5870a83d1`, prior head `b6a8bfa6c` → fetched remote (fetch errored on credential; remote-tracking `origin/main` already current locally), rebased onto `48367c333`, new head `3c8fb160d` then `8f4dadd44`. No conflicts.

## Commands run and results

| Command | Commit | Result | Wall time |
|---------|--------|--------|-----------|
| `bun run test:backlink-pack-selection` (done-criteria 1-4) | `8f4dadd44` | 16 pass / 0 fail | 0.3s |
| run-check `cheap` | `8f4dadd44` | green (`check-cheap-1791921360067-325946.log`) | ~10 min |
| run-check `selftest` | `3c8fb160d` | 1 fail → retry green → `inconsistent` (`compare-selftest-2.md`, log `check-selftest-1791921571827-325945.log`) | ~4 min + 34s |
| run-check `test_changed` | `3c8fb160d` | 107 units, 1 fail (`playback-probe` pause-persistence click) → same-command retry green → `inconsistent` (`compare-test_changed-2.md`, logs `check-test_changed-1791922617237-354966.log` + `check-test_changed-retry3-playback-probe.log`) | ~28 min + 32s |

Pre-rebase check history (head `e321d71d7`/`b6a8bfa6c`, base `5870a83d1`): selftest red once → `inconsistent` (`compare-selftest-1.md`); test_changed red once with 5 units (`satellite-content`, `e2e:emdash-kit`, `cf-pages-deploy`, `analytics-selftest-aggregation`, `playback-probe`) → three `known-red` (identical red at base `5870a83d1`: `base-6411c43f…`, `base-79f545fe…`, `base-82c4f168….log`), two `inconsistent` on green retry, then a full green `test_changed` (`check-test_changed-1791920789502-2735474.log`) (`compare-test_changed-1.md`); cheap red once on `test:changed-reads` → fixed at source (`3c8fb160d` ownership entry) → green (`check-cheap-1791908290453-492462.log`).

## Done-criteria proof

All four done-criteria are proven by `test:backlink-pack-selection` (plan's proof table), green at `8f4dadd44`: select sole match, multiple → ask (exit 2), none → status:none, refusal codes `PACK_MISSING`/`PACK_UNPARSEABLE`/`LEGACY_PACK`/`PACK_WRONG_SITE`/`PACK_CHANGED`, init records path+sha256, resume refuses changed pack, legacy pack named `mdconsultingny.com` reported legacy never matched by spelling.

## check.fix repairs (round 1)

- prior reviewed head: `caf2a59a8`; handed-off head after B's repairs and refresh: `d5d835ab3` on base `2d86010da`.
- F2 (resume reselects instead of honoring the recorded binding): repaired in commit `a66aa97a8` — `whole-skill-setup.md` step 3 now reserves selection for fresh init; resume reads `manifest.technical_pack` and omits `--technical-pack` when none is recorded. Boundary test added: `init --resume honors a recorded absence when a matching pack was promoted later` (18 pass / 0 fail).
- F3 (recapture deletes committed evidence then refuses its own dirty tree): repaired in commit `d5d835ab3` — `capture.ts` stages new evidence under the evidence dir and swaps committed artifacts only after `collectFindings` validates. Proof: live recapture run 2026-10-13 — consumer built past the dirty-tree gate, real `claude -p` session ran, `provenance.target_host` validated, recording swapped; committed recording bytes restored after the run (log `implementation/repair-A-F3-recapture.log`).
- F4: B repaired with complete green runs of all three configured checks at `e0ee13d5b`.
- Post-refresh checks at `d5d835ab3`: `cheap` green (`check-cheap-1791925145640-3136237.log`), `selftest` green 3744/3744 (`check-selftest-1791925314055-3136235.log`), `test_changed` green except `test:playback-probe` `pause persistence` — same-command verbatim retry green 5/5 (`check-test_changed-retry4-playback-probe.log`) → `inconsistent`, no leaf-diff cause (playback-probe untouched by the diff; identical flake classified on prior heads).
- B's check.repair entries are in `review-B.md`; the `known-red`/`inconsistent` compare evidence from implement is under `implementation/compare-*.md` (records were bound to the pre-refresh head and not admissible at the later moves).

## check.fix round 2

- F5 (resume forwards root-relative stored path as cwd-relative CLI arg): repaired in commit `b0d2d9aa0` — setup now supplies no `--technical-pack` on resume; init's own checkResume resolves `root + recorded.root` and re-verifies host and sha256. New boundary test `init --resume verifies the recorded pack by itself from a different cwd` proves the valid relative-path case through the real CLI (19 pass / 0 fail).
- F4 verification at `b0d2d9aa0` (base `2d86010da`): `cheap` green (`check-cheap-1791927861296-1384978.log`), `selftest` green 3744/3744 (`check-selftest-1791927850408-1384977.log`).
- `test_changed` first run at `b0d2d9aa0`: `test:playback-probe` pause-persistence failed alone (5.5s; `check-test_changed-1791949251008-2057499.log`). Single prescribed verbatim retry: `playback-probe` passed (5/5), but `test:render-satellite` site-nav e2e failed — spawned runner produced no result.json after 229s under host load (`check-test_changed-1791956163566-3715307.log`). Unit-scoped `akrogon base-run` at `2d86010da` for `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` passed 145/145, site-nav e2e in 154.7s (`base-822d1280-a264-4224-92a9-e7667f8880b5.log`). Verdict: `unverified` — leaf fail, retry fail on a different unit (the checked unit green in the retry), base green; no leaf-diff cause (dev-render-satellite untouched by the diff). Not attachable per the known-red-only gate; evidence retained here.
- Neither record is admissible as `--compare` at the move: playback-probe is `inconsistent`, render-satellite `unverified`; both logs and the base-run remain in `implementation/` for the re-check.

## check.fix round 3

- F4 settlement at `b0d2d9aa0` (base `2d86010da`): this round's first complete `test_changed` run failed only `test:e2e:emdash-kit` (`image markup` expected 3 img tags got 0; `sitemap` dev-server `pollUntil connection refused`; `check-test_changed-1791960431435-2403466.log`); `playback-probe`, `render-satellite` and all own units green. The single verbatim full-command retry completed **fully green** — 107/107 units including emdash-kit, playback-probe and render-satellite (`check-test_changed-1791962651575-2676090.log`) → every first-run failure is `inconsistent`/load-shaped, no leaf-diff cause.
- Supporting base-run at `2d86010da`: `bun run test:e2e:emdash-kit` passed 15/15 (`base-dc375ad0-2f67-42d5-b973-2c8a053964a4.log`); an earlier base attempt invoking `playwright` directly crashed on `underBun` env detection — harness artifact, superseded (`base-44ed74af-56f7-4f81-a2f6-8aacf980bbde.log`).
- No `--compare` needed: the check is green at the current head, which trumps comparison records.

## Known limitations

- Recording is a real `claude -p` capture (sonnet, ~337-line capture driver) of the ingest run; transcript + handoff + findings committed verbatim.
- `known-red` base failures on `cf-pages-deploy` / `e2e:emdash-kit` / `analytics-selftest-aggregation` are host-load timeouts on children vs bun's default 5s (children need 6-14s under load avg >100); adjacent lanes' logs show the same units green earlier today. Repo red entries opened via `akrogon phase --compare`.
- No operator blockers.

## Slot B check.repair — 2026-10-13

- Base: `48367c33341aaeb1fff0c10f069338a6e8928d8a`. Starting reviewed head: `caf2a59a8e99fd4b170eabaeb0e1b5068e77c293`. Repair head: `e0ee13d5b3e5f812c4c24a0aa794f2462839df91`. No branch refresh.
- F1 repaired in reproduction commit `ccbcde7ba` and fix commit `e0ee13d5b3e5f812c4c24a0aa794f2462839df91`: absent shared pack collection returns status:none and leaves the filesystem unchanged. Red before fix: `implementation/repair-B-F1-red.log` (exit 1). Planned proof after fix: `bun run test:backlink-pack-selection`, 17 pass / 0 fail, `implementation/repair-B-F1-green.log` (exit 0).
- F4 resolved by complete current configured checks, all exit 0, without filtered retries:
  - test_changed: all 107 selected scripts green, `implementation/check-test_changed-1791924502298-2621393.log`.
  - selftest: 3744 pass / 0 fail, `implementation/check-selftest-1791923669611-2623860.log`.
  - cheap: `implementation/check-cheap-1791923552323-2627685.log`.
- F2 and F3 remain handed to A in review-B.md. F2 needs a correction to D4's unconditional selection on resume. F3 needs the recording lifecycle repair and a required live rerun.
- No merge_checks command run and no operator action required.

## check.fix round 4 (post-merge repair, 2026-10-14)

- Trigger: merge pass `5c94d65e` red-ejected on F6 (the scripted coverage reader `service-page-coverage.ts` never called `verifyPack`, ignored `manifest.technical_pack.findings_sha256`, and guessed a folder from `site_slug`) plus a merge-verify launcher that produced no evidence.
- Refresh record: merge attempt rebased onto `38ef05f8d` (head `63557f962`). Pass A then rebased onto `1394befa2` (head `9abe7634e`, same tree), and this pass fetched `origin` (host DBus: `DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus`) and rebased onto `cd7d4116e` — no overlapping files, no conflicts. Final base `cd7d4116e`, head `fad862eea`.
- F6 repair commits: `c153c0f87` (was `6177c4809`/`9abe7634e` across rebases) — the entry resolves the recorded `technical_pack.root` against the workspace root, refuses a mismatching `--shared-pack-root` as `PACK_MISMATCH`, runs `verifyPack` (recorded host + `findings_sha256`) before reading, maps `PACK_*`/`LEGACY_PACK` refusals to `unavailable` findings carrying `shared-pack-refused:<CODE>: <detail>`, and with no recorded binding consults no pack (`shared-pack-none`); the `site_slug` folder guess is gone. `fad862eea` regenerates `skill-dependencies.yaml` — the merge resolution hand-wrap drifted from `generate:deps` output, failing `contracts:verify` (stale line 315).
- Plan notes: `plan.md` gains a dated D6 refinement describing the enforced entry contract; locked decisions unchanged.
- Done-criteria proof at `fad862eea`: `bun run test:backlink-pack-selection` 19 pass / 0 fail (criteria 1-4); `bun run test:backlink-coverage` 17 pass / 0 fail (new legs: legacy supplied pack refused, recorded-binding drift refused PACK_CHANGED, PACK_MISMATCH).
- Replayed exact rejected merge command verbatim at `fad862eea` (run `c16b8908-4bfb-449b-95d6-881fabe3cc03`): `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''` → exit 0. `verify-stage framework:verify:fast exit_code=0`, `framework:verify:core exit_code=0`; 0 `(fail)` lines. Log: `implementation/check-verify-1791991267481-2498040.log`. Wall ~12 min. This is the sole configured check (`checks.verify`) and the merge check (`merge_covers: verify`).
- Prior check evidence retained: stale `check-cheap-…-3487815.log` (red: `contracts:verify` stale deps + `test:changed-reads` ownership — both pre-rebase issues now resolved by `fad862eea` and main's selector deletion) and `check-selftest-…-3487675.log` (green 3754/3754 on the pre-rebase head).

## check.fix round 5 (post-merge repair, 2026-10-14)

- Trigger: merge pass `6be0790b` red-ejected on F7 — `backlink-audit-spine` replay asserted recorded `coverage-findings.json` byte-equality, but the F6 reader emits `shared-pack-refused:PACK_MISSING` for a supplied absent pack while the recording (unbound manifest + unconditional `shared_pack_root`) holds `shared-pack-missing-findings`. The replayed merge command exited 1 (`check-verify-1791992441807-1305843.log`: sole failure `deterministic stages rerun identically`, `analysis/coverage-findings.json` equal:false).
- Red at head confirmed: `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` → 10 pass / 1 fail before repair.
- Repair commits on the applied-merge stack: `7de5868b0` — capture handoff and `runCoverage` omit `--shared-pack-root`/`shared_pack_root` for the unbound seeded manifest, mirroring whole-skill-analysis step 11 (no `technical_pack` → no pack argument). `7f260bcb6` — live recapture through `scripts/capture-audit.ts` (real `claude -p` session, 824s, single dispatch, completion gate green, absence check clean): recorded `coverage-findings.json` and `findings.json` now carry `shared-pack-none` rows; new transcript/session/captures/meta/handoff. Per-path Test-Change trailers on both commits.
- Refresh: `origin` fetched (host DBus), rebased onto `f3076a06b` — no overlapping files, no conflicts. Base `f3076a06b`, head `4d6ec7828`.
- Done-criteria proof at `4d6ec7828`: `test:backlink-pack-selection` 19/19, `test:backlink-coverage` 17/17, spine replay `bun test ./.claude/hooks/tests/backlink-audit-spine.test.ts` 11/11 (F7's failing assertion now green; deterministic outputs equal recorded bytes, agent findings bind to fresh coverage).
- Replayed exact rejected merge command verbatim at `4d6ec7828`: first run `5a9f9100` exit 1 — `framework:verify:cheap` green, `hooks:selftest` 3770/3771 (one load-shaped timeout: `batch-size-fit` `size-fit copies live under disjoint os.tmpdir roots` at 36498ms > 30000ms; no cause in the leaf diff — see `compare-verify-1.md`), core not_run (`check-verify-1791994448298-1381958.log`). Prescribed verbatim retry `da7b8b1b` exit 0 — fast 228.3s, core 361.0s, 0 failures (`check-verify-1791995220788-2412446.log`). Failing unit `inconsistent`; check green at current head.
- Capture log: `implementation/repair-A-F7-recapture.log` — session wall 823956ms, recorded tree committed as `7f260bcb6`.
