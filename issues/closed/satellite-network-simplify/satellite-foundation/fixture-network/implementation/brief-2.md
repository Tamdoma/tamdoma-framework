# Brief 2: producer scripts take PoolPaths, persona_id boundary (plan checklist 3-4)

## 1. Goal

Wire the two real producers to the brief-1 modules: `generate-persona.ts` gains `personaId`,
`assignPersonaCell`, and a required `PoolPaths` input (plan D5, D6); `generate-sitemap.ts` imports the
producer `Persona` type, reads `persona_id`, takes required `PoolPaths`, and exports `requiredPoolCounts`
(plan D4, D5, D6). Depends on brief 1; data files and docs land in brief 3.

## 2. Numbered acceptance criteria

1. Persona: `personaId`, `assignPersonaCell`, `PersonaCell` exported; `pool_paths` required with
   `POOL_PATH_MISSING` naming the absent path; name topics resolve from `pool_paths` (both topic kinds);
   output bytes unchanged for `archetype_pool` inputs.
2. Sitemap: local `Persona` interface deleted, producer type imported, `persona_id` read at the three
   former `persona.id` sites; `pool_paths` required; `QuestionPool` 2.0.0 records read via `.question`;
   `requiredPoolCounts` exported; `geoKey` imported from pool-paths; sitemap bytes identical for
   hvac/Phoenix `partner_business` given an equivalent persona.
3. A persona with renamed `persona_id` fails `INVALID_PERSONA` naming field and path; a `brand_archetype`
   outside the owner list fails `INVALID_PERSONA` naming the value; a nonexistent pool path fails
   `POOL_PATH_MISSING` naming the path.
