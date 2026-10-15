# Map A: seeds #260 to #268

Main 28d1f011c, 2026-10-15. Evidence gathered by read-only subagents and spot-checked where a decision depends on it.

## 1. Per report

- #260 yes, small. `test-verify/scripts/check-writing-pages.ts:38-43` derives the manifest from the write handoff's `inputs.output_path` unless `manifest_path` is set, and `:132` throws when it is missing. write-draft-landing-copy writes no manifest (`write-draft-landing-copy/SKILL.md:296`, no manifest text in the skill). The checker is scoped to "one write phase's pages", each "bound to a manifest unit" (closed `client-voice-writing/copy-review/copy-gates-cleanup/plan.md:25-27`). Fix: landing copy writes a one-unit manifest beside its deliverable, so the one checker serves both writers. The seed's `landing-copy/` path is wrong, the blueprint uses `landing-page-copy/` (`advertising-landing-page.md:507-550`). Surprise: the landing happy-path spine fixture reports copy-verify PASS without ever running the checker (`hooks/tests/fixtures/client-voice-spine/landing/happy/04-copy-verify/return.txt`).
- #261 yes, small. recordExcusedByAcceptance (`advance-phase.ts:216-227`) excuses a failed record only when every triage problem is accepted-current, and residue-triage returns hard breaks as `current: true` always (`residue-triage.ts:438-439`). isStaleHardBreak (`advance-phase.ts:521-528`) is used only by triageRefusals (`:658`). So two paths judge the same failed record differently. Fix: one shared rule, a hard break superseded by a completed rerun of the same handoff is stale in both paths, and `record-residue-acceptance.ts --print-report` (`:90-94`) skips stale entries. Matches the closed residue-triage report ("refuse close until superseded or genuinely resolved", `closed/phase-outcomes/residue-triage/implementation/report.md:137-139`).
- #262 yes, small. `design-create-design-system/verification-gates.json:15-24` runs token-contrast in every phase (`"*"`) with `${design_system_path}`. resolveGateArg (`skill-completion.ts:1038-1044`) fails closed with GATE_INPUT_UNBOUND, and only log_path and deliverable_dir also bind from outputs. No blueprint design-system phase binds design_system_path (`advertising-landing-page.md:49`, `local-business-website.md:64` and the other two). Fail-closed is locked (closed `split-phase-gates/gate-route-binding/plan.md:17` D5). Fix: on a create run the design system the gate checks is the phase's own output, so bind the arg to the output the phase declares, keeping fail-closed for every other missing key. Surprise: `hooks/tests/verification-gates.test.ts:97` supplies design_system_path in the create fixture, which hides the gap.
- #263 yes, medium. `maxAge: 300, swr: 86400` hardcoded at `dev-build-emdash/scripts/write-profile.ts:523,533,544`, `scripts/lib/offer-routes.ts:71-72`, `kit/emdash/pattern-emdash-astro-config.mjs:44`. Live 2026-10-15: uncached GETs 2.25 s and 2.91 s with db.total 1.7 to 2.3 s, cached HIT about 0.2 s. The seed's premise that every admin save purges by tag is too broad: a page without a cache hint stays cached and is never purged (`emdash-cms/slots/runtime-shape-rebuttal-C.md:21-23`), redirect creation did not purge for 78 s (`emdash-cms/forks/landing-hub.md:56`), settings stayed stale 30 s (`forks/seo-surfaces.md:38`). Cloudflare Cache API: `cache.delete` purges one data center only, and stale-while-revalidate is not supported with cache.put (https://developers.cloudflare.com/workers/runtime-apis/cache/, updated 2026-08-14). So the swr 86400 the kit sets may not act at all.
- #264 yes, small. The adapter emits raw `/_emdash/api/media/file/<key>` (`kit/emdash/adapters.ts:180-197`). emdash-cms already locked `/_image` with the IMAGES binding and a one-hour cache (`emdash-cms/forks/media.md:19`, CHART.md:14), proven on workers.dev 2026-09-30 (`media.md:38-39`). This is a locked decision that never reached the adapter. Fix: adapter emits `/_image` srcset with width and webp, no new decision.
- #265 yes, small. `_shared/scripts/check-font-delivery.ts:43` captures `var(--font-body)` as a family. Reproduced in scratch: literal family exits 0, var() exits 1 with FONT_NOTE_STALE. Fix: resolve `var(--x)` to the custom property declared in the same scanned CSS, and fail when it cannot be resolved. Skipping var() would hide a real missing font.
- #266 yes on the live Worker, cause unknown. Live 2026-10-15 GET with `Range: bytes=0-1023` on a workers.dev review site: 200, full length, no Accept-Ranges. The review wrapper passes non-HTML straight to `env.ASSETS.fetch(request)` (`dev-cf-workers-deploy/kit/lens-review-worker.mjs:30-33`) and Cloudflare's docs say nothing about Range on ASSETS.fetch (static-assets binding page, updated 2026-10-12). One probe separates platform from wrapper: the same MP4 from an assets-only Worker with no wrapper. Fix after the probe: if the wrapper path loses Range, the wrapper skips the Worker for media (run_worker_first scoped to HTML), else answer Range in the wrapper.
- #267 yes, small. build-redirect-inventory.ts has its own parseCsv without BOM strip (`:80-100`) while `scripts/lib/parse-csv.ts:56` strips it. No content-type filter (`:200-221`), so asset `?v=` variants collide at `:219`. Fragments throw (`:124,135`). Crawl command is fixed with no profile option (`:244`). Fix: use the shared parse-csv, keep only text/html and application/pdf rows, drop the fragment instead of throwing, and pass an approved profile name through. The js-rendered profile must be an approved profile under the seo-crawl-evidence digest lock (`seo-spider/config.yaml:23-24` lists only technical-audit-v1).
- #268 partly. worktree-isolation (closed, all four leaves merged by 2026-10-11) moved hooks:selftest scratch to `os.tmpdir()` and added a sensor (`closed/worktree-isolation/check-scratch/brief.md` done-criteria 1-6). Still open: `path-security.ts:83,101` keeps `/.temp/` as a sanctioned output root, proof-34b lanes and other proof writers still write there (`.temp` had entries dated to 2026-10-13), `package.json:176` `clean:scratch` exists with no caller, and fixture installs under `dev-build-astro/test/{emdash-kit/site,mpa-navigation}/node_modules` (no installer found by grep). Fix: proof writers follow the same mkdtemp rule, fixture installs go to a run-scoped tmp root (or a symlinked shared install, as `run.js:255` already does for one runner), and the sanctioned `.temp` output root is retired for framework writers.

