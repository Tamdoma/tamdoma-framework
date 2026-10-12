# Implementation report: backlink-run-identity

Base: `2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9` (AKROGON_BASE; `origin/main` unchanged, rebases no-ops on both refreshes). Head: `fb3be0d35`. 31 files changed, +1055/-159.

## Commits

- `4287ec803` tests (plan pass): 2 script test files + 1 hooks admission test + fixture manifest — red-first, 18 intended reds recorded in plan.md.
- `cb7d7709b` U1: `scripts/resolve-run-identity.ts` + `scripts/init-run-manifest.ts` (worker sa-1, `b1d5be0a3`).
- `dc8b4cba1` test correction (`Test-Change:` trailer): `manifest_path` inputs repo-relative; real validator output cited.
- `cb098a330` U2: four phase files — `site_slug`/`run_id` required (+`resume` optional boolean on setup), `outputs_written` respelled, setup steps 2–3 → `init-run-manifest.ts` invocation (worker sa-2, `9ed5bb83f`).
- `6fe2049d7` U3: 18 files — every `<site-slug>`/`<run_id>`/`<timestamp>`/`<run_root>` (plus same-file `<slug>`, `<competitor_slug>`, `<manifest_path>`, `<endpoint_name>` etc.) respelled to `[key]`; `url-normalisation.md` rules → resolver pointer (worker sa-3, `8413a4910`).
- `32a496e5e` U4: `prep/target-resolution.md` — path-segment identity comparison (`TARGET_SITE_SLUG_MISMATCH`), resolver named as pre-dispatch vocabulary printer (worker sa-4, `6a4f2a619`).
- `fb3be0d35` U5: blueprint `## Handoffs` names resolver per boundary; SKILL.md dispatch/inputs name bound inputs (worker sa-5, `b3fbc76fc`).

## Done-criteria → proof

| Criterion | Proof | Commit | Result |
|---|---|---|---|
| 1 | `bun test …/scripts/test/run-identity.test.ts` | `fb3be0d35` | 6/6 pass: new mode JSON `{site_slug,run_id}`, `www.example.com/path?q=1` → `example.com`, same slug/different run_ids, `acme.co.uk` override accepted, `other.test` refused |
| 2 | `bun test ./.claude/hooks/tests/backlink-run-identity.test.ts` | `fb3be0d35` | setup handoff admitted; base red (`output-parity-mismatch` on literal `seo/<site-slug>/...`) recorded in plan.md |
| 3 | same file | `fb3be0d35` | pull/analysis/review admitted with resolver resume output + `manifest_path`; `canonicalSubroutineMarkdownFiles` scan finds zero angle `outputs_written` paths |
| 4 | same file | `fb3be0d35` | missing `site_slug` → `Missing required input: site_slug`; same for `run_id` |
| 5 | `bun test …/scripts/test/init-run-manifest.test.ts` | `fb3be0d35` | 4/4 pass: skeleton created; `MANIFEST_EXISTS` byte-identical; `--resume` keeps identity; `IDENTITY_MISMATCH` on disagreement |
| 6 | `bun test …/scripts/test/run-identity.test.ts` | `fb3be0d35` | `RUN_FOLDER_OCCUPIED` in new mode; resume returns recorded identity; `MANIFEST_IDENTITY_MISMATCH` on slug/run_id path disagreement |
| 7 | `bun test …/scripts/test/run-identity.test.ts` | `fb3be0d35` | non-zero exit, prints `seo/example.com/target-vocabulary.yaml` + template (`brand_tokens`, `service_tokens`, `body_scrape_sentinels`, `cluster_taxonomy` scaffold), tree snapshot unchanged |
| 8 | `bun run contracts:verify` (inside `contracts` check) + declaration assertions in the hooks test | `fb3be0d35` | `contracts: ok`; setup/pull/analysis declare `site_slug`+`run_id` required, review declares `site_slug` |

## checks

| Check | Command | Result |
|---|---|---|
| parity | `akrogon run-check --name 'parity' -- sh -c 'flock … bun install … && akrogon guard own-modules && sh -c bun run hooks:parity'` | 23 pass / 0 fail |
| contracts | `akrogon run-check --name 'contracts' -- … bun run contracts:verify` | `contracts: ok` (pre-existing `outputs_written` shape warnings only) |
| selftest | `akrogon run-check --name 'selftest' -- … bun run hooks:selftest` | 3688 pass / 0 fail across 253 files (~83s) |

## Worker returns (folded)

