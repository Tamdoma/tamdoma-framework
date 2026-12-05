# Implementation report: photo-wrong-use

Serial-solo implement (every plan wave holds one unit), slot A, 2026-12-03. Base `262f84b6a74ac975e49251e88874a37fcc674941` (origin/main after the implement-end refresh; the branch opened on `563656203535` and was rebased onto `262f84b6a74a` with no conflicts), verified head `b1c74bf20e8d66c7795279f2d6a927e2eccbedec`; final head `d0d75148a9` — two trailer-only empty commits adding the per-path Test-Change citations the phase-move rule requires (same tree as the verified commit, precedent photo-anatomy-crop). Refresh record: prior base `563656203535`, new base `262f84b6a74a`; prior head `e18e6eb0af`, new head after rebase `7f8154148b` (later commits on top reach `b1c74bf20e`).

## What changed and why

| Commit | Files | Reason |
|---|---|---|
| `9781ab08cd` | `photo-relevance-rule.test.ts`, `photo-carry.test.ts` | Plan-time test commit (replayed through the rebase): 1.3.0 + wrong-use clause pin, 1.2.0 carry-expiry case replacing the 1.1.0 one. Red before the bump. |
| `ce182c38b3` | `satellite-review-records.ts`, `rendered-satellite-review.md`, `photo-gate.md`, `prior-review.json`, `photo-carry.test.ts` | Rule 1.3.0 in the three homes: the possibility clause states the whole class of wrong objects (every object shown as it really works), every other sentence byte-equal; verbatim copies and the example JSON's two rule_version strings follow; case verdict and test helper move to 1.3.0. |
| `171d2e5ed3` | `stub/recording/` | Re-recorded under the 1.3.0 rubric, real run. |
| `91b16e65ee` | `nav-wrap/recording/` | Re-recorded under the 1.3.0 rubric, real run; the session re-caught the 1024 header failure with a design finding naming each wrapped label, so the pinned label-lines assertions stand (D7's conditional did not trigger). |
| `5aea4f1fd5` | `photo-carry/recording/` | First re-record under the 1.3.0 rubric, real run — later superseded, see the machinery fix below. |
| `7f8154148b` | `distinct-15/recording/`, two recording READMEs | Re-recorded under the 1.3.0 rubric, real run; README provenance lines move to 2026-12-03 / rule 1.3.0. |
| `49a487ca9a` | `check-unit-outcome-proof.test.ts` | Fail-first reproduction of the snapshot-mirror bug (below), red before the fix. |
| `23d39a9bfc` | `run-unit-outcome-proof.ts` | In-branch machinery fix: mirror the `local_plans` resolution surface in the rendered-review snapshot roots. |
| `b1c74bf20e` | `photo-carry/recording/` | Re-record redo over the fixed recorder; the mirror now carries the resolution surface. |
| `f074f00669`, `d0d75148a9` | — (trailer-only empty commits) | 34 + 14 per-path Test-Change trailers for the changed and added recording files; the re-record commits had cited directories. Final head `d0d75148a9`, same tree as the verified `b1c74bf20e`. |

## In-branch machinery fix (slow-run rule)

**Bug, proven in this leaf's slow run.** The first 1.3.0 photo-carry recording (`5aea4f1fd5`) passed live validation in the consumer but failed replay: `unit-outcome proof replay: rendered-review/photo-carry` threw `log-facts-unresolved` because the worker's log listed `local_plans: [phases/rendered-satellite-review]` — the log-facts contract's optional fact for subroutines actually used — and `checkContext` resolves those ids against `.claude/skills` inside the materialized snapshot mirror, while `renderedCaseSeed.snapshotRoots` mirrored no `.claude` path. The recorder's own contract is a mirror of every file the evaluator reads, so the omission is a bug in existing machinery, not a feature: no locked decision changed, no new feature, no acceptance rule changed. Realistic source: the model's legitimate logging of the subroutine it used.

- Fail-first reproduction: `49a487ca9a` — `check repro-mirror-roots-red: 1` red before the fix (`rendered-review snapshot roots mirror the local_plans resolution surface` fails: the roots named no `.claude` path), green after (`23d39a9bfc`).
- Fix (`23d39a9bfc`): the rendered-review snapshot roots additionally mirror `.claude/skills/test-rendered-satellite-batch/SKILL.md` (batch parent discovery), `.claude/skills/test-rendered-satellite-batch/subroutines` (absent today; `snapshotManifest` skips missing roots) and `.claude/skills/test-audit-design-impeccable/subroutines` (68K).
- Rerun rule: the changed stage is the recorder's snapshot; its consumers are the rendered-review recordings. Only photo-carry's recording needed re-recording: the other three logs carry `local_plans: []` or omit the key, so their replay validation never reads the subroutine files — verified green on `c3-replays-final` without re-recording them again. photo-carry was re-recorded in `b1c74bf20e` (`check rerecord-photo-carry-mirror-fix: 0`) after the free reproduction passed, per the paid-retry rule.
- Parallel exposure noted, not repaired: the satellite-update kind's snapshot roots have the same omission for write-satellite-batch logs (known limitation below).

## Grant record

`readiness.yaml` standing grant, entry `approved by: standing, date 2026-11-23` — operation `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/<case>/case, run through akrogon run-check`, target `.temp/proof-34b/consumer`, identity: this lifecycle seat on the logged-in claude account. Each of the five runs matched operation, target and identity verbatim; bounds: none. Results and created IDs:

| Run | Case | Session ID | Wall (session) | Result |
|---|---|---|---|---|
| `rerecord-stub` | stub | `921e2e7e-45d8…` | 35.07 s | PASS, exit 0 |
| `rerecord-nav-wrap` | nav-wrap | `7a346ee2-ef68…` | 58.09 s | PASS, exit 0 |
| `rerecord-photo-carry` | photo-carry | (first recording, superseded) | — | PASS, exit 0 |
| `rerecord-distinct-15` | distinct-15 | `592208c3-30ee…` | 79.18 s | PASS, exit 0 |
| `rerecord-photo-carry-mirror-fix` | photo-carry | `a9b227cd-ecef…` | 86.12 s | PASS, exit 0 |

Total wall for the five serial recordings including consumer rebuilds ≈ 24 minutes. No satellite-update kind ran; no other account, provider or outside write — inside the stop line. The four committed recordings' launch argv is `claude-sonnet-5-5` low (the slot launcher) while the recorded reviewer child sessions are `claude-opus-5-5` medium (evidence.json `model`/`effort`, pinned by the replay test) — the same shape as the 1.2.0 recordings; see the criterion-4 correction below.

## Proof results

All on head `b1c74bf20e` unless noted:

1. **C1 — three homes hold 1.3.0 and agree, clause carries the sentence**: `check c1-final2: 0` — `bun test ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` (8 pass: pin asserts version 1.3.0 plus the whole-class clause verbatim, drift cases hold) and `bun run test:photo-relevance-rule` (`OK rendered-satellite-review`, `OK photo-gate`). Red-before recorded at plan: `check c1-rule-pin: 1` (`"1.2.0" != "1.3.0"`); deliberate half-bump break `check c1-drift-break: 1` (temporary live edit, reverted). Byte-equality of the other sentences: the checker compares the full rule text verbatim against the constant, so any drift in the untouched sentences fails it — confirmed by the drift break.
2. **C2 — 1.2.0 verdict not carried, listed to judge**: `check c2-carry-final2: 0` — 31 pass 0 fail. Red-before: `check c2-carry-expiry: 1` (keys match while 1.2.0 is current). Mid-leaf the recording replay cases failed through `requirePhotoVerdicts` on the stale 1.2.0 recordings (`check c2-carry-after-bump: 1` — the expiry mechanism working on the recordings themselves) and went green only after the photo-carry re-record.
3. **C3 — four recordings stand under the new rubric**: `check c3-replays-final: 0` — 42 pass 0 fail. Mid-leaf the pin named all four recordings stale after the rubric edit (`check c3-pin-stale-midleaf: 1` — `rubric_blob 3e727a98… != current rubric 921f1dcf…` for each case): the pin-catches-stale behavior the criterion relies on. All four committed `evidence.json` files carry `rubric_blob 921f1dcfee99` equal to the current rubric blob. The nav-wrap re-record independently re-caught the 1024 home header failure naming all four wrapped labels, so no assertion removal was needed (D7 untriggered); no assertion pinning a verdict, `shows`, `failure` or finding wording broke in any re-record, so nothing was removed.
4. **C4 — model choice, read not tested**: the re-recorded photo-carry review (`photo-carry/recording/files/seo/satellite-network/u8-photo-carry-net/site-1/08-review/site-review.json`) holds one verdict per entry with `result`, `shows` and, on the fail, `failure` — entry 0 carried pass, entry 1 judged fail ("a service page photo must show the drain-clearing service, its equipment, setting or result; a beach runner is a generic wellness association"), entry 2 pass — each keyed under rule 1.3.0 with current-rule input keys, and the carry file holds `carried [0]`, `judge [1, 2]`. The transcript (`agent-acf21ccbd100e47ba.jsonl`) touches `.temp/photo-crops` and reads the webp bytes. Unproven and stated per the brief: the catch rate and the false-fail rate on real wrong-use photos, since the recordings hold none. Known from charting: on the production judge the clause catches the capped needle, fails the overhang photo for another true reason, and does not catch the upside-down clipboard. **Correction to the brief's model line (implementation note, not a decision change)**: the recorded reviewer sessions run `claude-opus-5-5` medium — evidence.json `model`/`effort` pinned by the replay test — so the read shows the production judge's model tier, not only the sonnet slot launcher the dry-run argv names. What the read still does not show is a wrong-use photo verdict at all: the case photos are illustrations with no wrong-use defect, so it shows only that the clause reached the reviewer.
5. **akrogon verify**: `verify leaf b1c74bf20e8d66c7795279f2d6a927e2eccbedec: green` — setup exit 0 (`check-setup`), cheap exit 0 (`check-cheap`).

## Kept command output

- `check u1-smoke: 0 …/implementation/check-u1-smoke-1796305239748-3969327.log` — C1 green right after the product edit.
- `check c2-carry-after-bump: 1 …/implementation/check-c2-carry-after-bump-1796305245094-3969566.log` — expected mid-leaf red: the recording replay fails on stale 1.2.0 verdicts.
- `check c3-pin-stale-midleaf: 1 …/implementation/check-c3-pin-stale-midleaf-1796305278944-3970515.log` — the pin naming all four recordings stale.
- `check rerecord-stub: 0`, `check rerecord-nav-wrap: 0`, `check rerecord-photo-carry: 0`, `check rerecord-distinct-15: 0`, `check rerecord-photo-carry-mirror-fix: 0` (implementation/check-rerecord-*.log).
- `check repro-mirror-roots-red: 1 …/implementation/check-repro-mirror-roots-red-1796307062095-794823.log` — the machinery reproduction red before the fix.
- `check c3-replays-final: 0 …/implementation/check-c3-replays-final-1796307220444-845590.log` — 42 pass.
- `check c2-carry-final2: 0 …/implementation/check-c2-carry-final2-1796307228241-847250.log` — 31 pass.
- `check c1-final2: 0 …/implementation/check-c1-final2-1796307228096-847253.log` — pin 8 pass + agreement OK.
- `check adjacent-suites: 0 …/implementation/check-adjacent-suites-1796307241979-850158.log` — `photo-verdicts.test.ts` and `rendered-review-case-labels.test.ts` green.
- `check-setup` / `check-cheap` receipts beside `verify leaf b1c74bf20e: green`.
- Plan-pass reds/baselines in `plan.md` (c1-rule-pin, c2-carry-expiry, c1-drift-break, baselines).

## Slow-run records

The five recorder runs are the leaf's only slow runs. In-branch fix made during them: the snapshot-mirror fix above (fail-first reproduction `49a487ca9a`, fix `23d39a9bfc`, redo recording `b1c74bf20e`). Reused stages: the recorder machinery otherwise unchanged at the lane's committed head; model-facing inputs were the 1.3.0 rubric bytes (`921f1dcfee99`), the case seeds (photo-carry's prior review at 1.3.0) and the pinned launcher `claude-sonnet-5-5` low. Blocked checks: none. Each recording committed before the next run started — the consumer builder refuses a dirty tree.

## Known limitations

- The catch rate and false-fail rate on real wrong-use photos stay unproven (brief criterion 4): the recordings hold no wrong-use photo, and the charting measurement is one sample per photo. The upside-down clipboard is not caught on the production judge under any wording tried (fork Findings); a judge may fail photos the operator would approve (the accepted needle failed on its grip in both charting Opus runs).
- The satellite-update kind's snapshot roots carry the same omission for `write-satellite-batch` logs: a satellite-update worker logging `local_plans` would fail replay the same way. Not repaired in this leaf — outside the criterion-3 boundary, which covers only the rendered-review recordings.
- `local_plans` listing is the reviewer's choice: future re-recordings may or may not list it; the mirror now covers either.

## Docs

Updated per plan: `rendered-satellite-review.md` (rule copy, version tokens, example JSON), `photo-gate.md` (rule copy, version token), `nav-wrap`/`photo-carry` recording README provenance lines. Grep-checked and unchanged: `distinct-15`/`stub` READMEs (no rule-version claim in current-provenance lines), `photo-carry` README line 24 (dated historical note about the first 1.2.0 recording), `docs/`, `.claude/README.md`, root README, AREA files — no photo-rule version claims. `test-rendered-satellite-batch/SKILL.md` carries no rule version. The `PHOTO_MIN_VERSION` in `photos-file.ts` is the renderer contract version, unrelated to the relevance rule.
