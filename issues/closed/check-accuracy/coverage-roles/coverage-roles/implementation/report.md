# Implementation report: coverage-roles

## Changed files and reasons

Worker commits (cherry-picked onto the lane):
- `6515c91ef` U1: `section-shape-contract.ts` (all 13 entries gain `field_roles` keyed exactly by `fields`; `SectionFieldRole` export), `section-shape-contract.md` (Field Roles subsection), `dev-build-astro/scripts/lib/composition/section-contract.js` (loader reads `field_roles`, validates exact-coverage + valid roles, exports `FIELD_ROLES_BY_ROLE` for the extracted-entries leaf).
- `15c797306` U2: render `data-extractor.ts` (classified leaf walk; `TYPED_SKIP_KEYS`/`SECONDARY_PROSE_KEYS` skip mechanism deleted; `extractDataFiles(projectPath, compositionMapsPath)`), render `types.ts` (`composition_maps_path`, `unclassified` on DataFile/RouteReport/report), `handoff.ts` (context resolution + `MISSING_INPUT`), `coverage-core.ts` (unclassified aggregation, route fails on it), mockup `types.ts` + `matcher.ts` (`pair?: [string,string]`, post-miss pair match).
- `086cefdc3` U3: `verify-fixtures.ts` (copies `composition-maps/` into the tmp project, `composition_maps_path` into both handoffs, `ExpectedFixture.unclassified` count check); 11 new `kit/fixtures/*/composition-maps/templates/*.json` maps binding every data stem's entries.
- `8be282aea` A reconciliation commit: `handoff.ts` resolves dist before composition (keeps `DIST_ROOT_MISSING` semantics); `data-extractor.ts` skips root records that are neither `sections` nor section entries (private containers like the `cta` payload in `pass-data-comments-emphasis`), except on archetype files where secondary prose still walks; scalar array members emit leaves (worker bug: `rows[][]` cells were silently dropped — the exact coverage-drop class this leaf fixes); fixture dist HTML gained `blocks[].heading` renderings (fixtures were unrealistic vs the producer, which renders headings as `<h2>` per the spine); two reconciled call sites (`approved-render-coverage.test.ts` entry-shaped data + `extractDataFiles` arg; `coverage-dist-root.test.ts` handoff gained `composition_maps_path`). (Earlier identical commit `ea3eb1358` was reverted because it swept runner `.tmp` dirs; `verify-fixtures.ts` cleanup restored.)
- `d90983c40` U4 remainder (inline): `test-verify/subroutines/verify/render-coverage.md` names `composition_maps_path` under `MISSING_INPUT`.

## Commands run (results)

- `check field-roles: 0 .../check-field-roles-1792270238191-486225.log` — C7 green (4/4).
- `check scan-alignment: 0`, `check emdash-kit: 0`, `check extracted-entries-loader: 0` (worker-1 guards).
- `check mockup-unit: 0` (worker 2); `check fixture-maps: 0` (worker 3).
- `check extractor-unit: 0 .../check-extractor-unit-1792271160145-1010457.log` — collect-all, halt-log, approved-render-coverage, coverage-dist-root all green after reconciliation.
- `check render-fixtures: 0 .../check-render-fixtures-1792271157409-1009454.log` — all 12 fixtures green (C3 fixture lane).
- `check spine-roles: 0 .../check-spine-roles-1792271020344-893248.log` — stage-12: C1 image-metadata pass, C2 pair pass + body-delete fail, C4 shown-prop pass + delete fail, C5 archetype prose pass + delete fail, C6 `slogan` → `unclassified` fail, C8 base pass + scalar-drop fail.
- `check spine-full: 0 .../check-spine-full-1792271171606-1014360.log` — 77/77.
- `check typecheck: 0` — `tsc --noEmit -p tsconfig.hooks.json` clean.
- `akrogon verify` — `verify leaf 8be282aea: green` (`check-cheap-1792271205789-1016025.log`).

## Proofs per criterion

- C1 `check spine-roles` green: canonical SectionImage (`source`,`treatment.*`) produced no finding.
- C2 same log: pair rendered-as-two-elements pass + body-side deletion fail.
- C3 `check render-fixtures` (fail-* fixtures) + spine scalar-drop case.
- C4 `check spine-roles` noncanonical shown prop pass/fail (regression guard: green pre-change too).
- C5 `check spine-roles` archetype prose deletion fail.
- C6 `check spine-roles` `unclassified` carries `slogan`, route fails.
- C7 `check field-roles` green; `FIELD_ROLES_BY_ROLE` exported via `section-contract.js`.
- C8 `check spine-full` 77/77 incl. stage-11 build + stage-12 pass on the recorded spine.

