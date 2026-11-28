# Implementation report: copy-review-record

Delegated run (`implement: subagents`), two waves: wave 1 = U1 + U3 (parallel workers), wave 2 = U2. A revised the plan's wave grouping before launch: U2's committed proofs exercise the scoped seal path, which only exists once U1's record writes `scope`, so U1 had to land first.

## Base and head

- Prior base `1d019a39dc`; refreshed twice: implement start rebase to `6f9bc0712d` (test commit rebased, no conflicts), implement-end rebase to `32ce6d03d3` (all six commits rebased, no conflicts).
- Head after refresh: `4ae58c2910` (identical tree to the pre-reword `e8a960d1b2`; only the Test-Change commit message was reworded so the trailer carries the exact path form); base `32ce6d03d3`.

## Commits on the leaf branch

- `4e644130bf` feat(copy-review-record): satellite units scope and body hashes (worker U1, cherry-picked from `711a16be`)
- `6f62225db2` docs(copy-review-record): satellite units and the seal in write-review-copy docs (worker U3, cherry-picked from `621e69a4`)
- `c7aea67c3c` feat(copy-review-record): copy review record schema, reader and seal (worker U2, cherry-picked from `6d44e541`)
- `f651bab814` fix(copy-review-record): drop the duplicated runMain import in the seal test — Test-Change correction by A (see below)
- `4ae58c2910` fix(copy-review-record): declare refuse as a function so flow analysis terminates it — one-line repair by A (see below)

## Changed files and reasons

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (+61/-7): satellite `--units` validation (`<site>/<slug>`, site split at first slash, body file plus weave-manifest required), record stores sorted deduped `scope` at the record top level, `satelliteBody` gains `body_sha256` over raw file bytes, check hash-compares only bodies outside the record scope yielding `body_changed_outside_scope`, and `check --units` must equal the record scope. Records without `scope` compare exactly as before; website/landing/pitch unchanged.
- `.claude/skills/write-satellite-content/data/copy-review.schema.json` (new): record schema — `_schema_version` const `1.0.0`, entries keyed `<site>/<slug>` carrying `body_sha256` (sha256 hex), `handoff_id`, `log_path`, additionalProperties false throughout.
- `.claude/workspaces/seo/satellite-network/lib/copy-review.ts` (new): `COPY_REVIEW_NO_RECORD` and synchronous `copyReviewDue(networkId, siteIds)` mirroring the `staleBodyBindings` walk; absent record → no-record, corrupt/schema-invalid → throws, unreadable page → due (fail closed), body-hash only.
- `.claude/skills/write-review-copy/scripts/seal-copy-review.ts` (new): the seal CLI in plan order — check_failed (spawns the real check, rebinds `--units` from the record `scope`), review_log_not_done (`parseLogFacts` only), scope_mismatch, evidence_check_failed (`checkPageEvidence` per in-scope page), then a merge write through `writeJsonAtomic` validated against the schema; no writes before every gate passes.
- `.claude/skills/write-review-copy/subroutines/lanes/satellite.md`, `SKILL.md`, `kit/quickref.md`: satellite `--units` at record and check, the seal as the lane Exit's last step, the scoped byte-wise compare sentence.

No test file is part of the product diff; the only test edit is the Test-Change correction below.

## Test-Change corrections (A, exceptions exercised)

1. `f651bab814` — removed a duplicated `import { runMain }` in `review-copy-edit.test.ts` lines 29-30. The planning test commit imported it twice; `skills:typecheck` rejects the duplicate identifier (TS errors verified at base commit `c6a2f1b9e3` before the correction). No assertion, expectation or fixture changed; proofs run unchanged. Trailer: `Test-Change:` in the commit message.

## A repairs (one- or two-line direct edits, per worker protocol)

1. `4ae58c2910` — `refuse` in seal-copy-review.ts converted from a `const` arrow annotated `: never` to a function declaration. Verified reproduction in isolation: TypeScript 5.9.3's control-flow analysis does not read a never-annotated arrow call in a `catch` block as terminating (TS2454 "used before being assigned" on `facts`), while a never-returning declaration terminates analysis. Confirmed with minimal repros both ways before editing.

## Commands run (proof results, commit, result, artifact)

- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` on `7dbce0738a` (U1 lane pick): 6 pass 0 fail — `check-wave1-u1-verify-1795564782641-1816047.log`
- `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts` on the pre-rebase Test-Change head: 23 pass 0 fail — `check-proof-final-review-copy-edit-1795565628485-2213124.log`
- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` on the pre-rebase Test-Change head: 6 pass 0 fail — `check-proof-final-selection-1795565629731-2215054.log`
- cheap checks (`bun install` + `akrogon guard own-modules` + `bun run framework:verify:cheap`) on `67451d965c`: first run exit 2 (`skills:typecheck` TS2454 on seal `facts`) — `check-implement-checks-cheap-1795565487310-2165568.log`; after the refuse repair exit 0 — `check-implement-checks-cheap-2-1795565620195-2191394.log`
- Rerun on the rebased head `e8a960d1b2` (proofs hold only for the head they ran on):
  - `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts`: 23 pass 0 fail — `check-proof-rebased-review-copy-edit-1795565650245-2219755.log`
  - `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts`: 6 pass 0 fail — `check-proof-rebased-selection-1795565651522-2222643.log`
- `akrogon verify` on committed head `e8a960d1b2` (tree-identical to final head `4ae58c2910`; receipt `8794108a-e4fd-43ba-a34d-8a5af6246578` reused by tree match): **green**, cheap exit 0 — `check-cheap-1795565676010-2223767.log`

