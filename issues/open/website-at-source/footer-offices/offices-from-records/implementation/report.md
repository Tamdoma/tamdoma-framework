# Implementation report: offices-from-records

## Base and head

- Base at implement start: `AKROGON_BASE` 8cb0f14ee1 (refreshed by rebase from 71f1780d17 before wave 1; no conflicts).
- Committed head: `5814ef03b7134e09d49726c380443f5cc6fdf61a`.
- Mode: delegated, wave 1 = 3 workers (U1, U2, U4), wave 2 = 1 worker (U3).

## Changed files and reasons

- `.claude/skills/_shared/libraries/business-records/index.ts` (new, U1 `15b1172211`): `factBullets`/`gbpOffices` moved verbatim + canonical `GbpOffice`/`GbpProfiles` + `recordedOffices` (offices from `locations/*/`, `phoneHref` from recorded phone only, `office_type` joined only when `facts/gbp-profiles.yaml` names the folder).
- `.claude/skills/dev-build-astro/scripts/emit-site-chrome.ts` (new, U1): `--site-chrome`/`--business-root` CLI; `SITE_CHROME_MISSING` refusal; patches `contact.offices` + scalars from `offices[0]`, deletes `footer.contact`, writes via `writeJsonAtomic`.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/footer-offices-check.js` (new, U2 `d9396e0e91`): Check 31 module — ancestor-walk lane resolution (`.spec/shared/business/` → `.spec/test/business/` → `.spec/blueprints/*/business/`), `## Facts` Address parse, union of first-`<footer>` text across `dist/**/*.html`, per-office named violations, `null` for skip.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (U2): Check 31 block after Check 30 + summary-violations line; no registry/args change.
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` (U4 `3990770ed7` + A fix `a900c45fbd`): `business_data_path` optional input; Contact-chrome step now names the exact `bun emit-site-chrome.ts` invocation with the bound/unbound `--site-chrome` resolution; example JSON and Footer-chrome prose drop `footer.contact`; checklist rewritten to the script contract. A's fix corrected the join-mode path to `src/offers/<slug>/data/site-chrome.json` (flat, per the doc's own output contract — recorded in plan.md Implementation notes).
- `.claude/skills/test-audit-live-site/scripts/evidence/records.ts` (U3 `70e2f07fba`): local `factBullets`/`GbpOffice`/`gbpOffices` and `js-yaml`/`node:fs` imports deleted; pair now imported from `../../../_shared/libraries/business-records`. `recordSources` semantics unchanged (`gbp.phone` `string | null` flows as before).
- `.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts`, `test/footer-offices-check.test.ts`, `test/fixtures/footer-offices/` (new, synthesis `19cb6c4ecc`): criterion proofs C1/C3.
- `.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts`, `dev-build-emdash/test/build-seed.test.ts`, `dev-build-emdash/test/fixture{,-root-routes,-simple-banner}/src/data/shared/site-chrome.json` (synthesis `19cb6c4ecc`): new chrome shape — `footer.contact` removed, `contact.offices` added; Test-Change trailers carried.
- `package.json` (`5814ef03b`): `test:sb-footer-offices` lane in `framework:verify:rest-d` — the verify-aliases unwired check named both new test files.

## Worker returns

- U1 `b97faf4342` → cherry-picked `15b1172211`. Reported: emit tests 4/4 pass, typecheck clean; AJV strictRequired needed `properties` declared for the four keys. `ponytail.md` not found in worktree (it lives in the skill folder, not the repo) — noted, no dependence.
- U2 `85b773e8fd` → cherry-picked `d9396e0e91`. Reported: check tests 3/3 pass; `file` field set to first HTML page (metadata only); shared `[SKIP]` line covers no-dist and no-lane.
- U4 `5f1279fbba` → cherry-picked `3990770ed7`. Reported a mismatch-adjacent doc conflict (AC path `data/shared/` vs doc contract `data/`): followed the brief verbatim; A corrected the line (`a900c45fbd`) and recorded the plan slip.
- U3 `82827b0e09` → cherry-picked `70e2f07fba`. Reported: evidence tests 8/8 pass, typecheck clean; `test/evidence-run.ts:95` `gbpOffices` hit is a separate fixture helper, not a copy.

## Commands run and results

Criterion proofs on committed head `5814ef03b` (all kept via `akrogon run-check`, logs under `implementation/`):

- C1 `bun test ./.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` → 4 pass. `check emit-site-chrome: 0 check-emit-site-chrome-1795496603321-2559482.log`
- C3 `bun test ./.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` → 3 pass. `check footer-offices-check: 0 check-footer-offices-check-1795496605320-2564307.log`
- C2 `bun test ./.claude/skills/test-audit-live-site/test/evidence-records.test.ts` → 8 pass. `check audit-records: 0 check-audit-records-1795496606205-2566920.log`
- C4 `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts ./.claude/skills/dev-build-emdash/test/build-seed.test.ts ./.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` → 42 pass. `check emdash-chrome-tests: 0 check-emdash-chrome-tests-1795496630515-2574070.log`
- `bun run hooks:typecheck` → clean. `check typecheck: 0 check-typecheck-1795496638765-2681030.log`
- `bun run test:sb-footer-offices` (new lane smoke) → 7 pass. `check footer-offices-lane: 0 check-footer-offices-lane-1795496778930-2988804.log`
- `akrogon verify` on `70e2f07fba` → red once: `verify-aliases` unwired named the two new test files; fixed by `5814ef03b` (lane added). Rerun `akrogon verify` on `5814ef03b` → **green** (`verify leaf 5814ef03b7134e09d49726c380443f5cc6fdf61a: green`).