## 2. Grouping

Fold into open charts:
- walk-resume: #261, #262. Its destination is "a project in progress can always close its current phase", and both are a phase that cannot close. #261 is the same class as walk-resume's settled S2 (one accepted-current evaluation shared by admission and completion). #262 is gate argument binding, same area as S3.
- blueprint-walk: #260. Same blueprint and same copy chain as #259 (prep and execution manifests change together).
- check-accuracy: #265. Its destination is "checks report only real defects".
- workers-deploy-run: #266. Review deploy behavior of dev-cf-workers-deploy.

New charts:
- emdash-speed: #263, #264. Outcome: a launched EmDash site serves most visits from the edge and serves resized images. Both are runtime speed on the same kit.
- redirect-inventory: #267. Outcome: the redirect-continuity inventory builds from a real crawl of a static site.
- checkout-scratch: #268. Outcome: framework checks and proofs leave nothing generated in the checkout beyond root node_modules.

## 3. Forks

- F1 #263 cache lifetime. Raise maxAge (for example one day) and rely on tag purge, or keep 300 and add a purge proof per edit type first. Raising without coverage serves stale pages after menu, settings or redirect edits for the full TTL. Pick: prove purge per edit type (page, menu, settings, redirect, offer) on a throwaway site, then raise only for routes whose purge is proven. Also decide whether the swr value is removed, since the Cache API ignores it.
- F2 #262 binding. Bind design_system_path from the phase output on create runs, or split token-contrast into a create gate and an apply-change gate with different args. Pick: split, since each gate then states its real input and the fail-closed rule needs no special case. Cost: two gate entries.
- F3 #266 media path. Scope run_worker_first to HTML routes so media skips the wrapper, or make the wrapper answer Range. Decided by the probe.
- F4 #267 crawl profile. Approve the js-rendered profile under the digest lock, or let the inventory read an existing crawl folder instead of always crawling. Reading an existing crawl removes the fixed crawl command and lets the operator choose the crawl.
- F5 #268 fixture installs. Per-run tmp install, or one shared install outside the checkout reused by symlink. Shared install is faster, per-run is simpler to clean.
- F6 #260 manifest. Landing copy writes a manifest, or copy-verify gets a landing route that reads the deliverable directly. Pick manifest: one checker, one contract.

## 4. Pitfalls

- P1 Fixtures that supply what real runs lack (#260 spine fixture never runs the checker, #262 test supplies the key). Removed by tests that build handoffs from the real blueprint phase and run the real checker.
- P2 Two code paths judging the same record differently (#261). Removed by one shared predicate used by both.
- P3 Stale EmDash pages after raising TTL (#263). Removed by a purge proof per edit type before the change.
- P4 Image transforms billing or zone requirements (#264). Removed by one real `/_image` call with the IMAGES binding on workers.dev and the custom domain.
- P5 Changing CSV parsing in one script only (#267). Removed by deleting the local parser and using the shared one.
- P6 A cleanup that deletes something a running proof holds (#268). Removed by run-scoped roots deleted by their own run, never a global sweep while runs are live (LESSONS 2026-10-15 on global browser cleanup, commit 8c485f13b).

## 5. Order

1. walk-resume additions (#261, #262) and blueprint-walk (#260): they unblock walks today.
2. check-accuracy (#265): unblocks mockup finalize.
3. redirect-inventory (#267): unblocks the redirect-continuity extension before a launch.
4. workers-deploy-run (#266) after its probe. emdash-speed after purge proofs. checkout-scratch any time.

## 6. Flags

- #263 seed misattributes purge proof to chrome-tags; purge calls live in `node_modules/emdash/dist/emdash-runtime-*.mjs` (LOW CONFIDENCE on exact lines).
- Kit comment says preview sessions bypass the cache (`pattern-emdash-astro-config.mjs:39-52`), while EmDash docs say the cache runs before the Worker. Possible editor-sees-cached-page issue, out of scope here.
- #266 production 206 claim is unverified (consumer repo not here).
- worktree-isolation operator step S4 (one root .temp sweep) may never have run. LOW CONFIDENCE.
