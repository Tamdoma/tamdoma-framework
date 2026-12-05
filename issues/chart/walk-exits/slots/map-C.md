# Opening map, slot C

All nine reports (`#1002`–`#1010`) were verified against current `framework` HEAD; every one reproduces on live code (signpost `7a`). `#1002` was partially narrowed by commit `39324d9017` (`labelBodyPair` for `: `), leaving `,`/`;` and multi-separator cases live.

## 1. Loops

1. **Freeform/unbacked upstream producer → downstream rule contradiction → human-gate rework & rewrite regression (reinforcing)**
   - *Evidence:* `#1004` (`prep.md:38` authors freeform `thank_you` `section_intents` that `page-kind-thank_you.md:22` forbids), `#1006` (`editorial-identities.json:19-136` draws unbacked price/complaint `research_method` strings that `page-kind-about.md:19` asserts; `editorial-direction.json` re-injects them on rewrite), `#1008` (`ranked-window.ts:87-99` withholds covering windows after the first planned site, pushing client links into prose), `#1009` (`photo-generate.ts:64-65` encourages hand/tool scenes while `PHOTO_RELEVANCE_RULE_TEXT` at `satellite-review-records.ts:40` never checks impossible use).
   - *Cut point:* Constrain or fix the earliest producer (signpost `1a`) — drop `thank_you` from freeform `section_intents`, rewrite unbacked identity claims in-place, give every planned rank page a covering window, and steer generation away from fiddly prop-in-use close-ups alongside a tighter one-sentence rule. Cutting here eliminates `#1004`, `#1006`, `#1008` and shrinks `#1009` rework without stacking downstream judges.

2. **Split truth between attempt records and current durable state → unrecoverable walk deadlocks → hand-edited state (reinforcing)**
   - *Evidence:* `#1010` (`hook-state-tracking.ts:2578-2614` retires `deferred_progressions` only on exact handoff path match; `advance-phase.ts:981-991` skips `supersededWindows`; `recheck-completion.ts:334-349` re-judges frozen `suspended_stop.background_tasks` after `TaskStop`), `#1003` (`verify-network.ts:1215-1217` rejects `null` choice `NO_REPLACEMENT_CHOSEN` and leaves the withdrawn URL in `dilutors.json`, so `withdrawnRows` at `verify-network.ts:1137-1186` halts forever), `#1005` (`build-providers.ts:643-649` collapses unreadable/misresolved paths into exit `3` `MISSING`, sending walks into full WebSearch + blepsis Maps discovery).
   - *Cut point:* Make every gate judge current durable truth with a terminal exit (signpost `4a`) — retire deferrals whenever `supersededWindows` proves all units complete, stop re-judging frozen shells of TaskStopped workers, drop withdrawn `null`-choice dilutors into existing `outbound_link_unplanned` repair, and validate config/output-dir paths before `MISSING`.

3. **Drifted sibling implementations → consumer local patches → blocked `framework:update` (reinforcing)**
   - *Evidence:* `#1002` (`render-paragraph-coverage/scripts/lib/coverage-core.ts:58-80` wraps shared `matchSentence` with `wordStream`, while `mockup-paragraph-coverage/scripts/lib/coverage-core.ts:44` calls bare `matchSentence`, leaving Stopsol carrying a local `normalizer.ts` patch), `#1005` (`build-providers.ts:570-606` and `build-pools.ts:1244-1281` resolve flags against cwd while `site-draws.ts:1259` -> `generate-sitemap.ts:468` uses `resolveRepoPathField`), `#1008` (`maintenance-bar` carries a local `ranked-window.ts` patch).
   - *Cut point:* Collapse duplicate logic onto one shared implementation (signpost `3a`) — move `wordStream` into `mockup-paragraph-coverage/scripts/lib/matcher.ts` and resolve `arch-discover-providers` paths through shared `resolveRepoPathField`.

