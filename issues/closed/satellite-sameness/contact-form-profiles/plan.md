# Plan: contact-form-profiles

The plan draws a per-site `contact_pair.field_profile` into the sitemap and brief, but the package contract still hard-codes `CONTACT_FIELDS = ['name','email','message']` (`site-design.ts:86`), so every site's form shares one fingerprint. This leaf makes the drawn profile the contract the shared validator checks (field names + `required` state), grows the catalog to 16 profiles with distinct field-name sets, keys the draw on profile instead of profile:layout, feeds the designer its site's profile through the spec, and ships the rule change as renderer 1.13.0 through `freeze-renderer.ts`.

## Decisions

**D1 — Profile-aware validator (criteria 1, 2, 3).** `site-design.ts`: delete `CONTACT_FIELDS` and `SitePackageRuleFacts.contactFields`; `validateSitePackage(packageDir, requiredKinds, contactProfile?)` gains a third param typed `ContactFieldProfile | undefined` (type-only import from `satellite-vocabulary.ts`). `checkContactForm` keeps exactly-one-form and no-action first (criterion 3, unchanged), then per profile field asserts: `present` (`missing field <id>` or `missing or present-but-not-required`), `required` state (`field <id> must carry the required attribute` / `must not carry`), duplicate name (`appears more than once`), and unexpected `[name]` elements not in the profile (`unexpected field <name>`). `contactProfile === undefined` with a contact template pushes `SITE_PACKAGE_CONTACT_FORM` "contact field profile" (unresolvable sitemap pair = invalid package, never silently skipped). Rule text: `the contact template's one form carries exactly the site's drawn contact field profile — every field the profile names, present with the profile's required state, and no other named field — and no action attribute.`

**D2 — Profile from the sitemap at both gates.** `check-site-design.ts`: find the `page_kind === 'contact'` page, read `contact_pair.field_profile`, resolve against `CONTACT_FIELD_PROFILES`, pass the def (or `undefined` → D1 violation). `site-package-render.ts:510` does the same from `loaded.sitemapPages`; failure still halts `SITE_PACKAGE_INVALID` carrying the violation detail (B).