4. Temp checks show red then green and are deleted; every in-repo caller/handoff author updated to pass
   `pool_paths`; the section 7 changed-test command is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D4-D6 plus Implementation notes: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` (full, 511 lines; formula at 316-323,
  name draw at ~414-445, validation at 211-297).
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (full, 495 lines;
  `Persona` at 32-35, `QuestionPool` at 130-132, `poolPath` at 236-239, `loadPersona` at 254-260,
  `buildPages` pool reads at 357-366, `site_id` at 478).
- Brief-1 modules: `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` and
  `satellite-vocabulary.ts` (the interfaces to satisfy; copy import style from `site-state.ts` usage).
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

Two files: `generate-persona.ts`, `generate-sitemap.ts`, plus in-repo caller/handoff updates found by grep.

Persona:

```ts
import type { PoolPaths, NameTopics } from '../../../../workspaces/seo/satellite-network/lib/pool-paths';
// (verify the relative path from the worker checkout)
export interface VoiceSeed { /* unchanged shape, add export */ }
export type PersonaCell = Pick<Persona, 'persona_id' | 'brand_archetype' | 'temperament'>;
export function personaId(inputs: HandoffInputs, cell: Pick<Persona, 'brand_archetype' | 'temperament'>): string;
export function assignPersonaCell(inputs: HandoffInputs): PersonaCell; // pool-free
```

`HandoffInputs` gains `pool_paths: PoolPaths` (required, no default). `validateHandoff` requires the
object, requires `name_pool_dir` to exist, requires `name_topics_path` to exist when
`name_topics.kind === 'network'`, rejects unknown `kind`; failures halt `POOL_PATH_MISSING` with
`{ path }` (or `invalid_handoff` for a malformed object). `personaId` is the exact lines 316-323 formula
(sha256 of `niche|geography|site_type|seed|brand|temperament`, first 16 hex); `generatePersona` calls it.
`assignPersonaCell` repeats the select path (canonical blacklist, deterministic seed, archetypes.json,
`selectCell`, `personaId`) and returns `{ persona_id, brand_archetype, temperament }`; it takes validated
`HandoffInputs` directly and reads no pool file. `renderBusinessName` keeps stems/descriptors/suffixes
from `pool_paths.name_pool_dir/<archetype>.json`; topics come from that file's `topics` when
`kind === 'archetype_pool'`, else from `readJson<NameTopics>(name_topics_path).topics`.

Sitemap:

```ts
import type { Persona, BrandArchetype } from '../../arch-define-entity/scripts/generate-persona'; // verify path; type-only, no cycle
import { BRAND_ARCHETYPES } from '../../arch-define-entity/scripts/generate-persona'; // value import for the check below
import type { PoolPaths, PoolNeed, QuestionRecord } from '../../../../workspaces/seo/satellite-network/lib/pool-paths';
import { geoKey } from '../../../../workspaces/seo/satellite-network/lib/pool-paths';
export function requiredPoolCounts(input: GenerateInput, persona: Pick<Persona, 'persona_id' | 'brand_archetype'>): PoolNeed[];
```

Delete the local `Persona` interface and local `geoKey`. `loadPersona` requires non-empty `persona_id`
plus `brand_archetype`, and requires `brand_archetype` to be in `BRAND_ARCHETYPES`; failures throw
`INVALID_PERSONA` with `{ persona_path, reason }` naming the missing field or the bad value. `seedDigest`
and the line-478 `site_id` use `persona.persona_id`. `GenerateInput` gains `pool_paths: PoolPaths`
(required); `validateInput` requires every pool path to exist (`POOL_PATH_MISSING` with `{ path }`).
`poolPath()` joins under `pool_paths.slug_pool_dir`; neighborhoods/qa reads use the `pool_paths` files.
`QuestionPool` becomes `{ _schema_version: '2.0.0'; questions: QuestionRecord[] }`; `question_text` comes
from `.question`. `requiredPoolCounts` reuses the same digest/PRNG/mix-tables path as `generateSitemap`
(same helpers, no draw-order change) and returns: one `{ pool: 'slug', page_kind, route_key, count }` per
non-home mix entry with count > 0 (route_key `'default'` or the persona archetype; `provider_review`
emits none); `{ pool: 'neighborhoods', page_kind: 'service_city', route_key: null, count }` when needed;
local_qa `{ pool: 'qa_questions' | 'qa_topics' | 'qa_geo_scopes', page_kind, route_key: null, count }`;
plus `{ pool: 'name_topics', page_kind: null, route_key: null, count: 1 }`. `buildPages` asserts its
per-kind counts equal the `requiredPoolCounts` totals (`INTERNAL_POOL_COUNT_MISMATCH` on drift); the PRNG
consumption order must not change.

Callers: grep for `generateSitemap(`, `generatePersona(`, `runFromCli`, and handoff JSON authors for both
skills (tests, scripts, fixtures); update each to pass `pool_paths: skillPoolPaths(niche, geography)`
(geography object for sitemap; persona handoffs keep the string `geography` and add `pool_paths` built
with the matching city/region). Checked-in test personas in the old `{ id }` shape become producer-shaped
(`persona_id`, no `id`); no fallback adapter is allowed.

## 5. Do-not, reasons and exceptions

- Do not change the PRNG consumption order or any draw. Reason: sitemap/persona bytes must stay identical
  for equivalent inputs. Exception: none.
- Do not add `id` fallbacks or persona adapters. Reason: D4 forbids fixture-only adapters; old fixtures
  are updated to producer shape instead. Exception: none.
- Do not convert data files or edit skill docs. Reason: brief 3 owns them. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: later units
  build on these signatures. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: byte stability, no adapters, later units own their files, later units build on these
signatures, code-only branch, no credentials. Exceptions: a revised brief from B for scope/interface
conflicts; nothing else has an exception.

## 6. Ordered steps

1. Edit `generate-persona.ts` per section 4 (criterion 1).
2. Edit `generate-sitemap.ts` per section 4 (criterion 2).
3. Update in-repo callers, handoff authors, and stale test personas found by grep (criterion 4).
4. Temp checks in `/tmp/` (bun): (a) real persona output passes unmodified into sitemap;
   (b) `requiredPoolCounts(input, assignPersonaCell(inputs))` with bogus pool paths and no files returns
   needs matching a real sitemap's per-kind counts; (c) renamed `persona_id`, bad archetype, and missing
   pool path each fail naming field/value/path; (d) hvac/Phoenix `partner_business` sitemap bytes equal
   pre-change bytes (compare against `git stash` output). Demonstrate red on the pre-change tree via
   `git stash` for (a)-(c), green after, then delete temp files (criteria 1-3).
5. Run the section 7 changed-test command (criterion 4).

Note: between this unit and brief 3, `local_qa` sitemap generation on the old string-array qa file is
broken; that is expected and brief 3 repairs it. Keep a `partner_business` check green throughout.

Advisory size: 2 files plus caller updates, under 16 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: the `/tmp/` bun checks above plus any existing skill test files found by grep that cover these
scripts (run with a `./` prefix). Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold: both producers wired, byte stability shown, all three failure modes naming
their target, callers updated, temp checks deleted, changed-test green. Name any caller that could not be
updated as an unverified criterion.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
