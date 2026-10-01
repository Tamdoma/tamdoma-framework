# Plan: emdash-content-fixes

Direct synthesis (debate: no). Source: brief.md + design.md + live worktree inspection. L7 emdash-conversion is merged, so the entry map, fixture, and spine stages 1-2 exist.

Brief/design conflict check: none found. If one appears during implementation, the design wins and the conflict is noted for review.

## Decisions

- D1: One library owns REST. `content-update.ts` holds plan, apply, publish, prove, menu, setting, media, and seo-overrides plus shared fetch helpers. `run-content-fix-plan.ts` and `run-content-fix-apply.ts` only parse args, call the library, and write JSON files. Precedent: `import.ts` `runSiteImport` (only the CLI writes files).
- D2: Token comes from env, signatures stay frozen. Every library function reads `EMDASH_TOKEN` via `resolveSecret` at call time and passes errors through `redact`. No token parameter is added, so the L8-called signatures stay exact. Tests set `process.env.EMDASH_TOKEN` to the in-memory dev-bypass token before calls and delete it after. The token is never printed.
- D3: Request log is a module-level in-memory recorder. `content-update.ts` exports `requestLog: Array<{method, path, body}>` plus `clearRequestLog()`. Every REST call appends one entry with the token redacted. Tests assert no `POST publish` for SEO items, no further `GET`/`PUT` after a conflict, and no `overrideLock` key. No proxy, no signature change.
- D4: One helper builds PUT bodies. `buildPutBody` returns `{data, _rev}` or `{seo, _rev}` and has no `overrideLock` parameter, so the key cannot be constructed. Single greppable site.
- D5: Plan resolution follows the L7 map shape. Match `fixes[].dataPath` to `page-entry-map.json` `data_file`, section id to `blocks[].section_id` for the block `_key`, then read live `GET` entry for `_rev` plus old value and `GET compare` for `hasChanges` at plan time. An unmapped path is `owner: code` and is never written. Test maps come from a real in-test `fill-local` run, re-recorded never hand-patched.
- D6: Result union with a no-retry rule. Results are `applied` or `returned_for_review` with reason `conflict`, `locked`, `pending_draft`, or `value_changed`. On conflict, lock, or pending draft the item returns with no further `GET`/`PUT` for that entry. Menu, setting, and media writes re-read the live value right before writing and return `value_changed` on any difference.
- D7: `proveServedPage` polls the canonical URL only, every 2 s until `timeoutMs`, recording `cf-cache-status` and `age` per poll. Pass needs every `present` string found and every `absent` string gone in a single poll. It never fetches query-string URLs.
- D8: The receipt rule lives in `verify-content-fix-receipt.ts` with `--self-test` covering one pass plus each fail mode (`published_at` as evidence, missing served-page check, omitted approved item, mislisted `returned_for_review`). `remediation-coverage.md` calls the script instead of restating the rule.
- D9: Error shape. Every non-2xx REST failure throws a coded error carrying method, path, status, and truncated response body, token redacted. Only the 5xx case uses a local stub server; everything else runs against the real fixture.
- D10: Lock-test Editor is created over REST on the fixture. Invite `{email, role: 40}`, accept, `register-options`, `complete` with a software credential shaped from the live `register-options` response (probe the fixture first; editor-access S7 proved REST-only works). The Editor holds `POST .../lock`; admin apply then expects 409 `ENTRY_LOCKED` for one `data` item and one SEO item.
- D11: Spine stage 3 consumes stage 2 in-process. It imports plan, apply, `writeMenuItem`, and `writeSiteSetting` from `content-update.ts`, runs one `data` fix plus one SEO fix plus menu plus setting against stage 2's `siteUrl`/`token`, verifies the receipt and `proveServedPage`, and reports owner `emdash-content-fixes` into `spine-report.json`. No subprocess for the fix path; criterion 5 covers the CLI path.
- D12: Prose edits are additive branch paragraphs only. Each doc in criterion 6 gains an EmDash branch gated on `worker.runtime: emdash` in deploy.yaml AND L7's `import-receipt.json`; the file path stays default. `dev-build-emdash` `targeted/apply-change` replaces the `IMPORTED_USE_UPDATE_MODE` halt with the same branch; pre-import rerun-convert behavior is unchanged.
- D13: `test:emdash-content-fixes` names the four test files with `./` prefix, then the receipt self-test. Bare `bun test .claude/...` paths match zero tests green (lesson 2026-09-13), so every proof command below uses `./`.
- D14: `kit/quickref.md` stays truthful. Add the new scripts with failure codes and drop `IMPORTED_USE_UPDATE_MODE`, so no stale claim survives the halt removal.