4. **Missing deterministic floor → model-judge blindness → manual multi-round operator sweeps (balancing loop broken at human gate)**
   - *Evidence:* `#1007` (`network-text/index.ts:1115-1116,1136` skips `sites.size < 2`, and `verify.md` `Purpose`/`Judge` scope copy judgment cross-site only, so 23/32 identical openings and 51 repeated headings passed every gate and took 3 operator copy-review rounds).
   - *Cut point:* Add exact within-site heading and opening-sentence repeat detection on the existing deterministic `network-text` / `verify-network.ts` floor over data already collected (signpost `1a`), and widen `verify.md` `Judge` to stop excusing within-site templating.

## 2. Charts

Ordered strictly by signpost `6a` (walk blockers → consumer local-edit unblockers → page truth → photo rule). Every chart targets destination repo `framework`.

### 1. `deferred-dispatch-supersession`
- **Destination repo:** `framework`
- **Reports:** `#1010`
- **Observable outcome:** When a batch worker stops with a background shell (`EFFORT_UNVERIFIED` deferral) and is later `TaskStop`ped or its units are completed by a round-2 rewrite, `advance-phase` closes the phase and `recheck-completion` resolves without hand-editing `.hook-state.json`.
- **Simplest design:** Route `pendingRefusals` (`advance-phase.ts:973-991`) and `stillWaiting` (`recheck-completion.ts:749-754`) through the existing `supersededWindows` / current-unit-completion check (`advance-phase.ts:889-901`) so any deferred progression or effort failure whose units are all `complete` in `unit-outcomes` is retired automatically (including cross-handoff rewrites). In `posttool-taskstop-skill.ts:155-172` and `recheck-completion.ts:312-358`, record a `TaskStop` termination so `rejudgeLatestWorkerStop` does not stay pinned to a dead worker's frozen `suspended_stop.background_tasks` `shell-running` snapshot.
- **Code delta:** Net slight reduction in split logic (unifies `pendingRefusals` with existing `supersededWindows`), with small targeted additions for `TaskStop` terminal state and unit tests. Unavoidable because unit-supersession checks were missing from `pendingRefusals` and `TaskStop` left `suspended_stop` unretired.

### 2. `withdrawn-dilutor-drop`
- **Destination repo:** `framework`
- **Reports:** `#1003`
- **Observable outcome:** When `dilutor-choice` returns `null` for a permanently withdrawn dilutor URL, `content-verify` drops the withdrawn row from `dilutors.json`, opens the existing `outbound_link_unplanned` body repair to remove the dead link and reword, and passes on the next verify run.
- **Simplest design:** In `applyDilutorResolutions` (`verify-network.ts:1205-1260`) and `resolveCycleSite` (`finalize-network.ts:287-310`), when `idea.kind === 'dilutor_refresh'`, `withdrawn.has(idea.replace_url)`, and the choice is `null` (or `candidate_urls` is empty), remove `idea.replace_url` from the affected pages in `dilutors.json` and record a terminal applied/dropped outcome instead of `NO_REPLACEMENT_CHOSEN`. Existing `checkPage` then emits `outbound_link_unplanned` automatically with zero new repair types. Update `dilutor-choice.md` to state this exit for withdrawn URLs.
- **Code delta:** Adds a small branch (replaces a dead-end reject on withdrawn URLs) because `applyDilutorSwaps` currently only substitutes one URL for another and has no remove-withdrawn path. Reuses the existing repair lane rather than adding a new repair kind.

