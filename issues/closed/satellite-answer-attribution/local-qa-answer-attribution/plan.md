# Plan: local-qa-answer-attribution

Synthesis for the charted design in `design.md` (Q1=1a, Q2=2a, Q3=3a plus the fragment-match correction). The renderer is the one owner of the removal; the audit replaces its two client-binding rules with one package-gated refusal rule; both sides share one definition module.

## Read-first

- `brief.md`, `design.md` (this leaf)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`fillSchemaPayload` L363-562, `collectSources` L565, `runPipeline` L903, `prepareSiteDist` L970)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`RENDERER_VERSION` L81, `PACKAGE_MIN_RENDERER` L84, `resolveRendererVersion` L186, `versionLt` L96)
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (bundle entry `render-bundle-entry.ts`, `closure.json`/`runtimes.json`, self-invoked `record-expectations.ts --record`)
- `.claude/skills/dev-render-satellite/test/jsonld-slot-fill.test.ts` (frozen-bundle `runBundle` pattern, `writeMinimalPackage`, `patchContactPair`, `ldJsonAt`, chain-seed and `buildFixtureSites` ctxs)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (`buildFixtureSites` L523, `patchLocalQaAuthors` L179, `fixtureSiteUrl` L781)
- `.claude/skills/dev-render-satellite/test/record-expectations.ts` (closure-hash verification of shipped versions, `test:renderer-expectations`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`checkSchemaValidity` L1636, `checkLocalQaSchema` L1711, `assertAnswerAuthorOrigin` L1749, `networkQAChecks` L1788, `answerAuthorTypes` L1805, `checkDilutorProvenance` L1831, `schemaNodes`/`schemaTypes`)
- `.claude/skills/test-audit-satellite-network/scripts/jsonld-markers.ts` (`hasSitePackage` gate, `rendererPin` repin message)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`runLocalQaNetwork` L1338, `makeLocalQaSite` L852, `localQaFixturePages` L802, `qaSchema` L1185)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execAuditSites` L403 — audits every fixture site incl. pooled site-4; `assertChainEvidence` L995 — `manifest.versions.renderer` must equal `RENDERER_VERSION`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/` (`sites/site-4` pooled local_qa recorded build at 1.7.0 carrying the client author; `homepage-chain/site-packages/` for the package marker)
- `.claude/skills/arch-discover-page-schema/SKILL.md` step 5; `templates/local-qa-question-detail.json`, `templates/local-qa-about.json`; `.claude/skills/arch-plan-satellite-network/scripts/schema-mapper.ts` (`answer_author` tokens L383-385)
- `.claude/skills/dev-render-satellite/SKILL.md` L141 (downstream contract paragraph)
- `.claude/skills/_shared/libraries/site-design.ts` (`hasSitePackage` L172), `.claude/workspaces/seo/satellite-network/lib/origin.ts` (`normalizeOrigin` = `new URL().origin`)
- `learnings/LESSONS.md`: 2026-10-29 drift-locked plan values fix at consumer; 2026-10-24 `Test-Change:` trailer single-line; 2026-10-05 leaf worktree needs `bun install`; 2026-09-29 frozen mirror sync on version bumps

## Decisions