## Read-first

- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (PUT/`_rev`/publish/media round-trip, response envelope shape)
- `.claude/skills/dev-build-emdash/test/fill-local.test.ts` and `test/import.test.ts` (fixture setup, dev-bypass, poll loop, `run()` helper)
- `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startLocalEmDash`)
- `.claude/skills/dev-build-emdash/scripts/spine.ts` and `test/spine.test.ts` (stage shape, report contract)
- `.claude/skills/dev-build-emdash/scripts/import.ts` (CLI-only-writes-file precedent, `EMDASH_TOKEN` handling)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (`resolveSecret`, `redact`)
- `.claude/skills/dev-build-emdash/SKILL.md` and `subroutines/targeted/apply-change.md` (routes to extend, halt to replace)
- `.claude/workflow/skill-shape-contract.md` (routes-map rules for `skills:scan`)
- Lessons: `2026-09-13-bun-test-path-needs-dot-slash`, `2026-09-26-bun-test-shared-process-ordering`, `2026-09-27-grep-absence-check-self-match`, `2026-09-30-worker-redirect-runtime-parity`

## Interfaces

- EmDash REST (probe-verified; implementation re-verifies the envelope on the fixture and fails coded on drift): list collection, `GET .../{id}` (`{data: {item, _rev}}`), `PUT` with `{data|seo, _rev}` plus `X-EmDash-Request: 1`, `GET .../compare` (`hasChanges`), `POST .../publish` (`{_rev}`), `POST .../lock`, `PUT /menus/{name}/items/{id}`, `GET` then `POST /settings`, `PUT /media/{id}` (`{alt}`), invite trio for the test Editor.
- Consumed from L7: `page-entry-map.json` records (`route`, `data_file`, `collection`, `entry_id`, `blocks[{key, section_id}]`), `spine.ts` stages 1-2 output, `import-receipt.json` path, `test/fixture` project.
- Promised to L8 (frozen signatures): `planContentFixes`, `applyContentFix`, `publishRevision`, `proveServedPage`, `writeMenuItem`, `writeSiteSetting`, plus `writeMediaAlt` and `listSeoOverrides`.
- Branch gate inputs: `worker.runtime` in deploy.yaml (L4 merged shape) and `.spec/workspaces/<ws>/deliverables/development/emdash/<project>/import-receipt.json`. Both must hold.
- Env: `EMDASH_TOKEN` via `resolveSecret` (absent in this worktree, see Credentials); `TEST_EMDASH_*` fixture defaults as in existing tests.

## Ordered checklist

| Step | Files | Criterion | Done signal |
|---|---|---|---|
| 1 | `scripts/content-update.ts` (library, D1-D7, D9) | 1-3 | All exports present with design signatures; bodies built by one helper; no `overrideLock` string outside the negative test |
| 2 | `scripts/run-content-fix-plan.ts`, `scripts/run-content-fix-apply.ts` | 5 | Plan CLI writes `content-fix-plan.json`; apply CLI writes `content-fix-receipt.json`; both exit coded on bad input |
| 3 | `scripts/verify-content-fix-receipt.ts` (`--self-test`, D8) | 4 | Self-test passes: one pass plus each fail mode |
| 4 | `test/content-update.test.ts` | 1 | Passes against the local fixture via `startLocalEmDash` + dev-bypass; proves every bullet in criterion 1 |
| 5 | `test/served-page-proof.test.ts` | 3 | Passes: new text found, query-URL-only fails, 10 s timeout fails |
| 6 | `test/content-update-lock.test.ts` (D10) | 2 | Passes: Editor-held lock returns both items with `locked`; 5xx error carries method/path/status/body, token redacted |
| 7 | `test/content-fix-flow.test.ts` | 5 | Passes: CLI plan then CLI apply as subprocesses, receipt verifies, served page shows new text, second apply returns `conflict` |
| 8 | `scripts/spine.ts` stage 3 (D11) | 7 | `bun run spine:emdash` reports three stages; stage 3 result in `spine-report.json` |
| 9 | SKILL.md routes, `subroutines/targeted/content-fix-plan.md`, `subroutines/targeted/content-fix-apply.md`, `targeted/apply-change` rewrite (D12) | 6, 8 | Routes resolve; halt string gone except history |
| 10 | Prose EmDash branches in the 5 criterion-6 docs (D12) | 6 | Each names the branch, the gate, and the two CLI scripts |
| 11 | `package.json` `test:emdash-content-fixes` (D13), `kit/quickref.md` (D14) | 8 | Script runs green; quickref lists new scripts and codes |
| 12 | `skills:scan`, `contracts:verify`, `hooks:typecheck`, `framework:verify` | 8 | All pass |