### 3. `provider-script-paths`
- **Destination repo:** `framework`
- **Reports:** `#1005`
- **Observable outcome:** `build-providers.ts --check` fails exit `1` on missing/unreadable `--network-config` or nonexistent `--output-dir` parent instead of returning exit `3` (`MISSING provider-observations.json`), and both `build-providers.ts` and `build-pools.ts` resolve relative paths identically from repo root or skill dir.
- **Simplest design:** Route `--network-config`, `--output-dir`, `--observations`, `--operator-ranking`, `--ownership`, and `--about-titles` in both `build-providers.ts:570-606` and `build-pools.ts:1244-1281` through the existing shared `resolveRepoPathField` (`.claude/skills/_shared/libraries/repo-paths`, already used by `generate-sitemap.ts:468`). In `build-providers.ts:642-653` (`runCheck`), read and validate `args.networkConfig` and verify `args.outputDir` (or its parent for a fresh network) before testing `existsSync(observationsPath)`. Align `arch-discover-providers/SKILL.md`, `build-providers-file.md`, and `build-pools-file.md` to run from repo root like other skill scripts.
- **Code delta:** Net neutral (replaces ad-hoc cwd path assumptions with one shared helper and reorders two checks in `runCheck`).

### 4. `ranked-window-coverage`
- **Destination repo:** `framework`
- **Reports:** `#1008`
- **Observable outcome:** Every planned rank-placement page in an order group prints a ranked window that includes the client (using distinct opening runs while available, then repeating honestly), superseding `maintenance-bar`'s local `ranked-window.ts` edit.
- **Simplest design:** In `assignRankedWindows` (`ranked-window.ts:46-102`), remove `fixedCovers` and the single `coverTarget` branch (`lines 76-91`). For every unfixed `planned` page when `clientRank >= 1`, select from covering candidates (`windowContains(candidate, clientRank, n)`): first an unused `openingKey`, else the first covering candidate. Non-planned unfixed pages still pick non-covering unused openings first. Fixed peer windows (`page.fixedWindow !== null`) stay untouched (signpost `5a`).
- **Code delta:** **Removes code** — deletes the `fixedCovers` flag and single-`coverTarget` special case in `ranked-window.ts:76-99`.

### 5. `shared-coverage-matcher`
- **Destination repo:** `framework`
- **Reports:** `#1002`
- **Observable outcome:** `mockup-paragraph-coverage` matches writer `Label: value`, `Label, value`, and `Label; value` copy rendered across separate elements without loosening `normalizer.ts`, using the exact same shared matcher as `render-paragraph-coverage`, superseding Stopsol's local patch.
- **Simplest design:** Move `wordStream` and its 2-word / `MIN_PROSE_CHARS` reading-order fallback from `render-paragraph-coverage/scripts/lib/coverage-core.ts:58-80` into `mockup-paragraph-coverage/scripts/lib/matcher.ts:4-19` (`matchSentence`, alongside `labelBodyPair` for short/reordered `label: body` pairs). Delete `matchParagraph` and `wordStream` from `render-paragraph-coverage/scripts/lib/coverage-core.ts`. Keep `normalizer.ts:3-5` intact so digit-flanked decimals (`25,5`) and the `invented` check (`mockup-paragraph-coverage/scripts/lib/coverage-core.ts:47-49`) stay accurate.
- **Code delta:** **Removes code** — deletes duplicate matching wrapper in `render-paragraph-coverage/scripts/lib/coverage-core.ts` and keeps one matcher in `matcher.ts`.

### 6. `satellite-brief-truth`
- **Destination repo:** `framework`
- **Reports:** `#1004`, `#1006`
- **Observable outcome:** Satellite `thank_you` briefs carry no receipt-claiming intents, and no `editorial-identities.json` entry or `about` brief instructs a site to claim a `research_method` (prices, fee schedules, complaint records, sample agreements) that its pages do not perform.
- **Simplest design:**
  - `#1004`: Drop `thank_you` from freeform `section_intents` in `prep.md`, `check-editorial-direction.ts:69,158-163`, `page-brief.ts:157`, and `page-kind-thank_you.md:10,20` (ignoring any legacy `thank_you` entry already on disk in existing `editorial-direction.json` files per signpost `5a`).
  - `#1006`: Rewrite the 7 unbacked records (`ed-03`, `ed-06`, `ed-08`, `ed-11`, `ed-15`, `ed-16`, `ed-19`) in `arch-define-entity/data/editorial-identities.json` in-place (preserving all 20 `ed-01`..`ed-20` IDs so `identity_pool_exhausted` capacity and stored `persona.json` IDs stay drift-safe under signpost `5a`) so every `research_method` describes only evidence satellite pages actually use; update `page-kind-about.md` (`LLM Template`/`Validation`) and `prep.md` so an About page states only methods the site's own pages execute (neutralizing stale persona strings on in-flight networks at rewrite time).
