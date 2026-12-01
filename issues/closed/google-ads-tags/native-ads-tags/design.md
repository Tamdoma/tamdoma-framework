# Design: native-ads-tags

## Binding decisions, verbatim

### Seed decision #948 (forks/seed-decision-948.md `## Taken`, copied whole)

#### Taken

#### Operator decision (Ivan Juras, 2026-11-30)

- Native Google Ads conversion tags (awct with AW conversion ID + labels, Conversion Linker) are not built now: no client has supplied an AW ID and labels to prove them.
- The canonical method for landing pages is GA4 key events `generate_lead` and `phone_call` imported into Google Ads through a GA4-Ads link, recorded as `google_ads: {method: ga4_import | none, customer_id, source}` in `google-analytics.yaml` and verified by a `googleAdsLinks` readback (`ADS_LINK_MISSING`).
- Build native Ads tags when a client supplies an AW ID and conversion labels.

Done when: a client-supplied AW ID and labels can be configured, published and proven by readback through arch-create-analytics-config.

seed decision from Tamdoma/tamdoma-framework#948, taken at import on 2026-11-30, not asked, decided by ivanjuras

Correction 2026-11-30T15:15Z, operator in the door (t1xr), verbatim: "forget abour that now, we're focusing only on he actual issue. use the 00000000 one." Context: A offered (2) "Build now and prove it with a fake ID in a throwaway GTM workspace that gets deleted afterward." The operator's correction supersedes "not built now" and "Build native Ads tags when a client supplies an AW ID and conversion labels": native tags are built now and the Done when is proven with the placeholder AW ID `AW-000000000` and placeholder labels on a throwaway GTM target, not a client-supplied ID. Earlier text kept above.

### Signposts (forks/signposts.md, A's picks under Full autopilot)

#### Taken

A's picks under Full autopilot (operator door message 2026-11-30), not operator words. Values used where the session's signposts are silent: simplicity, function over form, removing over adding, systems thinking, speed and price.