Concrete scenario threading the work: one text fix in a `pages` block, planned from a `src/data` path, applied with the recorded `_rev`, published, proven on the served page, then re-applied to prove the `conflict` return (criterion 5).

## Docs affected

- `.claude/skills/dev-build-emdash/SKILL.md`: add `content-fix-plan` and `content-fix-apply` routes plus table rows; update the post-import invariant line.
- `.claude/skills/dev-build-emdash/subroutines/targeted/content-fix-plan.md`: new route doc for planning stored-value fixes.
- `.claude/skills/dev-build-emdash/subroutines/targeted/content-fix-apply.md`: new route doc for applying the approved plan.
- `.claude/skills/dev-build-emdash/subroutines/targeted/apply-change.md`: replace the `IMPORTED_USE_UPDATE_MODE` halt with the EmDash branch.
- `.claude/skills/dev-build-emdash/kit/quickref.md`: add new scripts with failure codes; drop `IMPORTED_USE_UPDATE_MODE`.
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`: `review-and-plan` and `apply-approved-fixes` gain the EmDash branch.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`: `owner: emdash` rows proven by `verify-content-fix-receipt.ts`.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`: stored values on imported sites go through the fix-plan/apply CLIs.
- `.claude/skills/dev-build-astro/subroutines/targeted/missing-fields.md`: same EmDash branch for stored values.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-site-annotations.md`: same EmDash branch for stored values.
- `.claude/skills/write-content/subroutines/targeted/apply-change.md`: same EmDash branch for stored values.
- Human docs: none affected; every edit above is agent-facing (skill, subroutine, or blueprint), with no `docs/`, README, or operator-guide change.

## Verification

Commands run in the worktree. Sizes: seconds, minutes, or long (framework-wide).

- C1 `bun test ./.claude/skills/dev-build-emdash/test/content-update.test.ts` catches wrong `_rev`/publish/compare handling, missed `pending_draft`/`conflict` returns, `overrideLock` leaks, `owner: code` overwrites, and menu/setting/media/SEO write errors. Size: minutes (boots `astro dev`, runs full fill). Rerun trigger: any library, plan, or apply change.
- C2 `bun test ./.claude/skills/dev-build-emdash/test/content-update-lock.test.ts` catches ignored locks, non-`ENTRY_LOCKED` handling, and error shapes missing method/path/status/body or leaking the token. Size: minutes. Rerun trigger: any apply or error-path change.
- C3 `bun test ./.claude/skills/dev-build-emdash/test/served-page-proof.test.ts` catches polling the wrong URL, weak pass conditions, and hanging polls. Size: seconds (includes the 10 s timeout case). Rerun trigger: any `proveServedPage` change.
- C4 `bun ./.claude/skills/dev-build-emdash/scripts/verify-content-fix-receipt.ts --self-test` catches a receipt rule that accepts `published_at` evidence, missing served-page checks, omitted items, or mislisted returns. Size: seconds. Rerun trigger: any receipt-rule change.
- C5 `bun test ./.claude/skills/dev-build-emdash/test/content-fix-flow.test.ts` catches CLI wiring breaks, plan/apply mismatches, and second-apply not conflicting. Size: minutes. Rerun trigger: any CLI, library, or receipt change.
- C6 `grep -rn "run-content-fix-plan\|run-content-fix-apply" <each doc in step 10> plus the gate strings` catches a missing or mis-gated branch paragraph. Size: seconds. Rerun trigger: any prose edit. Negative absence checks must exclude their own test scope per lesson 2026-09-27.
- C7 `bun run spine:emdash` catches stage-3 wiring, receipt, or served-page proof failures on a real imported site. Size: minutes (existing spine suite uses 600 s timeouts). Rerun trigger: any `spine.ts` or library change.
- C8 `bun run skills:scan --json`, `bun run contracts:verify`, `bun run hooks:typecheck`, `bun run framework:verify` catch skill-shape, contract, type, and cross-leaf regressions. Size: scans seconds to minutes; `framework:verify` long. Rerun trigger: any skill-file change.

Restart boundaries: none. This leaf has no slow or live run; every test builds its own scratch fixture and reruns from scratch.

## Credentials

`EMDASH_TOKEN`: checked with `bun --env-file=.env -e` presence print, result `absent` (no `.env` file; `.env.example` declares it). Not blocking: no done-criterion needs the real token, all proofs use per-run in-memory fixture tokens, and L8 creates the real token at setup claim. Scripts resolve it at runtime via `resolveSecret` and never print it.

