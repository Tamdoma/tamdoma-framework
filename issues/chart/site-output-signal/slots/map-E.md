# Map E: site-output-signal

Head checked: `35456f79a5` (workers ran at `9797fd04e6`, two commits before; both touch redirect routing only). All five seeds reproduce at head. None is already fixed.

## 1. Reproduction at head (lock 6a)

### #632 hero upscale: reproduces

- Head renderer is 1.18.0 (`.claude/skills/dev-render-satellite/scripts/render-sites.ts:91`). `diff renderers/1.17.3/render.js renderers/1.18.0/render.js` is 22 lines, all chrome copy. Zero photo diff since the seed's version.
- `scripts/render-page.ts:233-234`: eager photos always get `sizes="100vw"`. Frozen at `renderers/1.18.0/render.js:28819`. Pinned as intended by `test/site-dist-photos.test.ts:405,411`.
- `scripts/site-dist.ts:822` `SRCSET_WIDTHS = [640, 1024]`; derivatives only below source width (`:965`); source appended as largest candidate (`:990`). Srcset can never exceed the source.
- Source bound: `scripts/photo-image.ts:44` `MAX_LONGEST_SIDE = 1600`, enforced `:184-185`. Generator is fixed `SIZE = "1536x1024"` (`scripts/photo-generate.ts:48`, OpenAI Images API).
- Proof by emission: calling `photoImg` on a 1536x1024 hero emits the seed's exact `<img>` (640w/1024w/1536w, `sizes="100vw"`, `fetchpriority="high"`).
- Correction to the seed: the operator can supply up to 1600px. The gate accepts it. The operator-facing request text (`scripts/photo-gate.ts:263-281`) never states the cap, so the seed's "no supported way past 1536" is practically true and literally false. 1600px still upscales at 1920px and at 2x DPR above an 800px slot.
- The unbounded side: `.photo-hero` gets no renderer CSS (`scripts/site-package-render.ts:387-390`). The site-design package authors slot width (`design-satellite-homepage/subroutines/units/site-design.md:73`) with no bound against the 1600px cap.

### #648 ad-signal consent: reproduces

- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml:102-123`: consent has `mode`, `default`, `regions` only. Zero `ad_*` in the kit. `:116` says granted "grants analytics_storage only".
- Hardcoded in four places: `dev-build-astro/subroutines/analytics/consent-lifecycle.md:142-145,160-162,224` (`HALT: CONSENT_AD_SIGNAL_UNSUPPORTED`), `apply-config.md:184,303-306`, `gtm.md:419-430`, `ga4-direct.md:329-332`.
- GTM-side plumbing already exists: `kit/gtm-templates/consent-mode-tag.json:13-14,75,84` parameterizes `{ad_storage_default}`. Only the YAML field is missing.
- Google Consent Mode v2, fetched 2026-11-18, `https://developers.google.com/tag-platform/gtagjs/reference` (page dated 2026-11-06): `ad_storage` = ad-related storage, `ad_user_data` = sending user data to Google for ads, `ad_personalization` = personalized ads. The framework's four-signal set matches Google's current set.
- Surprise: the verifier half-enforces "always denied". `scripts/verify-consent-lifecycle.js:234-236` raises `CONSENT_AD_SIGNAL_OVERGRANT` only on `gtag('consent','default')` blocks (`findConsentDefaultBlocks`, `:104-115`). Update blocks are checked only for `analytics_storage: granted` (`:207-215`). A hand-edited update block granting `ad_storage` passes today. The seed's "no workaround" is wrong at the gate level, right at the contract level.

### #679 pagespeed diagnostics dropped: reproduces