- 1a. The lock's Done when says "proven by readback through arch-create-analytics-config", which the skill's GTM readback already does; 1b adds a developer token and a sixth OAuth scope (`google-oauth.md` lists five, none for Ads). Rejected 1b (new credential, no lock need), 1c (browser proof belongs to dev-build-astro, outside the lock). Consultants: B 1a, C 1a (C would take a browser proof only if dev-build-astro were in scope).
- 2a. The lock says native tags "are not built now" and "Build native Ads tags when a client supplies an AW ID and conversion labels". Rejected 2b (builds now against plain words), 2c (operator's account is not a client and the lock names a client). Consultants: B 2a, C its A (hold until a client ID and the `ga4_import` base land).
- 3a. Both methods would report the same two key events to Ads twice. Rejected 3b. Consultants: B 3a, C 3a.
- 4a. `ga4_import` already requires `advertising: on` in the working tree; native adds no new consent case. Rejected 4b (reopens the consent rule the seed flags as open, for no client need). Consultants: B 4a, C 4a.
- 5a. These are the two key events the lock names. Rejected 5b (a map no client has asked for; removing over adding). Dissent: C picked 5b to avoid hard-coding two events.
- 6a. The lock names awct and Conversion Linker only; Conversion Linker's first-party cookie covers web attribution. Rejected 6b (form-layer change no lock asks for), 6c (sends personal data). Consultants: B 6a, C 6a.
- 7a. The `google_ads` record is required only there. Rejected 7b. Consultants: B 7a, C 7a.

Account: the session builds only what the lock and a client's real IDs prove, inside arch-create-analytics-config and the landing blueprint, and gives up Ads API readback, browser proof, click-ID capture and a free label map.

#### Corrections

- 2026-11-30T15:15Z operator correction (forks/seed-decision-948.md `## Taken` correction): pick 2a is superseded. The native-tags leaf is built now and proven with placeholder `AW-000000000` on a throwaway GTM target. N1 supplied by the operator's words (placeholder ID; labels are placeholders A writes). N3 dropped: nothing goes live on a client site. N2 narrowed: a throwaway GTM target only, deleted after the proof; the operator approved the throwaway route, and which GTM account holds the disposable container is still to be named (N2 stays pending for that one field). N4 unchanged.
- 2026-11-30T15:21:55Z late find (google-ads-tags, forks/native-shape.md Findings): N5 late: the proof target. The apply needs a GTM container plus a GA4 property with a web stream (`resolveTargets`) and writes key events `generate_lead` and `phone_call`; the token holds no `tagmanager.delete.containers` scope, so it cannot delete a container it creates. Needed from the operator: the GTM account and GA4 account to use, and either (a) one kept test container and test GA4 property with a web stream, reused for proofs, no site traffic (retention agreement: owner, purpose, no removal date), or (b) disposable ones the skill creates, with the operator deleting the container by hand after the proof. Covers the charting probes (awct/gclidw stored shape, conversionId form) and the leaf's publish and readback. Notice: /home/ivan/.config/herdr-app-sessions/infra/akrogon-notices/framework.notice.0486ef74-066a-4326-ac7d-a013caa69ddb.json. N2 is folded into N5.
- 2026-11-30T15:40Z operator, verbatim: "1. This is already tested on the buffalo-exterminators consumer repo if we take out the google ads part? You can create a test container and whatever you need but you need to remove it after you're done, ok? I just put the Google API keys into the .env file for you to use.  | 2 I just ran gacp |"
  - N4 supplied: commit 32ad6d738d "add issues" on origin/main; `git grep -c ga4_import origin/main -- .claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts` → 5; working tree clean.
  - N5 partly supplied: route (b) disposable, created by the door or leaf and removed by it. Read-only probe 2026-11-30 (capture direct/capture-probe-access-4ffb40e6-*): granted scopes tagmanager.edit.containers, tagmanager.edit.containerversions, tagmanager.publish, analytics.edit, webmasters; no tagmanager.delete.containers, so the token cannot delete a container it creates. GA4 property delete is covered by analytics.edit. Still pending: either the refresh token re-minted with https://www.googleapis.com/auth/tagmanager.delete.containers added, or the operator as the container's cleanup identity.
- 2026-11-30 operator, verbatim: "o1, but you need to tell me exactly what to do step by step." then "ok, done".
  - N5 supplied: refresh token re-minted through the OAuth Playground with the six scopes. Read-only probe (direct/check-probe-access-rescope-1796062307507-3772049.log) lists tagmanager.delete.containers beside the five earlier scopes. Disposable target: a container and a GA4 property named `tamdoma-test-948` in the Buffalo Exterminators GTM account (6383100460) and GA4 account (accounts/299277416), A's pick, created and deleted by the door.

Exclusion: the signposts `## Needs` rows N1-N4 are supplied, folded or dropped per the corrections above; N5 is supplied (delete scope granted, 2026-11-30). Pick 2a is superseded by the seed correction and does not bind this leaf.

### Native tags shape (forks/native-shape.md, A's picks under Full autopilot)

#### Taken

A's picks under Full autopilot, not operator words. Deciding values: the lock with its 2026-11-30 correction, signposts 3a/5a/6a/7a, and where silent removing over adding and simplicity.

- Q1 (a): a new step in `generate-desired-state.md` from kit templates (`awct`, `gclidw`), values read from the `google_ads` record; each awct takes `firingTriggerId` from the `gaawe` tag whose event equals its label's event, never by goal index. Rejected (b) shared mapping serves every blueprint against 7a; (c) hides tags from the desired state. (A,B,C)
- Q2 (a): the existing `all_pages` pageview trigger. Google names All Pages and both conversions fire later. Each awct sends only `conversionId` and `conversionLabel`; any other parameter key is sent only where the charting probe shows GTM stores it as sent (C's `DEFAULT_VALUES` hazard). Rejected (b): an extra trigger and the goal-index shift for no ordering gain. Dissent: C kept (b).
- Q3 (b): Google's `## Google Ads` table, emitted only for `method: native_tags`, `script-src-elem` written as `script-src` (schema enum): script-src www.googleadservices.com, www.google.com; img-src and connect-src www.googleadservices.com, googleads.g.doubleclick.net, pagead2.googlesyndication.com, www.google.com; connect-src also ad.doubleclick.net. No `www.google.<TLD>` entries (US landing pages; no wildcards). Rejected (a): misses the pings. (A,B,C; C accepted ad.doubleclick.net in rebuttal)
- Q4 (b): one check in `apply-gtm-api.ts` before any write, comparing the import file's awct and gclidw tags with the record `readGoogleAds` parsed, halt on mismatch; helper may live in `gtm-import-rules.js`. Cost: on the declined arm the native import file is not value-checked, reported unverified as `ga4_import` already is. Rejected (a): the verifier never reads the record (B,C); (c): a metadata copy makes an agent-written copy the reference (B R4). Dissent: C kept (c).
- Q5 narrow (b): halt only on a foreign unpaused awct carrying the same conversion ID and label (constants resolved; non-constant variables count as no match). Foreign gclidw ignored: two linkers count nothing twice (B R6). Rejected (a): the blueprint lets an existing container be kept, so a hand-made tag for the same action double-counts (B,C). Dissent: C would also halt on foreign gclidw.
- Q6 (a): halt naming the missing event and remedy. Both labels stay required (5a), so a landing page with no phone link cannot use native (B X4, accepted as the cost of 5a). (A,B,C)
- Q7: fix in this leaf: `declined-import.md` Step 2 reads the record from the fixed integrations path on both arms (null when absent), Step 4 names the new generator step, Step 6 gains a native arm. (A,B,C)
- Q8: one leaf. (A,B,C)
- Not asked, A's: no `google_ads.method` copy in analytics-config (B R7); the record's `conversion_id` keeps `AW-<digits>` and the import writes the form the charting probe shows GTM stores.

### Ads Google tag (forks/ads-google-tag.md, A's pick under Full autopilot)

#### Taken

A's pick under Full autopilot, not operator words. Deciding values: removing over adding (nothing the skill causes is left unowned), the existing GA4 `dest_ga` precedent (`_shared/subroutines/mapping/goal-to-gtm.md` Step 1b), probes P7-P10.

- (b) Own it. The native generator step emits one skill-signed `Google Ads - Config` tag, type `dest_aw`, `destinationId` = the record's `AW-<digits>`, on the existing `all_pages` pageview trigger (P7). (A,B,C; C's Init trigger dropped by P7)
- Create order: the apply posts config tags (`dest_ga`, `dest_aw`) before any awct, by explicit order in `build`, not name sorting; the Q4 pre-write check requires exactly one `dest_aw` carrying the record's ID in the import file (P9). (A,B,C)
- One config-tag rule for the AW ID, used by both the halt and the readback: unpaused tags whose type is in `CONFIG_TAG_LABEL` with `dest_aw` added and whose `configTagId` (reading `destinationId` for `dest_aw`) equals the record's `AW-<digits>`. `DUPLICATE_GOOGLE_TAG` halts on a foreign one before any write, naming the AW ID, remedy "remove it in Tag Manager" (P10); `contentDiff` wants exactly one, beside the existing count keyed on the measurement ID. A foreign config tag for another AW ID is ignored. No new halt code. (A,B,C; count type set from B D2 and C)
- gclidw stays (lock, signpost 6a), though Google says a page-wide destination tag makes it unnecessary (B X1).
- The leaf's live proof records the created container path before any other write and verifies 404 after (interrupted run).
- Declined arm: the import file holds the owned `dest_aw` first, so it does not depend on what the console adds on manual import (unproven, B X2). `tags_created` lists it through the existing own-resource listing (B X3).
- Rejected (a): leaves an Ads Google tag loading on every page after a switch to `ga4_import` or `none` or an ID change, outside every file, check and readback (A,B,C). Rejected (c) adopt or delete the auto-added tag: a write the client lacks, and the skill never changes unsigned resources (A,B,C).

Probe settlements (forks/native-shape.md and ads-google-tag.md `Charting proofs`, P1-P11): the native-shape Q2 line "each awct sends only `conversionId` and `conversionLabel`" is what GTM stores (P2). The Not-asked line's stored `conversion_id` form is settled by P1: the record keeps `AW-<digits>`, `dest_aw` takes it as is, and `awct` takes the digits. The Conversion Linker carries `parameter: []` and is named `Google Ads - Conversion Linker`, because `verify-gtm-import.js` `validateTagShape` requires a `parameter` array and `warnOnNames` wants the `<Group> - <name>` shape; P3 sent no `parameter` key, so criterion 1 is the first live proof of the empty array. (B,C)

### Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here:

- Criteria 3, 4, 5 and 6 and the script half of 7 are proven by the skill's own bun tests at the real boundary each rule lives in: the `googleAdsSchema` parse, `build`'s pre-write checks against a stub `GoogleClient`, `contentDiff` on a stored-version fixture, and the existing contract tests in `.claude/hooks/tests/analytics-config-contracts.test.ts` reading `security-hints.md` for the gated step and its fixed origins (fixed references with one right answer). They run under the blocking `checks` command `bun run framework:verify:cheap` (`test:analytics-config` and the hooks contract tests). New behavior shows one deliberate break turning its test red. (B,C)
- `generate-desired-state.md`, `security-hints.md`, `load-handoff.md`, `analyze-requirements.md` and the blueprint text are model-followed instructions with no script builder. The reviewing seat reads them (criteria 3's prose halts, 7 and 8), and criterion 1's run shows the planning step's output passes the Q4 pre-write check and the CSP contributions hold the gated origins. (B,C)
- Criteria 1 and 2 are a real outside call: no smaller test proves that GTM accepts the shapes on a never-published container, compiles, adds no tag of its own, reads back equal and replaces own resources on a changed input. The run uses the existing `apply-gtm-api.ts` and the shared Google client, no new machinery. It is one sequential session because both criteria act on the one disposable container (the shared resource). The implementation report records each run's `outputs.json`, the live-version tag lists and the absence reads. (B)
- Stub GTM responses in tests are copied from the recorded probe output (check logs under `issues/chart/google-ads-tags/direct/`), not hand-invented.
- No model choice is under test. No secret leaves `.env`: runs read the three `GOOGLE_OAUTH_*` names through the shared client and print public IDs only.
- Writer and checker share one rule: the AW config-tag rule is one function used by both the pre-write halt and `contentDiff`; the record-to-tag rule is one function in the Q4 pre-write check, and the planning step's text states it. (B)

## Leaf architecture

Owned surfaces (all under `.claude/skills/arch-create-analytics-config/` unless named):

- `scripts/apply-gtm-api.ts`: `googleAdsSchema` gains the `native_tags` variant; `GoogleAdsOutput` gains `{method: "native_tags", conversion_id, labels}`; `build` posts config tags first, extends the duplicate block with the AW rule and adds the Q4 and Q5 pre-write halts; `contentDiff` adds the AW config-tag count; `CONFIG_TAG_LABEL` gains `dest_aw`.
- `scripts/gtm-import-rules.js`: `configTagId` reads `destinationId` for `dest_aw`.
- `kit/gtm-templates/`: templates for `dest_aw`, `awct` and `gclidw`. `kit/contracts.md` `### CSP Contributions`: the gated Ads origins. (B)
- `subroutines/prep/load-handoff.md` Step 6b and its halt row: accept `native_tags` with its fields. (B,C)
- `subroutines/prep/analyze-requirements.md` Step 6: `ADS_CONSENT_MISSING` and `INVALID_CONFIG` for `native_tags`. (B,C)
- `subroutines/planning/generate-desired-state.md`: the new native step, the stated Q4 rule and the Q6 halt.
- `subroutines/output/security-hints.md`: `google_ads` input, the gated Ads CSP step and its provider evidence line.
- `subroutines/apply/declined-import.md` Steps 2, 4 and 6; `subroutines/apply/execute-run.md`: the native `outputs.json` shape and new halts. (B,C)
- `SKILL.md`: only where its route lines must pass `google_ads` to the planning and CSP steps. (C)
- `test/` and `.claude/hooks/tests/analytics-config-contracts.test.ts`: the tests named under Standing design. (C)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: Phase 1 step 6, the halts in its analytics phase and the `google_ads` lines name `native_tags`.
- `.claude/skills/_shared/subroutines/connectors/setup/google-oauth.md`: the `google_ads` example and troubleshooting rows name `native_tags` and its halts.

Interfaces:

- Record: `google_ads: {method: native_tags, conversion_id: "AW-<digits>", labels: {generate_lead: <nonblank>, phone_call: <nonblank>}, source: <nonblank>}`.
- Tags: `Google Ads - Config` (`dest_aw`, parameter `destinationId` template `AW-<digits>`, trigger `all_pages`); `Google Ads - <event>` (`awct`, parameters `conversionId` template `<digits>` and `conversionLabel` template `<label>`, trigger of the `gaawe` tag for `<event>`); `Google Ads - Conversion Linker` (`gclidw`, `parameter: []`, trigger `all_pages`). All carry the skill's `notes` signature through the existing `toApiResource`. (B,C)

State changes and their consumers:

- A new config-tag type: `contentDiff`'s existing count filters `CONFIG_TAG_LABEL` by `configTagId === measurementId`, so a `dest_aw` never matches a `G-` ID. `verify-gtm-import.js` `validateMeasurement` rejects only `gaawc` and `googtag`, so a `dest_aw` passes it. Open for the plan: confirm no other reader of `CONFIG_TAG_LABEL` or `configTagId` assumes a GA4 ID.
- Create order: `build` posts tags whose type is in `CONFIG_TAG_LABEL` first, then the rest in file order; the import file's order is not relied on. `serialize-gtm-import.js` sorts by name, which also puts `Google Ads - Config` before `Google Ads - Conversion Linker` and the `awct` tags in the declined import file; whether the console adds a `dest_aw` on manual import stays unproven. (B,C)
- `readback-only` and `published-existing` runs skip `build`; they rely on `contentDiff`'s AW count (C rebuttal).
- Own-resource replacement (`own` in `build`) deletes every signed resource before re-creating, so a method switch or ID change leaves no Ads tag. The changed-label rerun in criterion 2 exercises it. (B,C)
- Consent: `native_tags` does not set `ad_tags`. `advertising: on` already sets `consent.ad_signals` and deny-first (`analyze-requirements.md` Steps 0c and 2); Step 6 adds the `native_tags` halts. (B,C)
- First publish on a never-published container (`versions:live` 404): the apply's own path is product code covered by the stub in `test/apply-gtm-api.test.ts`; GTM's side (publish on a fresh container) is reached by P4; criterion 1 is its first live run through `apply-gtm-api.ts`. (B D7)

Exclusions: Google Ads API readback, browser proof, click-ID capture, enhanced conversions, a free label map (signposts 1a, 5a, 6a); other blueprints (7a); dev-build-astro's CSP consumer, which already reads the contributions file.