**D3 — Catalog growth, distinct sets (criterion 4).** `satellite-vocabulary.ts`: 8 new profiles beside the existing 8 (ids/fields unchanged): `split_basic` (first_name req, last_name req, email req — criterion 1's profile), `split_message` (+message req), `split_phone` (+phone opt +message req), `split_callback` (first_name req, last_name req, phone req), `name_only` (name req, message req), `email_only` (email req, message opt), `phone_first` (phone req, email opt, message opt), `full` (name req, company opt, email req, phone opt, subject req, message req). No two share a field-name set; coverage: split/full name, phone/none, required/optional mixes.

**D4 — Profile-keyed draw + replay (criterion 5).** `site-draws.ts`: rename `contactPairKeys`→profile ids; `drawContactPair` filters `available`/`retryPool` by `field_profile` membership in excluded/reserved (not `field_profile:layout`); blacklist adds `field_profile`. Recorded `contact_pair` replay: when the recorded sitemap's contact page carries a pair, use it verbatim instead of drawing — mirrors `contact_slug` replay at :749 and prevents `PLAN_DRIFT` on update cycles once picks move. Fresh draw only when no recorded pair. Export `drawContactPair` for tests. `network-plan.ts` + preview: exhaustion compares `config.sites.length > CONTACT_FIELD_PROFILES.length`, message names "contact field profiles". `SiteDrawResult` gains `contact_pair` (drawn or replayed) so tests can assert the pick even when sitemap generation fails.

**D5 — Designer input (criterion 6).** `design-prep.ts` `writeSpec` emits `contact_profile` = `{field_profile, layout, fields}` resolved from the sitemap contact page (`null` when absent). `SITE_KEYS` gains `contact_profile`. Both subroutine .md rule blocks re-render from `SITE_PACKAGE_RULES` (verbatim check catches drift); "Reading inputs" lists `contact_profile` fields (`id`→`name`, `required`→`required` attribute, `type`→`type` attribute, `label`→label text, `layout` informational).

**D6 — Upgrade pin (criterion 7B/C).** `design-prep.ts:647-654`: `upgradeSiteIds` selects `designedSiteIds` only, pin below `RENDERER_VERSION` (not `PACKAGE_MIN_RENDERER`); the `readPackage`-alone clause is removed — a packaged site with no design unit keeps its pin; a never-built site still needs no record. `PACKAGE_MIN_RENDERER` unchanged.

**D7 — Renderer 1.13.0 (criterion 7).** `RENDERER_VERSION = '1.13.0'` in `render-sites.ts` + `site-dist.ts`; `freeze-renderer.ts` produces `renderers/1.13.0/` (never hand-edited); SKILL.md "New sites use" line + version table; record-expectations re-records only drifted versions (package-mode fixtures whose contact templates changed: 1.12.0, 1.12.1; pooled ≤1.7.3 if substitution moves output) after a first full `test:renderer-expectations` verify shows which fail. Older bundles untouched.

**D8 — Fixture conformance (criterion 8).** `homepage-chain/site-packages/site-1` template → `standard` fields (name req, email req, phone opt, message req); `site-2` → `detailed` (name req, email req, phone opt, subject opt, message req); `site-2-repair` same as site-2. Recorded reason in the commit: fixtures brought to drawn profiles per criterion 8. No audit-evidence re-capture: `input_hashes.design` is the package hash, the chain capture replays recorded tool outputs against current packages, and the capture's own assertions don't bind the form bytes.

## Tests (test commit, red on base)

- `site-design.test.ts`: `MINIMAL` profile const; every `validateSitePackage` call gains third arg; `CONTACT_TEMPLATE` fields gain `required`; contact-rule test rewritten for profile semantics (missing/required-mismatch/extra/duplicate/missing-profile detail assertions); new test `split_basic` form passes under its profile, fails under `minimal` naming `message`; agreement test override moves to `externalAttributes`.
- `check-site-design.test.ts`: C1 red — staged site-2 sitemap `contact_pair` → `split_basic`, split-form template → base fails (missing name/message), green after. C2 red — same site drops `last_name` → detail names `last_name` (base names name/message).
- `site-package-render.test.ts`: C1 build leg — staged site-2 + `split_basic` sitemap + split template: base renders clean (extra fields ignored), must `SITE_PACKAGE_INVALID` after. C2 — `detailed` site missing `subject`: base green → after names `subject`. C3 — rendered contact asserts `required` on name/email/message, absent on phone/subject (red: committed template has no `required`).
- `site-draws-preview.test.ts`: C4 — 16 profiles, unique field-name sets. C5a — 16-site config: every drawn site's `contact_pair.field_profile` distinct (red: base repeats profiles at 8). C5b — one site over the profile count: `run_failures` + planError `CONTACT_PAIRS_EXHAUSTED` naming profile count (red: base message says "contact pairs" and 17 ≤ 32 pairs draws). C5c — update: site-2/3/4 sitemaps mutated so a peer records site-1's would-be profile under another layout; site-1's pick ∉ peers' profiles (red: pair-keyed base collides). Replay — site-1's recorded pair mutated to a different catalog pair pre-preview; drawn pair = recorded (red: base draws the pick, plan halts `PLAN_DRIFT` in the network-plan mirror test).
- `network-plan.test.ts`: replay-mirror — pooled-slug test extended with a mutated recorded `contact_pair` → update run completes and written sitemap keeps the recorded pair (red: `PLAN_DRIFT` halt).
- `design-instructions.test.ts`: `CONTACT_FIELDS` import dropped; drift override → `externalAttributes`/`themeModes`; verbatim test covers the new rule line.
- `design-prep.test.ts`: `SITEMAP_PAGES` contact entry gains `contact_pair`; spec asserts `contact_profile` shape; `unadmitted below-floor package site` → `site_ids: []` (red); new — designed site pinned `1.12.1` listed (red at 1.12.1 `RENDERER_VERSION`, green at 1.13.0).
- `chain-capture-font-gate.test.ts` / other validator callers: signature adaptation only.
- `package-freeze.test.ts`/`renderer-pair-release.test.ts`: `NEW_VERSION`-driven, follow the bump.

## Execution

1. `satellite-vocabulary.ts` D3.
2. `site-design.ts` D1 + `check-site-design.ts`/`site-package-render.ts` D2.
3. `site-draws.ts` + `network-plan.ts` D4.
4. `design-prep.ts` + `check-design-instructions.ts` + both .md files D5, D6.
5. Fixture templates D8 → `test:satellite-fixture-network`, `check-site-design` suite green.
6. `RENDERER_VERSION` bump + `freeze-renderer.ts` D7 → `test:render-satellite`, `test:renderer-expectations`, `design-prep` upgrade tests green.

## Implementation notes (2026-10-28)

- **N1 (refines D3):** `email_only` must be `{email}` alone — `{email, message opt}` shares the field set of `compact` and breaks criterion 4's unique-set rule. `phone_first` keeps `{phone, email, message}` (unique vs `service`: adds `email`); `split_callback` keeps `{first_name, last_name, phone}` (unique vs `callback`: adds `last_name`).
- **N2 (refines D7):** `RENDERER_VERSION` lives only in `render-sites.ts:81` (no twin in `site-dist.ts`; `site-dist.ts` holds its own `PACKAGE_MIN_RENDERER`, unchanged).
- **N3 (wave grouping):** W1 = {U1 `satellite-vocabulary.ts` + `site-draws.ts` + `network-plan.ts` (catalog + profile draw), U2 `design-prep.ts` + `SITE_KEYS` + `RENDERER_VERSION` bump + SKILL.md line (spec/upgrade contract; the bump rides this unit because its upgrade test must read 1.13.0)}; W2 = {U3 `site-design.ts` + `check-site-design.ts` + `site-package-render.ts` + both subroutine `.md`s + the three fixture templates — the rule text, its verbatim copies and D8 conformance land as one diff, and U3's tests consume U1's `split_basic`}; W3 = {U4 `freeze-renderer.ts` + drifted-expectations re-record — the bundle embeds U3's validator and U1's catalog/draw and records over U3's fixtures}.

## Red-on-base evidence

- `check c1-split-profile`: `check-site-design.test.ts` — split-form pass leg exits 1 (`missing field name`/`missing field message` under the old rule); mismatch leg fails on the `last_name` detail assertion.
- `check c1-c2-validator`: `site-design.test.ts` — extra-field (`phone`), required-state and missing-profile violations absent; `split_basic` profile undefined.
- `check c1-c2-build`: `site-package-render.test.ts` — split-profile build leg halts `NETWORK_BUILD_FAILED` with `SITE_PACKAGE_CONTACT_FORM` missing `name`/`message`; required-state mismatch leg builds clean (old rule ignores `required` and extra fields); rendered-form assertions fail (`names` list, `required` attrs).
- `check c4-c5-draw`: `site-draws-preview.test.ts` — catalog holds 8 < 16; 8-site ceiling run reports no `contact_pair` entries; 9-site run shows no `CONTACT_PAIRS_EXHAUSTED`; peer-reservation and replay legs fail on `entry.contact_pair` (field added by the change).
- `check replay-plan`: `network-plan.test.ts` — update run halts `PLAN_DRIFT: site-1: 03-ia/sitemap.json: contact: page entry changed or missing`, the drift the replay prevents.
- `check c6-c7-design`: `design-prep.test.ts` — `contact_profile` spec key undefined; unadmitted package site still selected under the package-floor rule; designed site pinned `1.12.1` not selected while `RENDERER_VERSION` is `1.12.1`.

All other assertions in the touched files stayed green on the base (including the byte-identical plan baseline, verbatim-rules agreement, and the committed-packages save check).

Gaps: none known. Criterion 7's frozen-bundle leg is covered by existing `renderer-pair-release`/`render-pinned-runtime` pins at 1.12.1. The #447 action-attribute disagreement is carried, not fixed.