- `integrations/pagespeed/commands/collect.ts`: line 177 reads the whole audits map, lines 179-187 keep 5 metric values, lines 194-203 keep top-5 opportunity ids by `metricSavings.LCP`. The returned slot (205-214) has no diagnostics. Schema `LabSlotMeasured` in `integrations/pagespeed/shared.ts:26-34` enforces the shape.
- In-tree proof: `integrations/tests/fixtures/pagespeed/recorded-run/pagespeed.json` holds lab LCP 11,428 ms with zero diagnostic detail.
- Correction to the seed: `largest-contentful-paint-element` no longer exists. The recorded PSI response in-tree (`recorded-psi-200.json`, Lighthouse 13.5.0, 47 audits) has no such audit. Its data (element selector, snippet, bounding rect) now lives inside `lcp-breakdown-insight.details`, next to the TTFB and render-delay subparts (1,190 bytes). `lcp-discovery-insight`, `layout-shifts`, `cls-culprits-insight` also exist. A leaf that implements the seed's literal audit id ships dead code.
- `rank-pagespeed.ts` passes the file through verbatim, so no rank change is needed. `parsePagespeedFile` tolerates extra keys. The real contract change is types plus the ingest spec (`spider-findings-ingest.md:195`, findings carry only band/source/metric/value/unit).

### #681 no Cache-Control in `_headers`: reproduces, stronger than reported

- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:432-451` `renderHeaders` returns a fixed set: `/*` security block plus the workers.dev noindex rule. `fs.writeFileSync` (`:487`) overwrites the whole file. Fixture run: a foreign `/_assets/*` Cache-Control block at the head of `_headers` is deleted verbatim.
- `.claude/skills/dev-build-astro/scripts/verify-csp-freshness.ts:214` compares shipped vs rendered `_headers` byte-for-byte over the whole file (`HEADERS_STALE reason=drift`). Deploy prep adds a second byte-compare (`emit-deploy-config.md:28-30`). Both hand-edit workarounds are closed by design.
- No alternate channel: `renderWorkersStaticAssetsConfig` (`.claude/skills/_shared/libraries/cf-workers-deploy/index.ts:95-118`) has no cache setting. `_headers` is the only mechanism for static sites.
- Latent hazard: `Cache-Control` is not in `RESERVED_HEADERS` (`write-policy.ts:65-69`). Analytics `security.headers` can set it today under `/*` (fixture-verified), which would long-cache HTML.
- Astro output dir is `/_assets`, pinned at `dev-build-astro/kit/pattern-astro-config-template.mjs:112` (`build.assets: '_assets'`). Filenames are content-hashed, so `immutable` is safe there.
- Cloudflare docs fetched 2026-11-18, `https://developers.cloudflare.com/workers/static-assets/headers/`: default is `Cache-Control: public, max-age=0, must-revalidate` with a content-hash ETag. `_headers` overrides it. Limits: 100 rules, 2,000 chars per line. Matching rules join duplicate headers comma-wise in file order, and the docs warn joined Cache-Control produces conflicting directives that fail silently. So a `/*` Cache-Control must never coexist with path rules.
- Third instance of the same writer defect: #329 (HSTS) fixed by appending to `BASELINE_HEADERS`, #254 by appending the workers.dev rule. Open leaf `redirect-region` (merge phase) fixed the identical defect in `_redirects` the other way: a marked region preserving foreign lines, verifier rescoped to the region.

### #682 schema-value flags miss foreign hosts and placeholders: reproduces by execution

- Ran `extract-schema-values.ts` at head on a synthetic run (site `sorispainvascular.example`, MedicalClinic with identifier/url/breadcrumb items on `vascspecialists.example`, `email: "[Email]"`, `sameAs: "[Facebook_URL]"`, all required properties present). Output: `{"pages":1,"flags":0,"unplaced":0}`. The foreign host is stored verbatim in `pages[]`. Nothing reads it.
- Mechanism: `flags.push` exists only at `extract-schema-values.ts:442,464,501,527,555`. The `Flag.rule` union (`:60-67`) admits 4 rules. `manifest.site` (`:592`) is used only to pick the start page (`:427`), never for host comparison. `"[Email]"` counts as present, so `incomplete_entity` cannot fire.
- Ingest emits findings only from `flags[]` (`spider-findings-ingest.md:196`). Severity lives in `spider-findings-triage.md:164-165`.

## 2. Root mechanisms

This intake is five point defects with two shared shapes, not one mechanism. Grouping them into fewer leaves would couple unrelated files.

- M1 Producer bounded, consumer unbounded (#632). Gate caps sources at 1600px, design caps slot width nowhere, `sizes` claims 100vw everywhere. No shared width contract.
- M2 Policy frozen by omission (#648). Schema, four subroutine copies and the verifier all encode analytics-only. The site can declare advertising in its privacy text but cannot declare it to the machine. Banner text and machine grant can diverge, and on Korvat they do.
- M3 Collector keeps the summary, discards the diagnosis (#679). The artifact is the ceiling for every later finding.
- M4 Closed whole-file writer with a fixed rule set (#681, previously #329, #254). Every new header class needs a writer code change. Whole-file freshness then forbids any other authoring path.
- M5 Extractor retains everything, no rule reads value shapes (#682). Presence checks only, no host or placeholder semantics.

Shared shape A: #632 and #648 are both "a fact the site knows has no field in the contract" (slot width, ad purposes). Shared shape B: #679 and #682 are both "findings can only name what the artifact exposes". The shapes explain the class. The fixes share no code.

## 3. Systems view (operator message 4)

Stocks: fixed constants treated as invariants (1536, `[640,1024]`, `BASELINE_HEADERS`), four hand copies of the consent grant block, frozen renderer versions that pin old sites, two audit artifacts (`pagespeed.json`, `schema-values.json`) that cap all downstream knowledge.

Reinforcing loops:

- R1 Closed-writer accretion. Missing header → append one constant to the writer (#329, #254) → writer stays closed → next header class seeds again (#681). Whole-file freshness kills the field workaround, so the only path back is another seed and another constant. `redirect-region` already broke this loop for `_redirects`. `_headers` is the remaining instance.
- R2 Summary-artifact loop. Collector stores numbers → triage can only restate numbers → diagnosis happens by hand outside the system (four extra rounds in #679) → nothing flows back into the artifact → next audit repeats the manual work.
- R3 Frozen-by-omission loop. Schema lacks the field → subroutine forbids inventing it → verifier enforces the omission (half of it) → site copy drifts from machine behavior with no signal (#648).
- R4 Unbounded-consumer loop. Design freedom on slot width, silent cap on source width → softness is visible only to a human on the live site → no signal reaches the design step → next network repeats it (2 of 5 home pages in #632).

Balancing loops that miscorrect: CSP freshness corrects drift but also blocks legitimate foreign lines, against lock 5a. The photo gate balances file weight against quality but has no counterpart on the slot side. PageSpeed already listed `cache-insight` on 57 of 61 pages (#681), so the audit loop detected the defect, but no route carries that finding to the writer's owner. The operator's hand fix will be reverted by the next build.

Remove or simplify, before adding:

- A1 `_headers`: give the writer a marked region and preserve foreign lines (the `redirect-region` shape), rescope freshness to the region. This deletes the R1 loop instead of appending a third constant. Reserve `Cache-Control` under `/*` so the existing `security.headers` hole closes.
- A2 Consent: delete the four hardcoded grant blocks. Emit one signal list from the config field. Extend the verifier to update blocks instead of adding a second check.
- A3 PageSpeed: keep named diagnostic audits. This is data retention, not a new check. It removes the manual re-diagnosis flow.
- A4 Only #682 adds a check, and it meets lock 3a: owner is the extract script, evidence is `schema-values` plus `manifest.site` (already in hand at `:592`), the failure is off-domain entity identity on every page, recovery is a review-needed finding a human adjudicates. It must never auto-fail a run, because the seed's own site marked the foreign host intentional.
- A5 #632 adds no gate. Name the width fact in the design/render contract (D1).

## 4. Material forks

- D1 (#632) How to get sharp full-width heroes. O1 cap hero slot at source width in the design constraint, emit an honest `sizes`. Breaks full-bleed design intent, fixes sharpness at 1x, still soft at 2x above 800px slots. O2 wider sources: raise `MAX_LONGEST_SIDE` and generator `SIZE`. Needs proof the generator supports a wider size (low confidence today), raises generation cost and page weight, touches every doc citing 1600. O3 honest `sizes` only: fixes page weight, not sharpness. Pick O1+O3 now, O2 only if the charting proof shows a supported size of 2048px or more. Reason: O1 removes the class with no API or cost risk. Full-bleed above 1600 CSS px is the only loss, and it currently renders soft anyway.
- D2 (#648) Field shape. O1 one boolean in analytics-config-v1, additive and optional. O2 per-signal list: unusable under an accept/reject banner, invites invalid combinations. O3 derive from privacy-record purposes: the purposes field does not exist either (the record holds regions only), so O3 adds a field in a second contract plus cross-skill plumbing for the same fact. Pick O1, additive on v1 (`apply-config.md:115` validates the `$schema` string only, extra keys pass). Reject a v2 bump: it rewrites every existing config for one optional key. The field must also trigger the `csp_contributions` reminder for ad hosts, which the schema already supports (`config-schema.yaml:162`) but nothing prompts.
- D3 (#679) What to store. O1 whole raw PSI response: about 780 KB per page per strategy against 86 KB total for 27 URLs today. Reject. O2 named diagnostics only (`lcp-breakdown-insight`, `lcp-discovery-insight`, `layout-shifts`, `cls-culprits-insight` details, about 3 to 6 KB per slot), absent audit stored as missing, never an error. O3 diagnostics only for poor pages: duplicates band thresholds in the collector. Reject. Pick O2.
- D4 (#681) Writer shape. O1 generate fixed cache blocks inside `renderHeaders` only: every site gets caching, but R1 survives and `/images` TTL is a site decision the writer cannot make. O2 marked region plus generated default: writer owns a region holding the `/*` security block and a generated `/_assets/* → public, max-age=31536000, immutable` block, foreign lines preserved, freshness scoped to the region. O3 config knob per site: new schema surface for a value that is derivable from the build (hashed dir is pinned in the template). Pick O2. Generate only the hashed-assets rule. `/images/*` is filename-stable, so its TTL is a staleness tradeoff for the site to state as a foreign line. HTML keeps the Cloudflare default by emitting no `/*` Cache-Control.
- D5 (#682) Check shape. O1 two new YAML rule families: consistent with the file, duplicates host and property plumbing per family. O2 one value-shape pass in the extract script emitting `foreign-url-host` and `placeholder-value` flags. Pick O2. Bound it: host check only on identity and URL properties of business entities (`url`, `@id`/`identifier`, `logo`, BreadcrumbList `item`), compared at eTLD+1 level. Placeholder check only on URL, email, telephone and `sameAs` properties. Severity stays warning/review-needed per `spider-findings-triage.md:164-165`.

## 5. Pitfalls over the work's lifetime

- P1 Lighthouse renames the `*-insight` family again (it already renamed once). Removed by D3's absent-as-missing rule and by proofing against the recorded fixture on the property, not on literal audit ids (lock 4a). Confidence on current ids: high at Lighthouse 13.5.0, medium long-term.
- P2 Frozen renderers pin old satellite sites. A #632 fix ships in a new renderer version. Live 1.17.3 sites stay soft until re-rendered. No leaf should promise live-site changes (hard limit: no client writes).
- P3 Cloudflare joins duplicate Cache-Control directives silently (docs, 2026-11-18). Removed by reserving `Cache-Control` under `/*` in A1.
- P4 `immutable` on a non-hashed path strands stale content in browsers for a year with no purge path. Removed by D4 generating the rule only for the pinned hashed dir.
- P5 `_headers` does not apply to Worker-generated responses (Cloudflare docs). EmDash already sets Cache-Control in middleware (`pattern-emdash-middleware.ts:21-35`). The media worker copies asset headers through `env.ASSETS.fetch` (medium confidence). The #681 leaf must state it covers static-asset responses only.
- P6 Granting ad signals where the privacy text does not ask for advertising consent is a legal overgrant. The field is opt-in and defaults off, so existing configs are unchanged. The verifier's update-block gap (section 1, #648) must close in the same leaf or the new grant path ships unverified.
- P7 Schema-flag false positives: `sameAs`, `parentOrganization`, branch domains and `@context` are legitimately foreign. Removed by D5's property bounds and warning severity. A suppression path is still an open question (Q4).
- P8 csp-authority spine stage 5 records byte-equal `_headers` dry-runs. A render change may need those fixtures re-recorded. The #681 leaf brief must name this.
- P9 Old sites under lock 5a: existing `public/_headers` files have no region markers. The first region-aware run must adopt the file (treat current content as foreign, insert the region) instead of failing or overwriting. Same adoption question `redirect-region` already answered for `_redirects`. Reuse its answer.
- P10 Satellites may ship no `_headers` at all (zero references in the satellite build chain, low confidence). If true, they get neither caching nor security headers. That is bigger than #681 and must not silently enter its leaf (Q5).

## 6. Proposed split (lock 7a)

Five leaves, one per mechanism. No hard dependency between any two.

- L1 hero-width-contract (#632, M1). Outcome: a rendered satellite home page whose hero slot exceeds the largest srcset candidate cannot be produced by the design-plus-render path, and `sizes` states the real slot. Proof: fixture render with a wide design, one good case passing and one broken case caught (lock 4a).
- L2 ad-signal-consent (#648, M2). Outcome: a config with the new field on produces accept grants of all four signals, a config without it is byte-identical to today, and the verifier checks update blocks against the declared field. Includes deleting the four grant-block copies (A2).
- L3 pagespeed-diagnostics (#679, M3). Outcome: `pagespeed.json` from the recorded PSI fixture carries the LCP element and phase breakdown, and a pagespeed finding can name the element. Proof uses the in-tree recorded response (Needs N3, no API key).
- L4 headers-cache-region (#681, M4). Outcome: a built static site serves `/_assets/*` with `max-age=31536000, immutable` from generated `_headers`, a hand-added foreign block survives a rebuild, and HTML keeps `max-age=0`. Follows the `redirect-region` precedent, now in merge phase, so its shape is available to copy. No file collision with it.
- L5 schema-value-shapes (#682, M5). Outcome: the synthetic seed conditions produce two classified findings in `findings.json`, and a clean saved crawl export produces none (Needs N4).

Soft sequencing only: L3 and L5 both touch `spider-findings-ingest.md` and `spider-findings-triage.md`, so run them in sequence or expect a small merge conflict. No open leaf touches `write-policy.ts`, the analytics config, pagespeed collect or `extract-schema-values.ts` (`akrogon status`, 2026-11-18).

Charting proofs a leaf brief would need:

- L1/O2 only: whether `gpt-image-2.5-flare-2026-09-08` supports a size wider than 1536px. Docs first. One test generation is a paid call and needs a grant row. Not needed if D1 picks O1+O3.
- L4: Workers static assets honouring `_headers` Cache-Control is proven twice already (Cloudflare docs above, and the seed operator's live hand-edit picked up by production). No further proof needed.
- L3: audit shapes proven by the in-tree recorded response. L5: proven by the synthetic run in section 1. Neither needs an outside call.
- Q5 needs one read-only inspection of a satellite `dist/` before anyone scopes it.

## 7. Practitioner questions and surprises

- Q1 Is a full-bleed hero wider than 1600 CSS px a design requirement, or did two of five home pages get it by accident? D1 depends on the answer.
- Q2 What staleness window is acceptable for filename-stable `/images/*` per site? The seed operator picked 7 days by hand. Nobody owns that number today.
- Q3 How many live sites actually run ad tags? If the answer is one client, D2's boolean is right-sized. If it is most ecommerce sites, the CSP-contribution prompt matters as much as the field.
- Q4 When a client marks foreign-host schema intentional (as in #682), where is that recorded so the finding does not refire every audit? Without an answer, L5 creates permanent noise on that site.
- Q5 Do satellite sites ship a `_headers` file at all (P10)?

Surprises, in order of value:

1. The consent verifier does not check update blocks, so #648's "always denied" invariant is enforced only where it does not take effect.
2. `Cache-Control` can be injected under `/*` today through analytics `security.headers`, silently long-caching HTML. This hazard exists with or without #681's fix.
3. `largest-contentful-paint-element`, the audit #679 asks to store, no longer exists in Lighthouse 13.5.0.
4. The 1600px photo cap is enforced in code and absent from the text that asks the operator for photos.
5. `redirect-region`, already in merge, is the same defect as #681 in a sibling file and chose the region shape. L4 is a copy of a decided pattern, not a new design.

## Bottom line

All five seeds are real at head and none needs a new gate except #682. The intake is five independent point defects sharing two shapes, so five leaves: L1 name the hero width in the contract, L2 add one additive consent field and delete four copies, L3 stop discarding PSI diagnostics, L4 region-scope the `_headers` writer and generate the hashed-assets cache rule, L5 add one bounded value-shape pass. The one decision that changes scope is D1/Q1: whether full-bleed heroes above the source cap are a requirement worth a paid generator proof.
