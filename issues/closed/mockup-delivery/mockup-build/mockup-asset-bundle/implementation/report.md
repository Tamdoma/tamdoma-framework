# Implementation report: mockup-asset-bundle

Mode: `implement: subagents`. Base: `67cad2b48441842fab5990b4b7c03b8928a78322` (refreshed at merge solo-rebase; original `9722632da`). Head: `36d3c7f98`.

## Changed files and reasons

- `f8e592693` feat: add mockup bundle staging, provenance map and build adapter — `.claude/skills/_shared/scripts/mockup-bundle.ts` (new), `.claude/hooks/tests/mockup-bundle.test.ts` (new). U1.
- `8cb15ad9f` fix: refuse worker binary writes under declared output windows — `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/tests/business-write-process.test.ts` (`Test-Change:` trailer). U2.
- `6a3928ddc` docs: drop media_path resolution rule for staged mockup bundles — `design-create-mockup` SKILL.md, kit/{contracts,quickref,pattern-mockup-template.html}, subroutines prep/build/finalize/phases (9 files). U3.
- `24de5704f` test(mockup-bundle): record mockup bundle walk with prefix escape proof — `.claude/workflow/scripts/record-mockup-bundle.ts`, `.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs`, `.claude/hooks/tests/fixtures/mockup-bundle/` (recordings + evidence + README). U4.
- `a12c40c4a` test: land media spine stage 4 mockup bundle replay — `.claude/hooks/tests/media-intake-spine.test.ts`, `mockup-bundle.test.ts` extension, stand-in deleted (two `Test-Change:` trailers). U5.
- `36e4cc51a` fix: allowlist mockup-bundle e2e spec under default browser policy — `.claude/hooks/infrastructure/default-browser-policy.ts` (A lane repair; the new spec tripped the sanctioned-Playwright allowlist, same class as satellite e2e specs).
- `7f1526128` test: cite mockup bundle stage-4 stand-in deletion — empty commit carrying the `Test-Change:` citation for the deleted stand-in fixture, required by the phase gate.

## Repair round 1 (check.fix, 2026-10-09)

`9460a432b` fix: bind brand logo in mockup provenance, declare tier pin, replay recorded delivery — one commit repairing review-B F1-F3 (plan U6, plan.md amended: D1/D2/D7/D8):

- F1: stage-4 replay now connects the real chain — committed `fixtures/mockup-bundle/delivery/` (recorded sources, staged assets tree with `provenance.recorded.json`, both recorded HTML pages, all hash-verified against recorded provenance) feeds `runPhotoIntake` → `stageMockupBundle` → `resolveReviewedBundle`; recorded HTML asset refs validated against staged bytes; a rewritten photo ref fails the check (negative proven).
- F2: tier pin read from each dispatched skill's declared SKILL.md frontmatter (`claude-opus-5-5`/`medium`) via the `skillPin` idiom at capture and replay; capture fails on mismatch. Plan reconciled: Sonnet pins the `claude -p` parent only; children run their manifest tier.
- F3: `stageMockupBundle` absorbs files already under `assets/` (prep-copied brand logo, client fonts) as `kind: 'asset'` provenance entries (`source_path` = `delivered_path`, staged-bytes hash); adapter covers them — deleted/flipped `assets/logo.svg` raises `MOCKUP_BUNDLE_DERIVATIVE_MISSING`. Prep docs state provenance covers asset copies.

Proof: `media-intake-spine.test.ts` + `mockup-bundle.test.ts` 17 pass; `hooks:typecheck` clean; parity 23; contracts ok; `hooks:selftest` 3048 pass / 0 fail.

## Repair round 2 (check.fix, 2026-10-09)

B repaired F4 in-lane (`e4dc29c09`, `5e333695c`: replay compares pool entries vs pool subset, copied assets vs real staged bytes — a fresh 5-entry capture passes). A repaired the two handoffs:

