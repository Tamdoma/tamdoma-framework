# Brief 3: vocabulary data consolidation + skill docs (plan checklist 5-6, 10, 16)

## 1. Goal

Consolidate the duplicated vocabulary data onto its owners (plan D11, D10, D5): delete the stale route-key
file, rename slug-pool keys to the persona archetype list, rewrite the voice-seed schema to the producer
shape, convert the hvac qa file to `QuestionPool` 2.0.0, and document the required `pool_paths` inputs.
Depends on brief 2.

## 2. Numbered acceptance criteria

1. `archetype-route-keys.json` is deleted with zero remaining references; every slug-pool file key is
   `default` or one of the 12 owner archetypes, bytes preserved.
2. `voice-seed.schema.json` matches the producer `VoiceSeed` shape; a real persona's `voice_seed`
   validates against it; `persona.schema.json`'s `voice_seed` property agrees.
3. The hvac qa-questions file is `QuestionPool` 2.0.0 with question bytes preserved; `local_qa`
   hvac/Phoenix sitemap generation is green.
4. Both arch `SKILL.md` files document required `pool_paths`; sitemap skill text reads `persona_id`;
   the section 7 changed-test command is green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan D10, D11, D5, checklist 16: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-foundation/fixture-network/plan.md`.
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts` lines 12-25 (`BRAND_ARCHETYPES`, the 12
  owner values) and the `VoiceSeed` interface (~82-89, the shape to copy).
- `.claude/skills/arch-differentiate-satellite-anatomy/data/page-mix-tables.json` (which page kinds route
  `by_archetype`) and the `slug-pools/hvac/` tree (enumerate, do not assume).
- `.claude/skills/arch-define-entity/SKILL.md` and
  `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` `inputs:` blocks.
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Delete `.claude/skills/arch-differentiate-satellite-anatomy/data/archetype-route-keys.json`. At base no
  code references it; verify with a repo-wide grep for the filename before deleting.
- Slug-pool rename: owner archetypes are `family_owned, clinical, editorial, local_expert, luxury, eco,
  pragmatic, disruptor, master_practitioner, patient_teacher, field_veteran, methodical_diagnostician`.
  In every `<page_kind>/` dir holding archetype keys, rename each stale key file to an owner archetype
  with no file yet, pairing both sides alphabetically (e.g. `budget.json` -> the alphabetically-first
  free owner), bytes preserved, `default.json` files untouched. Afterwards a verification script must show
  every slug file key in `{default} U owners`.
- Rewrite `.claude/workspaces/seo/satellite-network/schemas/voice-seed.schema.json` to the producer shape:
  `sentence_length_band { min, max, target_mean, target_variance }`, `formality`, `signature_transitions[]`,
  `banned_transitions[]`, `sensory_preference` enum
  `[visual, auditory, tactile, kinesthetic, mixed]`, `clause_depth_target`; all required,
  `additionalProperties: false`; keep `$id`/`title`, note the owner file in `description`. Compare
  `persona.schema.json`'s `voice_seed` property and align on any difference.
- Convert `.claude/skills/arch-differentiate-satellite-anatomy/data/qa-questions/hvac/default.json` to
  `{ _schema_version: '2.0.0', questions: [{ question, slug, group }] }`: `slug` = slugified question
  (lowercase, non-alnum runs to `-`, trim, max 50 chars), `group` = round-robin over the entries of
  `data/qa-topics/hvac/default.json` by index; question text bytes unchanged.
- `arch-define-entity/SKILL.md` `inputs.required` gains `pool_paths` (type object: fixture passes
  `networkPoolPaths`, skill routes pass `skillPoolPaths`, no default).
  `arch-differentiate-satellite-anatomy/SKILL.md` gains the same `pool_paths` entry; `persona_path`
  description and the verify step change `persona.id` to `persona_id`.

## 5. Do-not, reasons and exceptions

- Do not edit script code. Reason: briefs 2 and 4 own the scripts. Exception: none.
- Do not change slug bytes or question text. Reason: renames and conversions must be content-preserving.
  Exception: none.
- Do not invent a semantic stale-to-owner mapping. Reason: alphabetical pairing is deterministic and
  reviewable; semantics would be invented. Exception: none.
- Do not change scope or an interface; return a mismatch with evidence to B instead. Reason: the plan is
  the contract. Exception: a revised brief from B.
- Do not write under `issues/` in the worktree and do not touch `.env` files. Reason: branch stays
  code-only; credentials are out of scope. Exception: none.

Restated reasons: scripts belong to other units, conversions are content-preserving, pairing stays
mechanical, the plan is the contract, code-only branch, no credentials. Exceptions: a revised brief from
B for scope/interface conflicts; nothing else has an exception.

## 6. Ordered steps

1. Grep for `archetype-route-keys` repo-wide; delete the file; re-grep to prove zero references
   (criterion 1).
2. Enumerate slug-pool kind dirs and keys with a script; apply the alphabetical rename; rerun the script
   to prove every key is `default` or an owner value (criterion 1).
3. Rewrite the voice-seed schema; temp-validate a real persona's `voice_seed` against it with bun/ajv
   (generate the persona via the brief-2 script with `skillPoolPaths`); align `persona.schema.json` on
   difference; delete temp files (criterion 2).
4. Convert the hvac qa file; run `local_qa` hvac/Phoenix sitemap generation green (criterion 3).
5. Edit both `SKILL.md` files (criterion 4).
6. Run the section 7 changed-test command (criterion 4).

Advisory size: about 6 edited files plus mechanical renames, under 16 turns.

## 7. Commands

Changed-test (required, from the worktree root):

```sh
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
bun run hooks:parity && bun run contracts:verify
```

Targeted: the enumeration/rename verification script, the bun/ajv voice validation, and direct
`generate-persona.ts`/`generate-sitemap.ts` invocations with handoff JSON in `/tmp/`. Do not run the
full suite.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold with pasted verification output. Name the rename pairing table in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
