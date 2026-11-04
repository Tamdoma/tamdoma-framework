# Brief W1.U1 — catalog + contract (leaf about-identity-title)

Worktree: `/home/ivan/.akrogon/worktrees/framework/about-identity-title-u1`
(run `bun install --frozen-lockfile --backend=copyfile` there before tests).

## 1. Goal

Land the product side of plan decisions D1, D2, D3, D6: `about_title`
exists on `EditorialIdentity` (persona schema `1.1.0`, optional), the
committed catalog of 20 records gains one hand-written title each, the
catalog check refuses duplicates and formulas, `generate-sitemap` sets the
about page's `display_title` from it with `titleize(slug)` fallback, and
`prepare-briefs` projects the five writer-facing identity fields
explicitly. Tests for this behavior already exist on the lane and are
already red at the recorded red runs; make them green without editing
them.

## 2. Numbered acceptance criteria

1. Every record in
   `.claude/skills/arch-define-entity/data/editorial-identities.json`
   carries a non-empty `about_title` string, hand-written to its
   `topic_focus`/`research_method`/`voice` (the about title names what
   the business's about page explains — e.g. "Who We Are And How We
   Work" style, plain human titles; never the banned formulas).
2. `assertAboutTitleCatalog` throws code `about_title_catalog_invalid`
   on a normalized duplicate or a normalized hit on `about`, `about us`,
   `our story`, or `about <one-or-more-words>` (normalization:
   lowercase, trim, collapse whitespace to single spaces, drop
   punctuation so `About Us!` == `about   us`); the committed 20 pass.
3. `persona.schema.json` `editorial_identity` gains optional
   `about_title` (`{ "type": "string", "minLength": 1, "pattern": "\\S" }`);
   `_schema_version` and `required` are unchanged.
4. `generate-sitemap` about pages get `display_title =
   persona.editorial_identity?.about_title ?? titleize(slug)`; all other
   kinds are unchanged.
5. `prepare-briefs` emits `editorial_identity` as exactly the five
   fields `{ identity_id, site_reason, topic_focus, research_method,
   voice }`; `about_title` never appears inside a brief's
   `editorial_identity`.

## 3. Read-first list

- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` —
  `EditorialIdentity` (:34), `halt` (:223, throws `Error(JSON.stringify({code,message,context}))`),
  `validateHandoff` (:246, validates `identity_blacklist` against the
  pool so it already reads the catalog file), `generatePersona` (:420),
  `identitySeed` construction (:427-435), `selectEditorialIdentity` (:495).
- `.claude/skills/arch-define-entity/data/editorial-identities.json` —
  20 records; write titles to each record's topic/method/voice.
- `.claude/skills/arch-define-entity/data/persona.schema.json` —
  `editorial_identity` object, `additionalProperties:false`.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
  — `PersonaRef` (:26), `loadPersona` (:296), `seedDigest` (:220 — do
  NOT widen; it hashes `persona_id|niche|geo|seed` only and must stay),
  about `display_title` branch (~:665, `titleize(rawSlug)` end of the
  ternary chain).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` —
  `editorial_identity` verbatim inject ~:950; replace with an explicit
  5-field literal.
- `.claude/skills/write-satellite-content/data/page-brief.schema.json` —
  `editorial_identity` is `additionalProperties:false`; confirms the
  projection is mandatory (context only, no edit).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Chunks that must land first: none — this is wave 1, serial prerequisite.

Paths this unit owns:

- `.claude/skills/arch-define-entity/data/editorial-identities.json`
- `.claude/skills/arch-define-entity/data/persona.schema.json`
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts`
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`

Interfaces to produce (already committed tests import exactly these):

```ts
// generate-persona.ts
export interface EditorialIdentity {
  identity_id: string;
  site_reason: string;
  topic_focus: string;
  research_method: string;
  voice: string;
  about_title?: string;
}
export function normalizeAboutTitle(title: string): string
export function assertAboutTitleCatalog(records: EditorialIdentity[]): void
export function identityDrawSeed(inputs: Pick<HandoffInputs,'niche'|'geography'|'site_type'|'seed'|'identity_blacklist'>): string
```

- `identityDrawSeed` extracts the inline sha256 at :427-435
  (`niche|geography|site_type|seed|canonicalIdentityBlacklist`) so wave
  2's preview shares it; `generatePersona` keeps identical semantics.
- Call `assertAboutTitleCatalog` in `generatePersona` and in
  `validateHandoff` where the pool file is read (or a small shared
  caller both use — smallest correct diff wins).
- `halt('about_title_catalog_invalid', <message naming the colliding
  identity_ids or the formula>, { ... })` — the test parses
  `JSON.parse(error.message).code` and asserts the message contains the
  offending `identity_id`s.

```ts
// generate-sitemap.ts
export type PersonaRef = Pick<Persona, 'persona_id' | 'brand_archetype'> & {
  editorial_identity?: Pick<Persona['editorial_identity'], 'about_title'>;
};
```

- `loadPersona` passes `editorial_identity` through when present (raw
  JSON read already exists; keep INVALID_PERSONA checks unchanged).
- About `display_title`: `persona.editorial_identity?.about_title ??
  titleize(rawSlug)` at the about branch only; `contact` and
  `thank_you` keep today's paths.
- `prepare-briefs.ts`: replace the verbatim spread/inject with the
  explicit five-field object literal.

Shared test resource: none. Consumed output: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — the planned tests on the lane are the
  contract; a planned test that looks wrong or stays red after correct
  code returns a mismatch, never a test fix. Exception: none.
- Do NOT put `about_title` into `persona_id`, `personaDrawSeed`,
  `seedDigest`, or any draw seed — `selection_ids_pinned_across_rewrite`
  semantics forbid it. Exception: none.
- Do NOT retitle `contact` or `thank_you` — plan D11 scopes the retitle
  to `about` only. Exception: none.
- Do NOT bump `_schema_version` — K4 requires `1.1.0` so kept personas
  validate. Exception: none.
- Do NOT copy `about_title` into the brief's `editorial_identity` — K2;
  it reaches writers only inside the about brief's `title`. Exception:
  none.
- Do NOT change `Persona._schema_version`, other persona fields, or
  `selectEditorialIdentity` ordering. Exception: none.
- Return a mismatch (named requirement + evidence + smallest brief
  correction) instead of changing scope or an interface; the exception
  is a revised brief from A.

Restated: no test edits, no seed changes, `about`-only retitle, no
version bump, projection only — return a mismatch rather than widening.

## 6. Ordered steps

1. Add `about_title` to `EditorialIdentity` and `persona.schema.json`
   (criteria 1,3). Write all 20 `about_title` values into the catalog
   now (criterion 1): one per record, specific, human, distinct after
   normalization, none matching the banned formulas.
2. Add `normalizeAboutTitle` + `assertAboutTitleCatalog` + call sites;
   extract `identityDrawSeed` (criterion 2). Run
   `about-title-catalog.test.ts` — expect green.
3. Widen `PersonaRef`, `loadPersona`, about `display_title` branch
   (criterion 4). Run `acceptance.test.ts` and `link-allocator.test.ts`.
4. Project `editorial_identity` in `prepare-briefs.ts` (criterion 5).
   Run `prepare-briefs.test.ts` filtered to about_title, then the whole
   file (the earlier `toEqual(record)` case now asserts the projected
   record — it must pass).
5. Commit only the five owned product files.

Advisory size: 5 files, about 25 turns.

## 7. Commands

Targeted tests (all inside the worker worktree):

- `akrogon run-check --name catalog -- bun test ./.claude/skills/arch-define-entity/test/about-title-catalog.test.ts`
- `akrogon run-check --name anatomy -- bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts`
- `akrogon run-check --name allocator -- bun test ./.claude/skills/arch-plan-satellite-network/test/link-allocator.test.ts`
- `akrogon run-check --name briefs -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name select-identity -- bun test ./.claude/skills/arch-define-entity/test/select-identity.test.ts`

Cite each printed `check <name>: <exit> <path>` line in the report.
Do NOT run `akrogon verify` or the full changed-tests command — A owns those.

## 8. Done-when, evidence and report

- All five commands exit 0.
- `git log` shows one commit touching only the five owned files, on the
  worktree's detached HEAD; return the commit id.
- Commit message: `feat(about-identity-title): catalog about_title,
  catalog check, sitemap and brief projection` (or similar); no
  Test-Change trailer needed (no test files changed).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