- **Code delta:** **Removes surface** on `#1004` (fewer required `section_intents` keys, zero new keyword validators) and **net neutral data/doc rewrite** on `#1006` (in-place edits to 7 JSON records + concise About rule, zero new matcher/checker layers).

### 7. `within-site-repeat-floor`
- **Destination repo:** `framework`
- **Reports:** `#1007`
- **Observable outcome:** `content-verify` deterministically flags repeated H2 headings and repeated opening sentences/frames across pages within one site before `network-human-gate`, without blocking legitimate structured sibling templates.
- **Simplest design:** Add a within-site grouping pass in `_shared/libraries/network-text/index.ts:1104-1123` (or alongside `repeatGroups`, reading the exact `TextEntry`s `collectNetworkText` already gathers — no new parser, keeping satellite structured evidence separate from website markdown per signpost `3a`) and emit `within_site_heading_repeat` / `within_site_opening_repeat` in `verify-network.ts:1481-1527` when a non-exempt heading or opening sentence repeats above threshold across pages of the same site. Update `verify.md` (`Purpose`/`Judge`) and `cross-site-copy-rule.md` so the model judge catches near-verbatim within-site frame reuse instead of excusing it as "within-site voice".
- **Code delta:** **Must add small deterministic code** in `network-text/index.ts` and `verify-network.ts`, because the existing floor explicitly requires `sites.size >= 2` (`network-text/index.ts:1116`) and cannot detect single-site repetition without a within-site pass.

### 8. `photo-use-realism`
- **Destination repo:** `framework`
- **Reports:** `#1009`
- **Observable outcome:** Both `photo-gate` and rendered review reject real objects shown in physically impossible state, orientation, or use (e.g. capped needle on skin, upside-down or mismatched clipboard), and photo generation plans avoid high-failure close-up hand-holding-tool compositions when cleaner scenes fit.
- **Simplest design:** Tighten the physical-possibility sentence in `PHOTO_RELEVANCE_RULE_TEXT` (`satellite-review-records.ts:39-40`, bump `PHOTO_RELEVANCE_RULE_VERSION` at `line 33` from `1.2.0` to `1.3.0`) to cover object state, orientation, and functional use and to crop visible tool-contact/held-object interactions; sync verbatim into `photo-gate.md:56`, `rendered-satellite-review.md`, and version-pinned tests checked by `check-photo-relevance-rule.ts:65-108`. Lightly refine `CONSTRAINTS` (`photo-generate.ts:64-65`) and `photo-gate.md` (`Procedure`) to prefer clean setting/equipment framing over fiddly hand-prop close-ups. No new review pass or blueprint phase change.
- **Code delta:** **Net neutral** (concise rule and prompt wording edit + version bump; zero new scripts or gates).

## 3. Per report