## Open limitation

`EmDashHead` and plugins may still read settings via `getSiteSettings()` for their own output, so a setting fix rendered there can lag across isolates, fail `proveServedPage`, and return for review. Deployed cache-purge proof belongs to L8's live launch, which calls this leaf's functions. The lock refusal stays proven locally only because it needs a second user holding the lock.

## Dependencies

None require execution ordering. L7 is merged; L8 consumes this leaf's exports but is not a prerequisite.

## Implementation notes (2026-10-01)

- IN1 refines D5: unit 1 owns `test/helpers/content-fixture.ts`, a shared setup helper (`setupContentFixture()` running copyFixture, write-profile, build-seed, fill-local, then `startLocalEmDash` plus dev-bypass fill, returning `{origin, token, entryMapPath, stop}`) consumed by units 2 and 3. It is covered through the consuming tests, no own test file.
- IN2 refines D1: CLI contracts are fixed now so units 2 and 4 agree. `run-content-fix-plan.ts --site <url> --entry-map <path> --fixes <fixes.json> --out <plan.json>`; `run-content-fix-apply.ts --site <url> --plan <approved-plan.json> --out <receipt.json>`; both read `EMDASH_TOKEN` from env and exit coded on bad input. `fixes.json` is `{fixes: Array<{dataPath, sectionId?, field, newValue}>}` with field `seo.title`, `seo.description`, or a block data field path. Plan items carry `owner`, plus `collection`, `entryId`, `rev`, `fieldPath`, `oldValue` for `owner: emdash`; plan-time `pending_draft` and `owner: code` items are carried unapplied. Receipt items carry `status` (`applied` or `returned_for_review`), `reason` when returned, and for applied `owner: emdash` items `entryId`, `revAfterPublish`, `updatedAtOrRevisionId`, and a `servedPageCheck` record.
- IN3 refines D8/D11: `verify-content-fix-receipt.ts` exports `verifyContentFixReceipt(plan, receipt)` for in-process use by spine stage 3, alongside the CLI (`--plan <plan.json> --receipt <receipt.json>`, exit 0 plus `receipt: ok` on pass, exit 1 with a `RECEIPT_*` code on fail) and `--self-test`.
- IN4 refines D11/C7: unit 4 extends `test/spine.test.ts` (stage-name/owner assertions plus stage-3 receipt and proof assertions) instead of adding a file; the broken-seed test is untouched.
- IN5: new test files also run under the existing whole-dir `test:emdash-conversion`; units keep them green there (own ports, own `TEST_EMDASH_*` labels, `EMDASH_TOKEN` set and deleted around calls).
- IN6: unit 5 updates the stale halt comment in `test/route-fidelity.test.ts` (comment only, no behavior change) as a diff-made-stale fix.

## Repair notes, round 1 (2026-10-01, reviews A + B at f0d5023ad)

- IN7 refines D8 and the IN2 receipt shape (A-F1/B-F1): `servedPageCheck` gains `ok: boolean` recording the `proveServedPage` outcome. The apply CLI writes the receipt, then exits non-zero (`FIX_APPLY_FAILED` naming the item) when any proof failed. The verifier rejects an applied item whose check has `ok !== true` with `RECEIPT_PROOF_FAILED`. Spine constructs the same literal and moves with it.
- IN8 (B-F2, corrected 2026-10-01 after R2 live probe): hero fields are TOP-LEVEL entry data keys (title, heading, cta_text, ...), not nested under `data.hero`. When `sectionId` is `hero` (the one L7-defined non-block section) and matches no map block, plan resolves the snake_cased field at the live data top level; when an existing scalar (string/number/boolean, not object/array) value is there, the item is `owner: emdash` with `fieldPath` `hero.<field>`, `sectionId` set, `blockKey` unset. Apply branches on absent `blockKey` to the top-level path. Other unmapped sections and non-scalar top-level values stay `owner: code`. The L7 map and fixture are unchanged.
- IN9 refines IN2/IN3 (B-F3): receipt identity is `dataPath|field|fieldPath`, with `fieldPath` empty for code items. The apply CLI writes `fieldPath` on every emdash receipt row (applied and returned); the verifier keys plan uniqueness, omission, and extra-item checks on the same triple. Two items sharing the full triple are still duplicates.
- IN10 refines the seo-overrides rule (B-F4): home-URL equivalence (`base` vs `base + "/"`) applies only when the record route is `/`; every other route compares its canonical strictly against `base + route`.