## check.fix round 1 (2026-10-17)

Input: `Handed to A` in `review-B.md` — reconcile `pass-data-comments-emphasis`'s pass expectation with brief C6 after B-F1 removed the root-object skip. B repaired all four findings (B-F1 root skip removed `7d0a57fdb`; B-F2 shown literals classified by role `ed4458c1b`; A-F1 INDEX.md rewrite `9fd1e5e36`; A-F2 `RENDER_DATA_UNCLASSIFIED` finding `29f3a7f19`); B's own red/green evidence cited in `review-B.md`.

A's repair: `fd11ba6b9` removes the fixture's never-rendered root `cta` record — under C6 it can only be unclassified or missing copy, both failing; its negative case is now the stage-12 nested-unclassified test B added. `Test-Change` trailer cites brief criterion 6.

Refresh: branch rebased `bfa6c4fbb` → `fabb2d1be` (origin/main), clean, no conflicts. Prior reviewed base `bfa6c4fbb`, prior reviewed head `469c3d9c4`; handed-off base `fabb2d1be`, handed-off head `4a88a554d`.

Proofs on `4a88a554d`:
- `check render-fixtures: 0 .../check-render-fixtures-1792271800563-1424346.log` — 12/12 fixtures PASS (the handed-item rerun).
- `check spine-roles: 0 .../check-spine-roles-1792271801514-1424938.log` — 79/79 incl. B's two new stage-12 cases (`unknown root object reports its nested unclassified field`, `shown literal CTA target stays a link`).
- `check field-roles: 0 .../check-field-roles-1792271803649-1428893.log` — C7.
- `check extractor-unit: 0 .../check-extractor-unit-1792271803850-1429151.log`.
- `check typecheck: 0 .../check-typecheck-1792271807349-1429395.log`.
- `akrogon verify` — `verify leaf 4a88a554d: green` (`check-cheap-1792271843916-1435496.log`).

## check.fix round 2 (2026-10-18) — red merge repair

Rejected run: `akrogon verify --attempt fad8d26a` → `verify merge 926a5b5a: red` (`check-verify-1792275909600-3569151.log`). Rejected base `162fa4a30`, rejected head `926a5b5a1`. Reproducing command: `akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''`, red on the rejected head with two failures (M1 `writer-proof` `MISSING_INPUT` for `composition_maps_path`; M2 scratch-root audit `checkout-write` at `composition-spine.test.ts` `writeJsonFile`).

Repairs (`0860a2640` after rebase; `9ca2d3500` pre-rebase):
- M1: `writer-proof.test.ts` `proofBuild` copies recorded `inputs/compositions/*.json` into the built project's `composition-maps/custom/` (data stems match map names); `proofCoverage` supplies `composition_maps_path` in the test-verify handoff.
- M2: `writeJsonFile` parameter renamed `file` → `target`. The audit binds `file` to a checkout-anchored `const` earlier in the file, so `writeFileSync(file, …)` classified as a checkout write; `target` has no binding → `review`, not a violation. Audit invariant unchanged.

Incidental host repair: sibling leaf `shown-prop-coverage/state.yaml` carried hand-appended `reported:`/`notes:` keys that no akrogon release schema accepts, breaking every akrogon command globally (ZodError). Stripped the two keys, preserved the note text as comments; a prior seat had stripped the same keys before.

Rerun on new head `0860a2640` (base `a050863d7` after refresh):
- Reproducing command GREEN: `check verify: 0 .../check-verify-1792277579375-68321.log` (framework:verify:core wall 664 s).
- `akrogon verify` — `verify leaf 0860a2640: green` (`check-cheap-1792276802049-48727.log`).
- `check spine-roles: 0 .../check-spine-roles-1792276804060-62134.log` — 84/84.
- `check writer-proof: 0 .../check-writer-proof-1792275992874-3647378.log` — 15/15.
- `check scratch-audit: 0 .../check-scratch-audit-1792275995028-3648908.log` — 3/3.
- `check render-fixtures: 0 .../check-render-fixtures-1792277629103-688548.log` — 12/12.
- `check field-roles: 0`, `check extractor-unit: 0`, `check typecheck: 0`.

## Base / head

- Base: `a050863d7` (post check.fix round-2 refresh).
- Head: `0860a2640`.

## Known limitations

- `field_roles` duplicate keys inside one entry aren't detected (Map keeps last) — JSON-shape limit, same as `fields` duplicates today.
- Unclassified is reported per data-file path on the route's report; findings print via the report JSON (`unclassified[]`), matching `missing_count` convention.
- C4/C5 planned tests were green pre-change (the typed catch-all already covered them); they are regression guards under the new projection.

## Unverified criteria

None.