- `#1002`: **keep** (`shared-coverage-matcher`) — move `wordStream` into shared `mockup-paragraph-coverage/scripts/lib/matcher.ts` and delete the wrapper in `render-paragraph-coverage/scripts/lib/coverage-core.ts:58-80` (commit `39324d9017` covered `: ` only, leaving `,`/`;` and multi-separator splits live).
- `#1003`: **keep** (`withdrawn-dilutor-drop`) — when `dilutor-choice` returns `null` for a URL in `withdrawn_dilutors`, drop the row from `dilutors.json` in `verify-network.ts:1205-1260` / `finalize-network.ts:287-310` so `outbound_link_unplanned` removes and rewords the link.
- `#1004`: **keep** (`satellite-brief-truth`) — drop `thank_you` from freeform `section_intents` across `prep.md`, `check-editorial-direction.ts:69,158-163`, `page-brief.ts:157`, and `page-kind-thank_you.md:10,20` (ignoring legacy `thank_you` entries).
- `#1005`: **keep** (`provider-script-paths`) — resolve `build-providers.ts` and `build-pools.ts` CLI paths via shared `resolveRepoPathField`, validate config and output-dir before returning exit `3` in `build-providers.ts:642-653`, and align docs to repo-root invocation.
- `#1006`: **keep** (`satellite-brief-truth`) — rewrite the 7 unbacked records (`ed-03`, `ed-06`, `ed-08`, `ed-11`, `ed-15`, `ed-16`, `ed-19`) in `arch-define-entity/data/editorial-identities.json` in-place (keeping all 20 IDs) and tighten `page-kind-about.md` / `prep.md` so About pages never assert unused methods.
- `#1007`: **keep** (`within-site-repeat-floor`) — add deterministic within-site heading and opening-sentence repeat checks to `network-text/index.ts:1104-1123` and `verify-network.ts:1481-1527`, and widen `verify.md` `Judge` beyond cross-site-only.
- `#1008`: **keep** (`ranked-window-coverage`) — remove `fixedCovers` and single-`coverTarget` capping in `ranked-window.ts:76-99` so every unfixed planned rank-placement page gets a client-covering window (distinct opening runs first, honest repeats after).
- `#1009`: **keep** (`photo-use-realism`) — tighten `PHOTO_RELEVANCE_RULE_TEXT` (`satellite-review-records.ts:39-40`, `1.2.0` → `1.3.0`) to cover impossible object state/orientation/use + held-object crops, sync mirrors, and steer `photo-generate.ts:64-65` away from fragile hand-tool close-ups.
- `#1010`: **keep** (`deferred-dispatch-supersession`) — retire `deferred_progressions` and `effort_failures` in `advance-phase.ts:973-991` / `recheck-completion.ts:749-754` when `supersededWindows` proves all units complete, and stop `rejudgeLatestWorkerStop` (`recheck-completion.ts:312-358`) from holding a `TaskStop`ped worker on frozen `background_tasks`.

## 4. Material forks per chart

### `deferred-dispatch-supersession` (`#1010`)
- **Fork 1 — Where unit-supersession retires a deferral:**
  - *Option A (pick):* Both at `advance-phase.ts:981-991` (`pendingRefusals` skips any deferred/effort-failure entry whose window is in `supersededWindows`) AND eagerly in `skill-completion.ts:915` (`takeDeferredProgressionsForRerun` checks unit coverage as well as handoff path). Prevents stale entries from lingering in `recheck-completion.ts:749` and `effort-evidence-reconcile.ts:375`.
  - *Option B:* Only in `advance-phase.ts` (`pendingRefusals`). Simpler diff, but leaves zombie `deferred_progressions` entries visible to `recheck-completion` and `effort-evidence-reconcile` until phase close.
- **Fork 2 — What `TaskStop` authorizes on a deferred worker:**
  - *Option A (pick):* `TaskStop` ends the worker's `shell-running` terminality block (recorded on the ledger/dispatch so `rejudgeLatestWorkerStop` does not refuse on frozen `background_tasks`), while effort verification still requires either a verified transcript rebuild OR a superseding unit-complete rewrite. Prevents silent unverified-effort bypass.
  - *Option B:* `TaskStop` drops the deferral outright. Risks letting an unverified failed batch close the phase with missing/corrupt units if no rewrite ran.