Wall time: worker U1 ≈ 7 min, U3 ≈ 5 min, U2 ≈ 9 min; cheap verify lane ≈ 5-6 min per run.

## Worker returns folded in

- U1 (Sam): one commit, criteria 1-4 green; noted the brief's "13 pre-existing tests" is actually 14 (count detail, all pass); check-time `--units` validation is stricter than the contract minimum but harmless. Accepted.
- U3 (Legolas): docs only, three owned files, verified by diff inspection. Accepted.
- U2 (Legolas): schema + reader + seal, 23/23 and 6/6 green. Known limitation K1 (the duplicated import) was real and became the Test-Change correction above; K2 (malformed non-contract inputs throw rather than refuse) is outside the tested contract and matches the brief's behavior — accepted as-is.

## Known limitations

- The invariant satellite scan glob `*/04-content/bodies/*.body.md` does not cross `/`, so nested slugs stay invisible to the structural compare — the standing limitation the plan locked; scoped resolution and sealing work from manifest/scope ids instead.
- Malformed inputs outside the tested contract (non-array `scope`, non-string handoff id, corrupt manifest/handoff/record JSON) fail closed by throwing with exit 1 rather than printing a refusal line; no behavior is written in that case.
- Out-of-scope records written before this leaf (no `body_sha256` on entries) skip the byte-wise compare for those entries.

## Unverified criteria

None. Every plan criterion proof is green on the verified head:

1. Scoped seal exits 0 writing entries for alpha/beta only, gamma byte-unchanged — in `proof-rebased-review-copy-edit` log.
2. Unscoped seal writes all three entries — same log.
3. Reader cases (matching, beta-rebuilt due, meta-only still sealed, gamma entry removed, no-record) — same log.
4. Refusal cases (check_failed, review_log_not_done × 2, evidence_check_failed, scope_mismatch) exit non-zero writing nothing; no-record prints `COPY_REVIEW_NO_RECORD` exit 0 — same log.
5. Satellite scope/hash tests — `proof-rebased-selection` log.
6. Satellite record `--units` refusal cases — same log.
7. Satellite check `--units` mismatch refusal — same log.

## 2026-11-25 — check.fix repair pass

Review findings repaired: F1 and F2 from `review-B.md` (both `Handed to A`; B repaired F3 itself in `d2fe0f42d8`). Before commits: initial head `4ae58c2910`; after commits listed below.

### Reproduction tests (A, committed red before the fixes)

`984dc7c906` (originally `0937e17007`) — two CLI reproduction cases in `review-copy-edit.test.ts`, red on the head before any repair: `implementation/check-repro-f1-f2-red-1795566635294-2674045.log` (2 fail / 23 pass).
- F1's realistic source: the captured live satellite handoff `fixtures/client-voice-spine/review/satellite/01-review/handoff.json` carries canonical marker-rooted paths (`/seo/...`, `/.spec/...`); B's replay (`implementation/check-review-b-satellite-boundaries-1795565971906-2316134.log`) shows the unrepaired seal exiting 1 ENOENT on them and a false no-record on the canonical deliverable path.
- F2's realistic source: a review dispatch handoff whose framework-array `inputs.unit_ids` carries repeated items; B's CLI evidence (`implementation/check-review-b-scope-sets-1795566087159-2337707.log`) shows `[about, about]` sealing against record scope `[about, home]` and refusing against `[about]` — both wrong.

A vacuous satellite-`--units` variant written for `check-review-edit-selection.test.ts` was removed uncommitted: the CLI already dedupes `--units` at parse time (line 545), so those cases passed before any repair and proved nothing. The defect lives only in the seal reading handoff JSON.

### Repairs (worker waves, delegated per implement: subagents)

- F1 `91024b07c6` (originally `f526d421f5`, worker R1 cherry-picked from `ef19392944`): the seal resolves all four positional arguments through `resolveRepoPathField` once at the CLI boundary; FS operations and the spawned check consume the resolved paths; entries store the verbatim `log_path` the handoff declared.
- F1 test correction `6c36f405d2` (originally `832abb8053`, A, Test-Change): my reproduction test's `Bun.spawnSync` passed no `env`; Bun 1.4.5 children inherit only the startup env snapshot (probed both ways — `implementation` notes; node:child_process propagates mutations), so no seal implementation could have passed that spawn shape. Pass `env` explicitly. The product defect's red evidence stands on B's replay log.
- F2 `3867b17b00` (originally `82146a7a99`, worker R2 cherry-picked from `9967bccb72`): scope comparison as sets on both sides of the seal, and the record write stores the sorted deduplicated scope per plan D6 (two one-line changes).

### Proof after repair

- Refresh: no branch content conflicts; main moved `32ce6d03d3` → `52f3f686f4` during the pass, all eleven commits rebased cleanly. Prior head `4ae58c2910`(+B's `d2fe0f42d8`); handed-off head `3867b17b00`.
- `bun test --timeout=30000 ./.claude/hooks/tests/review-copy-edit.test.ts` on `3867b17b00`: 25 pass 0 fail — `implementation/check-checkfix-final-proofs-1795567773890-3001385.log`.
- `bun test ./.claude/hooks/tests/check-review-edit-selection.test.ts` on `3867b17b00`: 6 pass 0 fail — `implementation/check-checkfix-final-selection-1795567775235-3005256.log`.
- `akrogon verify` on committed head `3867b17b00ee8f621b3bb2f198602af1d476cec9`: **green**, cheap exit 0 — `implementation/check-cheap-1795568199099-3006509.log`.

Reusable lesson candidate recorded for B's review: `Bun.spawn*` children do not see in-process `process.env` mutations in Bun 1.4.5 — pass `env` explicitly or use `node:child_process` when a test mutates env mid-process.