- sa-1 (U1): scripts green, 10/10 planned tests, sanity `USAGE`/`INVALID_TARGET_URL`/`MANIFEST_NOT_FOUND` verified. Limitations noted: `--resume` on init scans `backlink-pulls/` for the recorded manifest (refuses by `IDENTITY_MISMATCH` when bound id disagrees — by design); `--setup-fields-json` drops non-whitelisted keys; `--target-url` presence-checked (identity is bound upstream).
- sa-2 (U2): four phase files; `--root <workspace root>` invocation literal kept (prose convention, not a mapped placeholder).
- sa-3 (U3): respelled all angle placeholders in owned files including non-listed same-file placeholders (`<slug>` etc.) — verified against criterion-3 wording, accepted as in-scope.
- sa-4 (U4): `target-resolution` rewrite; admission suite 8/8 green in its worktree before pick.
- sa-5 (U5): blueprint + SKILL.md; `run_id` documented as required everywhere except review, matching declarations.

## Changed files and reasons

- New: `scripts/resolve-run-identity.ts` (D1–D3, D7), `scripts/init-run-manifest.ts` (D6).
- Phase declarations: four `phases/whole-skill-*.md` (D5).
- Respell: 18 skill files + `docs/diff-resolution.md` + `libraries/url-normalisation.md` pointer (D4) + `prep/target-resolution.md` + `whole-skill-*` + blueprint + SKILL.md.
- Tests: 3 new files + fixture (committed at plan); 1 expectation correction committed separately with `Test-Change:` trailer.
- `scripts/smoke-promotion.ts`: unchanged (D9 — concrete joins already).

## Known limitations / preserved

- `prep/target-resolution` keeps the missing-vocabulary template write + HALT for direct leaf dispatch (design 3a: resolver only prints).
- `verify-toxicity-and-spam-signals-kits.py` retains two angle-spelled expected paths (plan D10, recorded for review).
- `whole-skill-setup` step 3 prints `--root <workspace root>` as an invocation literal — not a `[key]` template and outside the mapped placeholders.
- Review binds `site_slug` only; `run_id` never appears on the promoted-pack destination (by design).

## Unverified criteria

None. All eight criteria proven on `fb3be0d35` with green `parity`, `contracts`, `selftest`.

## check.fix — verifier respell (2026-10-12)

Merge `verify` on `b7bf200b8` was rejected by `framework:verify:rest-b` (review-B F3/F4): two python verifiers compared live declaration text against angle-spelled literals that U3 respelled.

Reproduced at `b7bf200b8` (`implementation/check-verify-replay-checkfix.log`): `test:backlink-canonical-pull-fixture` — `endpoint competitor-context contract missing data/ahrefs-anchors-pull@competitor:<slug>`; `test:backlink-toxicity-spam-kits` — `toxicity subroutine missing output path: seo/<site-slug>/backlink-pulls/<timestamp>/raw/toxic-links.csv`.

Commit `83c5b7060` (single): `verify-canonical-pull-fixture.py` literal `@competitor:<slug>` → `@competitor:[slug]`; `verify-toxicity-and-spam-signals-kits.py` expected paths → `seo/[site_slug]/backlink-pulls/[run_id]/raw/...`. Literal expectations only; declarations and endpoint behavior untouched. `plan.md` D10 + U3 amended to record the corrected scope; no `Test-Change` trailer — scripts under `scripts/` are not test-file matched. No planned test touched.

Direct: `bun run test:backlink-canonical-pull-fixture` exit 0; `bun run test:backlink-toxicity-spam-kits` exit 0.

Replayed the exact rejected command on `83c5b7060`:
`akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify'"'"''`
Exit 0 — `framework:verify:fast` 89.4s exit 0, `framework:verify:core` 231.2s exit 0, both backlink checks pass. Log: `implementation/check-verify-83c5b7060-fixed.log`.

Repaired head: `83c5b7060cbe187bbc2afb6e2c734ad0474e0ea3`; worktree clean.

## check.fix — F6 verifier-alias expectation (2026-10-12)

B's F5 repair (`964cd5926`) added `test:backlink-canonical-pull-fixture` and `test:backlink-toxicity-spam-kits` to `framework:verify:cheap`; `verify-aliases.test.ts:252-260` requires cheap to equal `fastBaseline` exactly, so selftest went red 3687/1.

Commit `1b8d3a437` appends both command names to `fastBaseline` in the order `package.json` lists them; validation logic untouched. `Test-Change` trailer cites review-B F6.

- `bun test ./.claude/hooks/tests/verify-aliases.test.ts`: 17 pass / 0 fail.
- selftest replay: exit 0, 3688/0 — `implementation/check-selftest-f6-1b8d3a437.log`.
- cheap replay: exit 0, both backlink verifiers run and pass in the cheap list — `implementation/check-cheap-f6-1b8d3a437.log`.

Repaired head: `1b8d3a4373f3a6b898d1634b330a83ac5465a056`.