Wall time: `akrogon verify` ~minutes (cheap stage dominated by hook tests); all criterion commands seconds.

## Done-criteria mapping

- DC1 (3-record fixture, no-gbp and gbp variants): emit-site-chrome.test.ts 4 tests, green.
- DC2 (audit tests unchanged through moved readers): evidence-records.test.ts 8 tests green; the pair moved verbatim.
- DC3 (built footer missing an address fails naming the office): footer-offices-check.test.ts `missing-address` case asserts exit 1 + `niagara-falls-ny` in the Check 31 `[FAIL]` block.
- DC4 (four keys preserved + emdash build-seed/adapters tests green): adapters/build-seed/fixture-structure tests green with the new shape; emit tests assert `Object.keys` sorted equals the four keys and `footer.contact` gone.
- DC5 (post-build check runs): Check 31 wired into `verify-astro-architecture.js`, runs when `--dist-root` binds, `[SKIP]`s otherwise; green in the lane's real CLI runs.

## Known limitations

- Check 31 compares recorded `Address` verbatim (whitespace-collapsed) against `<footer>` text; an office without a recorded address contributes no requirement — the writer omits `address` for it and the check cannot catch a rendered-but-unrecorded address.
- Lane resolution in the CJS check mirrors the canonical candidate order but is a second implementation; divergence would surface as a wrong-lane `[SKIP]`.
- `officeName` derives "Buffalo NY" from `<city, ST zip>` address form; a non-US two-segment address falls back through `Town`/folder id (documented in code).

## Unverified criteria

None. All five done-criteria have green proofs on the committed head.

## check.fix round (2026-11-24, slot A)

Reviewed head at handoff: `5814ef03b`. B repaired F3/F4 (proof corrections, head `77cd86239e`) and handed F1/F2 to A with the repair-plus-proof pair. Refresh: base unchanged at `8cb0f14ee1` (origin/main had not moved); no rebase needed.

### F1 — `/.spec/` business-root binding (reproduction d400f33da → fix 0926f844f9)

Real source: the handoff resolver binds `business_data_path` to the canonical `/.spec/shared/business/` (skill-dependencies.yaml shared_business, handoff-resolver.ts canonical-path source), and `emit-site-chrome.ts` used it as a filesystem path — zero offices, scalar contact fields deleted on a normal handoff. Reproduction test spawns the script with `--business-root /.spec/shared/business/` under `TAMDOMA_TEST_SPEC_ROOT`; red on head (`check fix-a-f1-f2-red: 1 check-fix-a-f1-f2-red-1795497534760-57214.log`). Fix resolves the flag through `resolveRepoPathField` (all bound path forms); `businessDir()` stays the no-flag default. Green: `check fix-a-emit-recheck: 0 check-fix-a-emit-recheck-1795497610397-187318.log` (5/5).

### F2 — gate reader parity + zero-locations pass (reproductions dc0f49b76 → fix 8434759c00)

Two defects: the gate's `recordedAddress` returned the first `Address` bullet while the shared `factBullets` reader is last-wins (ordered operator fact bullets from `admin-add-business-records` are the real source — a corrected address beside the stale one made the writer pass the new value and the gate check the old); and a resolved lane without `locations/` was `[SKIP]` where plan D5 requires a pass with zero recorded addresses. Reproduction fixtures `corrected-address/` and `empty-lane/`, red on head (same log as F1). Fix: `recordedAddress` mirrors `factBullets` selection (same Map, bounds, strip), `recordedOffices` returns `[]` on absent `locations/`. Green: `check fix-a-gate-recheck: 0 check-fix-a-gate-recheck-1795497611039-187953.log` (5/5).

### Rerun proofs on head `8434759c00`

- C1 `bun test ./.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` → 5 pass. `check fix-a-emit-recheck: 0` (above).
- C3 `bun test ./.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` → 5 pass. `check fix-a-gate-recheck: 0` (above).
- C2 `bun test ./.claude/skills/test-audit-live-site/test/evidence-records.test.ts` → 8 pass. `check fix-a-audit-recheck2: 0 check-fix-a-audit-recheck2-1795497742032-421745.log` (unchanged by repairs; rerun for head currency).
- C4 `bun test adapters.test.ts build-seed.test.ts fixture-structure.test.ts` → 42 pass. `check fix-a-emdash-recheck2: 0 check-fix-a-emdash-recheck2-1795497762304-426361.log` (unchanged by repairs).
- `bun run hooks:typecheck` → clean. `check fix-a-typecheck: 0 check-fix-a-typecheck-1795497620729-192640.log`.
- `akrogon verify` on `8434759c00518dd687b21a795692bd7187806ef2` → **green**.

One mistyped ad-hoc recheck (`test/evidence-run.ts` without `./`) printed bun's filter note and exited 1 — runner invocation error, not a test result; the named C2 command above is the proof.