- `fb535e3ad` fix: recording README names the parent `claude -p` pin (Sonnet 5.5/medium) and the child tier (each skill's declared frontmatter pin) separately.
- `c37650531` test: fresh real walk recorded at `fb535e3ad` — design.md amended (Sonnet `claude -p` parent + Opus 5.5/medium children per manifest), recorded provenance carries 5 entries including `assets/logo.svg` as `kind:'asset'`, all four dispatches pass declared-pin `checkChildTier`, Playwright 2/2 zero escapes at both mounts. `Test-Change:` trailer on the fixtures tree.
- F2's binding-design conflict resolved by design.md amendment (A owns design/plan); recordings were re-recorded, not patched (criterion 8 rule).

Proof: targeted 18 pass (incl. F4 regression); `hooks:selftest` 3049 pass / 0 fail.

## Repair round 3 (check.fix, merge-check failure, 2026-10-09)

B's final review was `ready`; the merge solo-rebase landed at `8445f495a` over refreshed base `67cad2b48` (stage-boundary preservation commit, `Test-Change:` cited). Merge checks then failed: the `parity` command's `bun install --frozen-lockfile` setup 404'd on the pinned `bun@1.4.2-canary.20261007.1` platform tarballs (registry version listed, tarballs pulled).

`36d3c7f98` fix: repin the devDependency to `1.4.2-canary.20261008.1` (build `620b50f`, tarballs verified 200) — stable `1.4.2` was tried first and rejected: it carries the spawnSync/GC bug (oven-sh/bun#34069) that stalls `bun test --isolate`, which is exactly what the pin exists to avoid (`bun-runtime-pin.test.ts`). The test's `PINNED_REVISION_PREFIX` updated `bd599f5af` → `620b50f6a` with a `Test-Change:` trailer.

Proof: `bun install --frozen-lockfile` clean install exits 0; `bun-runtime-pin.test.ts` 2/2 under the pinned binary (revision 620b50f6a…, repro passes); parity 23 pass; contracts ok; `hooks:selftest` 3308 pass / 0 fail under `AKROGON_BASE=67cad2b48`.

## Criterion proof map

- C1 (self-contained folders, root + `/<slug>/<design>/` load, no escapes): `fixtures/mockup-bundle/evidence/mockup-bundle/walk.json` + `server-logs/*.json` + `e2e/*/trace.zip` from the real recorded walk (record-mockup-bundle.ts, 2026-10-09); replayed/asserted in `media-intake-spine.test.ts` stage-4 walk assertions.
- C2 (provenance map, hash equality): `mockup-bundle.test.ts` AC1 test; real per-folder provenance in `recordings/mockups-finalize/artifacts/*.provenance.json`.
- C3 (staged before builds; worker binary write refused; stale pool routes to optimizer): `mockup-bundle.test.ts` AC2 (staleness triggers optimizer; failure propagates); `business-write-process.test.ts` worker-binary-write cases; `media-intake-spine.test.ts` transcript scan shows zero binary writes.
- C4 (logos byte-identical, hash-bound): `mockup-bundle.test.ts` AC1 logo assertion.
- C5 (pool rerun never changes a bundle): `mockup-bundle.test.ts` AC5/AC6.
- C6 (adapter returns reviewed bytes; replaced pool still returns reviewed bytes; missing derivative = named error): `mockup-bundle.test.ts` AC5/AC6 tests incl. `MOCKUP_BUNDLE_DERIVATIVE_MISSING` naming.
- C7 (no producer/assembler/checker states the media_path rule): `mockup-bundle.test.ts` AC9 scan + `photo-intake-resolve.test.ts` green.
- C8 (recorded once with changed instructions; model/date/revision/command; replayed in selftest): `fixtures/mockup-bundle/README.md` + recordings tree; `media-intake-spine.test.ts` stage-4 replay.
- C9 (spine stage 4 real, stand-in deleted): `media-intake-spine.test.ts` — 4 real stage-4 test blocks, STANDINS now 4 entries.

## Commands run (with results)

- `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts` — 7→8 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/business-write-process.test.ts` — 14 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/photo-intake-resolve.test.ts` — 4 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` — 6 pass, 0 fail.
- `bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts` — 12 pass, 0 fail.
- `bun run hooks:typecheck` — exit 0.
- `bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio` only).
- `bun run hooks:selftest` — 3045 pass, 5 todo, 0 fail, ~125s (wall: ~2 min). First run failed once on the new spec tripping `default-browser-policy`; repaired by allowlisting the sanctioned entrypoint; second run green.
- `bun .claude/workflow/scripts/record-mockup-bundle.ts --no-rebuild` — real walk recorded: 4 dispatches (prep, 2× batch workers, finalize), all `checkChildTier` pass, Playwright proof 2/2 folders pass at both mounts with zero escapes. Wall: ~35 min (worker sa-4).

## Base-run rule

First selftest failure (`default-browser-policy` on the new spec) had a direct cause in this leaf's diff (new file scanned by the repo-tree policy). No base run needed; fixed in-lane.

## Known limitations

- The Playwright escape check is live at recording time only; selftest replays the committed request log and re-verifies staged-file containment statically. Runtime-only JS-emitted URLs absent from markup need the live re-proof (`record-mockup-bundle.ts`, which re-drives the spec).
- `kind` is `string` in the adapter so mockup-video-delivery can add its video group without retyping.
- Optimizer subprocess inside `stageMockupBundle` resolves `bun` via `process.execPath` (the running bun).

## Credentials / blockers

None. `akrogon status` shows no `Missing:` lines; readiness.yaml has no inputs/produces/grants.
