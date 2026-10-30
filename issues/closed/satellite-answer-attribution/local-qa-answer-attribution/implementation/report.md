# Implementation report: local-qa-answer-attribution

## Mode

Serial-solo: `implement: subagents` in config but every wave of `plan.md` holds exactly one unit (U1–U4), so A implemented the leaf itself. No worker worktrees.

## Commits (base → head)

- `bdea35f0c6` base (AKROGON_BASE, origin/main at both refreshes — no movement either time)
- `533c05cf03` wave-0 criterion tests (plan.synthesis)
- `bee577fdb` implementation U1–U4

## Changed files and reasons

- `.claude/skills/_shared/libraries/local-qa-attribution.ts` (new, D2): `ANSWER_AUTHOR_FRAGMENT`, `LOCAL_QA_ANSWER_STRIPPED_PROPS`, `schemaTypeNames`, `isLocalQaAnswerAuthorId`, `urlHostOrNull` shared by renderer and audit.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (D3): `fillSchemaPayload` gains `siteType`; for `local_qa` a strip pass after marker resolution deletes `author`/`url` on every `Answer` record and drops nodes + `{"@id"}` refs whose `@id` fragment is `answer-author` (fragment match, so a foreign render URL still matches); `collectSources` passes `inputs.siteType`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (D1): `RENDERER_VERSION` → `1.13.3`.
- `.claude/skills/dev-render-satellite/renderers/1.13.3/` + `test/fixtures/renderer-expectations/1.13.3.json` (D1/U2): frozen bundle, closure, runtimes (`1.4.4`+`1.4.3`), recorded expectations.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (D6): deleted `patchLocalQaAuthors` and its call — traced dead under every reachable input.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (D4/D5): removed `assertAnswerAuthorOrigin` + its `checkLocalQaSchema` call and the `answerAuthorTypes`/`ANSWER_AUTHOR_SHAPE_INCONSISTENT` block in `networkQAChecks`; added `checkLocalQaAnswerAttribution` per ld+json payload, gated on `siteType === 'local_qa' && hasSitePackage(siteRoot)`; halts `ANSWER_ATTRIBUTION_VIOLATION` as `siteId filePath:prop rendererPin(siteRoot)` on Answer `author`/`url`, `answer-author`-fragment `@id`, and unparseable or client-host `url`/`sameAs`/`@id`. Dilutor `CLIENT_ORIGIN_VIOLATION` untouched.
- `.claude/skills/test-audit-satellite-network/scripts/jsonld-markers.ts`: exported `rendererPin`.
- `.claude/skills/arch-discover-page-schema/SKILL.md`, `.claude/skills/dev-render-satellite/SKILL.md` (D7): stored-binding + published-removal sentences; `1.13.2`→`1.13.3`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json` (U4): re-captured at `versions.renderer_version: 1.13.3`; per-site evidence files re-wrote byte-identical.
- Test corrections under the one-wrong-expectation exception: `local-qa-answer-attribution.test.ts` (filter removed node from normalized list), `run-fixtures.ts` (repin regex matches the build-record wording `rendered by <pin>, repin to <newest>`). Both cited in the `Test-Change:` trailers.

## Commands run and results

- `check freeze-1-13-3: 0` — `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (bundle + expectations recorded; ~2 min)
- `check render-attribution-green-2: 0` — `bun test ./.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts` — 5 pass (criteria 1–4; ~2 s)
- `check audit-attribution-green-2: 0` — `bun run test:audit-satellite-network` — all fixtures pass incl. six `ANSWER_ATTRIBUTION_VIOLATION` cases, `clientInText`, `pooled`, `manifestClientUrl` `CLIENT_ORIGIN_VIOLATION` (criterion 5; ~5 min)
- `check chain-evidence-capture: 1` then fix — first capture refused `RENDERER_RUNTIME_UNTESTED`: the chain spawns the bundle under `node_modules/.bin/bun` (1.4.3) while freeze recorded 1.4.4. Resolved by verifying expectations under the project binary: `check renderer-expectations-bun143: 0` appended `1.4.3` to `renderers/1.13.3/runtimes.json` and reproduced every version.
- `check chain-evidence-capture-2: 0` — `bun run chain-evidence:capture` — site-1, site-2, site-2-repair captured (U4; ~10 min)
- `check fixture-network: 0` — `bun run test:satellite-fixture-network` — full chain incl. pooled site-4 (criterion 6; ~75 s)
- `akrogon verify` on `bee577fdb`: green (every `checks` command on a fresh checkout).

Earlier red/incidental logs kept under `implementation/` for trace: `check-render-attribution-tests-v3`, `check-audit-attribution-tests`, `check-render-attribution-green` (first green run caught the `.map` sparse-undefined test bug, corrected), `check-audit-attribution-green` (halt fired on `url` before `author` inside the reinserted author node — reordered Answer-prop scan first, naming `author`), `check-chain-evidence-capture` (runtime untested, fixed above), `check-bun-version-probe`.

## Done-criteria proof

| # | Criterion | Proof | Result |
|---|-----------|-------|--------|
| 1 | Package local_qa loses answer attribution at new renderer; 1.13.2 emits the bug | `check render-attribution-green-2` on `bee577fdb` (criterion-1 test: 1.13.2 baseline carries author/url/answer-author/client host; 1.13.3 removes all, `#publisher` kept, normalized graphs deep-equal) | pass |
| 2 | Removal under `suggestedAnswer`/foreign nesting and foreign site URL | same run (criterion-2 test: `https://site-4.preview.invalid` render URL) | pass |
| 3 | Other site types emit 1.13.2-equal JSON-LD | same run (site-1/2/3 per-page deep equality) | pass |
| 4 | Version resolution + frozen byte identity | same run (`resolveRendererVersion` cases; `git status --porcelain` admits only `1.13.3`) | pass |
| 5 | Audit refuses each reinsertion, passes new shape, spares pooled + in-text, keeps dilutor rule | `check audit-attribution-green-2` on `bee577fdb` | pass |
| 6 | Fixture network audits clean at new version; pooled site-4 keeps client author; evidence re-captured | `check fixture-network` + `check chain-evidence-capture-2` on `bee577fdb`; manifest binds `versions.renderer_version: 1.13.3` | pass |

## Refreshes

Fetch+rebase ran before the first unit and after the last commit; `origin/main` unchanged both times (`bdea35f0c6` stays base). No conflicts, no retry needed.

## Known limitations / unverified criteria

None. All six criteria proven on the committed head. Pooled local_qa renders through bundled-pooled renderers (<1.12.0) which this change does not touch, per the chart's Off-route decision.