### `withdrawn-dilutor-drop` (`#1003`)
- **Fork 1 — Scope of drop-on-`null`:**
  - *Option A (pick):* Drop the `dilutors.json` row ONLY when `withdrawn.has(idea.replace_url)` (and also when a withdrawn idea's `candidate_urls` is empty); keep `NO_REPLACEMENT_CHOSEN` unchanged for voluntary non-withdrawn update refreshes where the existing link is still live. Prevents accidentally deleting healthy links during optional refreshes.
  - *Option B:* Every `null` choice drops the dilutor. Breaks voluntary update-cycle refreshes (`finalize-network.test.ts:1111`) that intentionally keep the current live URL when no better candidate fits.
- **Fork 2 — Ledger outcome status for a withdrawn drop:**
  - *Option A (pick):* Record `{ status: 'applied', slugs, dilutor_url: null }` (already legal on `new_article`/`refresh` outcomes, e.g. `finalize-network.ts:318`, and tells `updateFindings` the idea is settled without inventing a new schema status).
  - *Option B:* Add a new `dropped` status to the ledger schema. Touches every ledger consumer and schema validator for no extra function.

### `provider-script-paths` (`#1005`)
- **Fork 1 — Handling `--output-dir` that does not yet exist on a fresh network:**
  - *Option A (pick):* Validate `--network-config` exists and parses first (exit `1` on missing/invalid), and check that `--output-dir` is either an existing directory or has an existing parent (or resolves inside the repo's network root) before returning exit `3` `MISSING provider-observations.json`; reject `/nonexistent/out` whose parent does not exist as exit `1` path error.
  - *Option B:* Require `--output-dir` itself to exist before `--check`. Could break brand-new networks where `00-network/` has not been created yet before first provider search.
- **Fork 2 — Invocation convention in docs:**
  - *Option A (pick):* Resolve CLI paths via `resolveRepoPathField` (works from any cwd for repo-relative AND absolute paths) and update `SKILL.md` / `build-providers-file.md` / `build-pools-file.md` to run from repo root (`bun .claude/skills/arch-discover-providers/scripts/...`), matching `prepare-briefs.ts` and `verify-network.ts`.
  - *Option B:* Keep "Run from the skill directory" in docs and only fix the scripts. Leaves a trap for agents passing repo-relative handoff paths to other commands in the same session.

### `ranked-window-coverage` (`#1008`)
- **Fork 1 — Non-planned vs planned pages & `checkRankedList` prose fallback:**
  - *Option A (pick):* Every unfixed `planned` page with `clientRank >= 1` gets a covering window (unused `openingKey` first, honest repeat after); keep `checkRankedList`'s excluding-window prose branch (`ranked-window.ts:171-182`) ONLY for legacy fixed/already-shipped pages whose stored window excludes the client (signpost `5a`), never for newly planned pages.
  - *Option B:* Delete the prose-link branch in `checkRankedList` outright. Risks failing `verify-network.ts` on already-shipped consumer networks during an update cycle.

### `shared-coverage-matcher` (`#1002`)
- **Fork 1 — Keep or delete `labelBodyPair` after moving `wordStream` into `matcher.ts`:**
  - *Option A (pick):* Keep `labelBodyPair` right beside `wordStream` inside `matcher.ts` (one file, ~15 lines): `wordStream` covers `,`/`;`/multi-colon/punctuation splits of ≥2 words & ≥12 chars in reading order, while `labelBodyPair` covers short typed `Label: val` pairs (<12 chars) or markup that splits label and value with intervening text.
  - *Option B:* Replace `labelBodyPair` with `wordStream` only. Breaks short typed `label: value` lines below `MIN_PROSE_CHARS` or non-adjacent label/body DOM order.

### `satellite-brief-truth` (`#1004`, `#1006`)
- **Fork 1 — How `#1006` fixes `editorial-identities.json`:**
  - *Option A (pick):* Rewrite the 7 offending `ed-NN` records in-place (`ed-03`, `ed-06`, `ed-08`, `ed-11`, `ed-15`, `ed-16`, `ed-19`) to evidence-backed methods every satellite site actually executes, preserving all 20 IDs (`PLAN_DRIFT` and `identity_pool_exhausted` safe), plus instruct `page-kind-about.md` to state only methods the site's pages perform.
  - *Option B:* Delete the 7 records from `editorial-identities.json` (13 left). Shrinks max network size from 20 to 13 and invalidates stored `identity_id`s on existing networks (violates signpost `5a`).
- **Fork 2 — How `#1004` handles `thank_you` in `editorial-direction.json`:**
  - *Option A (pick):* Drop `thank_you` from required `section_intents` (and ignore it in `page-brief.ts` if present in legacy files). Removes the conflicting input completely (signpost `1a`).
  - *Option B:* Keep `thank_you` in `section_intents` and add a regex/keyword ban in `check-editorial-direction.ts`. Stacks a brittle blocklist over a closed utility page that needs no custom editorial moves.

### `within-site-repeat-floor` (`#1007`)
- **Fork 1 — Threshold and page-kind scope for within-site heading repeats:**
  - *Option A (pick):* Flag exact H2 heading repeats at `>= 3` pages within a site (or `>= 2` for opening sentences, which should never repeat verbatim), exempting `provider_profile` structural section headings only if a site has structured profiles — or apply `>= 3` uniformly across `article`/`topn_list`/`comparison`/`topic_hub`/`qa` while keeping `provider_profile` / utility pages out of heading-repeat bans (still subject to opening-sentence uniqueness). Avoids false-positive repair storms on naturally parallel provider-profile pages while catching all 5 sites' failures in `#1007`.
  - *Option B:* Flag every heading appearing on `>= 2` pages across all page kinds. High risk of false positives on small sites and parallel provider profiles, inviting repair-loop churn (`LESSONS.md`, cross-site repeat fix layer).

### `photo-use-realism` (`#1009`)
- **Fork 1 — Rule-only vs rule + generation-prompt nudge:**
  - *Option A (pick):* Tighten `PHOTO_RELEVANCE_RULE_TEXT` (`1.2.0` → `1.3.0`) for object state/orientation/use + held-object crops AND refine `photo-generate.ts:64-65` `CONSTRAINTS` / `photo-gate.md` planning guidance to avoid gratuitous hands-holding-small-instruments close-ups when setting/equipment shots fit. Cuts failures at both producer and gate (signpost `1a`).
  - *Option B:* Edit `PHOTO_RELEVANCE_RULE_TEXT` only. Relies solely on vision-LLM detection while `photo-generate.ts` keeps generating the hardest-to-render physics scenes.

## 5. Pitfalls

1. **Snapshot `PLAN_DRIFT` and `identity_pool_exhausted` regression (`#1006`):** Deleting `editorial-identities.json` rows shrinks max network size (`network-plan.ts:1100`) and breaks stored `persona.json` IDs (`LESSONS.md`, drift-locked plan values). *Removal:* Edit the 7 records in-place, keep all 20 `ed-NN` IDs, and run `arch-plan-satellite-network/test/network-plan.test.ts` and `site-draws-preview.test.ts`.
2. **Existing tests pinning the broken behavior (`#1003`, `#1008`, `#1009`):** `verify-network.test.ts:7253` pins the `#1003` deadlock; `ranked-window.test.ts` pins single-cover windows; `check-photo-relevance-rule.ts:65-108` and `photo-verdicts.test.ts:105` pin `PHOTO_RELEVANCE_RULE_VERSION` and verbatim rule text across docs (`LESSONS.md`, changed halt message sibling test). *Removal:* Grep every changed symbol/version across `*.test.ts` and update pinned tests in the same leaf with explicit `Test-Change:` trailers.
3. **Rule-version bump re-judging in-flight photos (`#1009`):** Bumping `PHOTO_RELEVANCE_RULE_VERSION` (`1.2.0` → `1.3.0`) changes `photoInputKey` (`satellite-review-records.ts:519-520`) and `requirements_fingerprint` (`rendered-review-prep.md:51`), causing one fresh photo re-judgment on the next rendered review. *Removal:* Intentional and bounded; verify `photo-verdicts.test.ts` and `check-photo-relevance-rule.ts` pass cleanly and document the one-time carry invalidation.
4. **Destroying voluntary dilutor refresh semantics (`#1003`):** Making every `null` choice drop the link would delete live working URLs during optional update refreshes (`finalize-network.ts:290-300`). *Removal:* Gate the drop strictly on `withdrawn.has(idea.replace_url)` and keep negative test coverage for non-withdrawn `null` choices.
5. **Global normalizer loosening breaking decimals & `invented` (`#1002`):** Putting `.replace(/[:,;]/g, ' ')` in `normalizer.ts` breaks `25,5` vs `255` and weakens `mockup-paragraph-coverage/scripts/lib/coverage-core.ts:47-49`. *Removal:* Put `wordStream` (with digit-flanked `[.,]` protection) in `matcher.ts` only; add decimal-comma and `,`/`;` test cases.
6. **Stale sibling docs after contract removal (`#1004`, `#1005`, `#1006`, `#1007`):** Removing `thank_you` intents or "Run from the skill directory" leaves stale claims in `kit/quickref.md`, `kit/contracts.md`, and sibling subroutines (`LESSONS.md`, input removal stale kit docs / sibling doc claim scope). *Removal:* Grep each touched skill directory for the removed phrase/key before closing the leaf.
7. **Premature deferral retirement on stale outcomes (`#1010`):** Retiring `deferred_progressions` on a naive `unitStatus === 'complete'` check without phase/revision freshness could clear a deferral using an old attempt's outcome (`LESSONS.md`, outcome-store attempt idempotency). *Removal:* Reuse `advance-phase.ts`'s existing `unitsProvenComplete` / `supersededWindows` (`advance-phase.ts:889-901`) verbatim rather than writing a second freshness predicate.
8. **`resolveRepoPathField` cache or external temp-dir traps in tests (`#1005`):** Fixture tests using temp dirs outside the repo can break if relative-vs-absolute handling or `detectRepoRoot` caching misfires (`LESSONS.md`, env-cwd guard / repo-root cache). *Removal:* Ensure absolute paths pass through unchanged, relative paths resolve against repo root, and test both cwd = skill dir and cwd = repo root against temp fixtures.

## 6. External operations needing charting proof

- **Charts 1–7 (`#1010`, `#1003`, `#1005`, `#1008`, `#1002`, `#1004`/`#1006`, `#1007`):** None. Every script (`advance-phase.ts`, `recheck-completion.ts`, `verify-network.ts`, `finalize-network.ts`, `build-providers.ts`, `build-pools.ts`, `ranked-window.ts`, `matcher.ts`, `prepare-briefs.ts`) runs locally under `bun test` with synthetic fixtures; no network, browser, API, or paid model call is invoked.
- **Chart 8 (`photo-use-realism`, `#1009`):**
  - Default path (rule text + version sync + `photo-generate.ts` prompt unit tests): **no external operation**.
  - Only if the chart chooses a **live vision-judge proof** against impossible-use images (paid model run under standing grant `3b`) or a live OpenAI `POST https://api.openai.com/v1/images/generations` check (`photo-generate.ts:46-47`, `gpt-image-2.5-flare-2026-09-08`): requires a bounded charting proof before handoff (and if replaying the three real rejected photos from `MDConsultingNY/maintenance-bar`, access to those image files).
- **Replay-fixture check (local, no paid run unless drifted):** Before handing off `satellite-brief-truth` (`#1004`/`#1006`) or `photo-use-realism` (`#1009`), verify locally that no committed `homepage-chain` or `record-expectations` fixture hashes break on `editorial-identities.json` or `PHOTO_RELEVANCE_RULE_VERSION` (`docs/reference-index.md`).