- **D1 — Version `1.13.3`.** Patch bump per the freeze convention (behavior-preserving pipeline + a payload transform). `RENDERER_VERSION` in `render-sites.ts`; `freeze-renderer.ts` writes `renderers/1.13.3/` and re-records `renderer-expectations/1.13.3.json`. If satellite-nav-contract or renderer-output-signatures merges a version first, re-freeze at the next number.
- **D2 — Shared definitions at `.claude/skills/_shared/libraries/local-qa-attribution.ts`.** Neutral home beside `site-design.ts`/`chrome-copy.ts`, which `site-dist.ts` and `audit-core.ts` already import; `Bun.build` inlines it into `render.js`. Exports: `ANSWER_AUTHOR_FRAGMENT = "answer-author"`, `LOCAL_QA_ANSWER_STRIPPED_PROPS = ["author", "url"]` (used by renderer; audit asserts presence, not removal), `schemaTypeNames(value)` (string|string[] → string[]; mirrors `audit-core`'s private `schemaTypes`), `isLocalQaAnswerAuthorId(id)` (`new URL(id).hash === "#answer-author"`, unparseable → false), `urlHostOrNull(value)` (string → `new URL(v).host` or null).
- **D3 — Renderer removal inside `fillSchemaPayload`.** Signature gains `siteType: SiteType`; `collectSources` passes `inputs.siteType`. When `local_qa`, after marker resolution: walk the resolved graph, delete `author` and `url` keys from every record whose `@type` includes `Answer`, and add the `@id` of every node whose parsed `@id` fragment is `answer-author` to `removedIds` while removing the node; the existing `stripRefs` second pass additionally drops `{"@id"}` records whose fragment is `answer-author`. Every other value passes through with object identity. No separate post-pass: the transform runs beside the existing second pass so node-drop and ref-strip share `removedIds`.
- **D4 — Audit rule in `audit-core.ts`, per-site.** Delete the `answerAuthorTypes` function and its `ANSWER_AUTHOR_SHAPE_INCONSISTENT` block inside `networkQAChecks` (the `localQaPayloads` list and `checkDilutorProvenance` stay); delete `assertAnswerAuthorOrigin` and its `clientOrigin` call in `checkLocalQaSchema`. New `checkLocalQaAnswerAttribution(siteId, siteRoot, filePath, payload, clientHost | null)` invoked per ld+json payload in `checkSchemaValidity` when `siteType === "local_qa" && hasSitePackage(siteRoot)` — every built page, every renderer version, pooled sites skipped by the package gate.
- **D5 — Refusals, halt code `ANSWER_ATTRIBUTION_VIOLATION`, message `siteId + " " + filePath + ":" + prop + " " + rendererPin(siteRoot)`.** Refuse when: an `Answer` node carries `author` or `url`; any `@id` value parses with fragment `answer-author`; any string under `url`, `sameAs` or `@id` (array members included) does not parse under `new URL` or parses to `host === new URL(client.primary_site).host`. The host/parse rule is dormant when `client.primary_site` is absent; the Answer-prop and fragment rules are not. `rendererPin` is exported from `jsonld-markers.ts` and reused (it already names `rendered by <pin>, repin to <newest>`).
- **D6 — `patchLocalQaAuthors` deleted from `fixture-ctx.ts`.** Traced: the real `schema-mapper.ts` emits `Person` whenever `expert_name` is set (fixture config sets `Marta Ruiz`), so the patcher's Organization→Person flip never matches a node under any caller — dead code under the new audit that no longer requires a Person author. Deleting it changes no generated payload.
- **D7 — Docs.** `arch-discover-page-schema/SKILL.md` step 5 gains one sentence: the stored binding stays, and the renderer removes answer `author`, answer `url` and the `answer-author` node from published local_qa output. `dev-render-satellite/SKILL.md` contract paragraph (L141) gains the same one-line guarantee. No other doc names the deleted halt codes (grepped: only `audit-core.ts` and `run-fixtures.ts` reference them).
- **D8 — `run-fixtures.ts` fixture rewrite.** `makeLocalQaSite` writes a minimal `05-design-system/site-design/manifest.json` (the `hasSitePackage` signal) unless `pooled`; `qaSchema` defaults to the post-removal shape (Answer carries `text` only; an option reinserts `author`/`url`); `LocalQaSiteOptions.authorType` and the `ANSWER_AUTHOR_SHAPE_INCONSISTENT` case are removed.

## Open design questions resolved

- `patchLocalQaAuthors` still needed? **No — D6 deletes it.** Mapper emits `Person` whenever `expert_name` is set and `Organization` only when it is not; the patcher needs `expert_name` to act and only flips `Organization`, so under every reachable input it is a no-op.
- Shared definition module location → **D2**, `_shared/libraries/local-qa-attribution.ts` (same pattern as `link-payload-core` shared across skills; closes over `site-dist.ts`'s existing `_shared/libraries` imports).
- New version number → **D1**, patch `1.13.3`.

## Waves

Units with disjoint owned paths and no shared test resource share a wave.

### Wave 1

- **U1 — Shared definitions.** Owns: `.claude/skills/_shared/libraries/local-qa-attribution.ts` (new). No test resource; prerequisite of U2 and U3.

### Wave 2

- **U2 — Renderer + freeze + docs.** Owns: `site-dist.ts`, `render-sites.ts` (version constant), `test/fixture-ctx.ts` (delete `patchLocalQaAuthors`), `test/local-qa-answer-attribution.test.ts` (already committed under U1's wave-0 test commit), `arch-discover-page-schema/SKILL.md`, `dev-render-satellite/SKILL.md`, `renderers/1.13.3/`, `test/fixtures/renderer-expectations/1.13.3.json`. Runs `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`.
- **U3 — Audit + fixtures.** Owns: `audit-core.ts`, `jsonld-markers.ts` (export `rendererPin`), `test/run-fixtures.ts` (already committed under wave-0 test commit). Independent of U2: refusal fixtures are hand-written dists; the repin assertion names `repin to renderer` plus a `\d+\.\d+\.\d+` dir, never a literal version.

### Wave 3

- **U4 — Audit evidence re-capture.** Owns: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/**`. Runs `bun run chain-evidence:capture` after U2's version bump lands (manifest must bind `versions.renderer` to 1.13.3) and after U3 lands (capture's audited builds run `audit-core` collect functions and `checkSchemaValidity`). Local tools only: lighthouse + playwright Chromium; no paid model stage.

## Verification

Every criterion's proof command exists at `AKROGON_BASE` or is one direct invocation; new test files land in the wave-0 commit.

| # | Criterion (brief) | Observation | Proof command | Size | Rerun trigger |
|---|-------------------|-------------|---------------|------|---------------|
| 1 | Package local_qa renders without author/url/answer-author/client-host refs; equals 1.13.2 otherwise; 1.13.2 emits the bug | Real boundary: frozen `renderers/<v>/render.js` over a site planned by `network-plan`→`schema-mapper` with `expert_name`/`expert_title`/`primary_site` set (site-4 via `buildFixtureSites` + minimal package). Before: 1.13.2 emits `author` Person w/ client `url`, `Answer.url`, about `answer-author` node. After: absent; per-page JSON-LD equals the normalized 1.13.2 graph; `#publisher` present. Catches: an omission in the removal pass shipping silently | `bun test ./.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts` | minutes | any change to `site-dist.ts`, `local-qa-attribution.ts`, or renderer version |
| 2 | Removal holds under `suggestedAnswer`/foreign nesting and a foreign `siteUrl` | Same file: `02-schema` clone edited to nest `Answer` under `suggestedAnswer` and to add a `{"@id": <base>#answer-author}` reference; bundle run under `siteUrl = https://site-4.preview.invalid` (the preview URL `prepareSiteDist` uses) — removes on fragment, never on host match | same test file | minutes | same |
| 3 | Every other site type emits 1.13.2-equal JSON-LD | Chain-seed site-1 (partner_business), site-2 (review_or_comparison) and built site-3 (info_or_blog), each rendered through frozen 1.13.2 and the new bundle; per-page parsed ld+json deep-equal | same test file | minutes | same |
| 4 | Recordless site resolves new version + frozen bundle; pin ≤1.13.2 survives; upgrade overrides; earlier frozen dirs byte-identical | `resolveRendererVersion` on a recordless/pinned/upgraded site root; `git status --porcelain -- renderers/` admits only `1.13.3` paths (closure.json already pins shipped bytes; `test:renderer-expectations` re-checks every version's hash set) | same test file | minutes | renderer version bump |
| 5 | Audit refuses old output, passes new, refuses each deliberate reinsertion and unparseable value, spares pooled and in-text client mentions, keeps dilutor `CLIENT_ORIGIN_VIOLATION`, never halts `ANSWER_AUTHOR_SHAPE_INCONSISTENT` | `runLocalQaNetwork` fixture variants: package local_qa hand-built dists replicating 1.13.2 shape (author+url+answer-author) halt `ANSWER_ATTRIBUTION_VIOLATION` naming site/page/property/`repin to renderer`; post-removal shape passes; per-refusal cases (`author`, `url`, node, `{"@id"}` ref, client-host `sameAs`, unparseable `url`) halt; pooled variant passes; `manifestClientUrl` foreign-origin halts `CLIENT_ORIGIN_VIOLATION`; `ANSWER_AUTHOR_SHAPE_INCONSISTENT` string absent from `audit-core.ts` | `bun run test:audit-satellite-network` | minutes | any change to `audit-core.ts`, `local-qa-attribution.ts`, fixtures |
| 6 | Fixture network still audits clean at new version; pooled site-4 keeps client author; chain evidence re-captured | `assertChainEvidence` passes: `manifest.versions.renderer === 1.13.3` after U4's capture; `execAuditSites` runs `runPerSite` over site-4's recorded dist (carries client author) and passes because `hasSitePackage` is false | `bun run test:satellite-fixture-network` (run by `checks: cheap`) | ~75 s | renderer bump, audit-core change, chain seed/input change |

### Condition checks (each decision's breakable condition → case or traced reason)

- D2 `isLocalQaAnswerAuthorId` matches on fragment, not host: covered by criterion-2 foreign-`siteUrl` render (stored `@id` host is the planned domain, render URL is `preview.invalid` — removal must still fire). Red at planning: assertion fails today because nothing is removed.
- D3 local_qa gating cannot leak into other types: covered by criterion-3 per-page deep-equality across the three other site types.
- D3 ref-strip must run after node-drop collects the id: the about-page `{"@id": base#answer-author}` reference (injected in the criterion-2 fixture) asserts the ref is gone, not just the node.
- D5 host rule touches only `url`/`sameAs`/`@id`: the pass case keeps the client name inside `Answer.text` (separate `clientInText` case), proving `text`/`name` values are not scanned.
- D5 unparseable-value refusal: dedicated fixture case with `url: "not a url"` → `ANSWER_ATTRIBUTION_VIOLATION` (under current code `normalizeOrigin` throws a raw `SyntaxError`, which is not the named halt — red).
- D5 package gate: `pooled` fixture (no `site-design/manifest.json`) carrying the full 1.13.2 shape passes — proves pooled sites are not refused, and proved end-to-end by criterion 6's site-4 run.
- D6 deletion is a no-op: traced through `schema-mapper.ts` (`hasExpertAuthor` L334, `answer_author.type` token L383) — `expert_name` set ⇒ `Person` already; unset ⇒ `Organization` but the patcher returns early on missing `expert_name`. The criterion-1 baseline (1.13.2 emits the Person author) guards the pipeline unchanged.
- D1 version bump: `render-pinned-runtime.test.ts`/`runtimes.json` — freeze records running Bun (1.4.4, already covered by shipped `runtimes.json` values); no runtime-gap risk identified.
- D8 fixture shape must satisfy `checkLocalQaSchema` (`Question`+`Answer` `MIN_FIELD_VIOLATION`, `auditRuleFor` purity): fixture keeps `QAPage`+`Question`+`Answer` and only drops author/url/node — traced against `AUDIT_RULES` local_qa kinds (home/question_detail/topic_cluster/geo_cluster/about all still allowed).

### Red evidence at planning (recorded after runs)

Actual red runs (wave-0 commit `533c05cf0`):

- `local-qa-answer-attribution.test.ts` (`bun test ./.claude/skills/dev-render-satellite/test/local-qa-answer-attribution.test.ts`): 3 pass, 2 fail — both failures `expect(json).not.toContain("answer-author")` under `RENDERER_VERSION` render (removal absent); 1.13.2 baseline correctly emits `author`/`url`/`#answer-author`. Criteria 3 and 4 pass (non-package equality, version resolution, frozen byte identity).
- `run-fixtures.ts` (`bun run test:audit-satellite-network`): fixture failures on all six new `ANSWER_ATTRIBUTION_VIOLATION` cases — reinserted `Answer.author`, `Answer.url`, `answer-author` node, `answer-author` reference, client-host `sameAs`, unparseable `url` — audit has no refusal rule yet; `clientInText` and `pooled` pass cases already green.

## Affected docs

- `.claude/skills/arch-discover-page-schema/SKILL.md` — step 5 sentence (D7)
- `.claude/skills/dev-render-satellite/SKILL.md` — renderer contract paragraph (D7)
- No changes to `test-audit-satellite-network` docs: no doc names the deleted codes; `check-dilutor-liveness` subroutine untouched
- No lesson write: the mechanism is already recorded (2026-10-29 drift-locked-plan lesson)

## Blockers

None. `akrogon status` reports no `Missing:` env values; `chain-evidence:capture` uses installed lighthouse + playwright Chromium only.
