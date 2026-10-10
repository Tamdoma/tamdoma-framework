# Plan: image-slot-assignment

Debate: off (`debate: "no"`); synthesized directly from brief and design. Dependencies
photo-intake-optimizer and family-membership-resolver are merged; residue-triage is merged
(`issues/closed/phase-outcomes/residue-triage`); their code is live in this worktree.

## Decisions

D1. One shared module `.claude/skills/_shared/scripts/image-slot-assignment.ts` owns the
assignment stage as two exported functions:

```ts
export interface AssignedImage { source_identity: string; derivative_hash: string; pool_revision: string }
export interface SlotAssignment { page: string; section: string; slot: string; assigned: AssignedImage }
export interface AssignmentManifest { revision: string; pool_revision: string; slots: SlotAssignment[] }
export interface SlotGap {
  page: string; section: string; slot: string;
  code: 'missing' | 'suggestion_only' | 'empty_plural' | 'empty_pool' | 'shared_identity';
}
export declare function assignImageSlots(input: AssignInput): AssignmentManifest;
export declare function checkImageSlots(input: CheckInput): SlotGap[];
```

`assignImageSlots` resolves every declared image slot: reads `custom/*.json` and
`templates/*.json`, keeps composition `image`/`images` `media_path` values verbatim
(mockup-reviewed assignments, criterion 5), resolves unfilled slots per instantiated page
from the optimized pool (`PHOTO_MAP_REL` map via `resolveFamilies` output for templates),
normalizes singular `image` to `images` on the composition file, writes the manifest, and
records the pool `map.revision` as `pool_revision` on every pool-picked entry. Pool picks
never reuse one `source_identity` for the same slot across distinct entities; when the pool
cannot cover every entity, the uncovered entities stay unassigned and surface as gaps, never
a shared pick.

`checkImageSlots` is the single gap predicate called by the composition slot audit, the
pre-assembly recheck, and the spine test. It reports: a slot with no manifest entry
(`missing`), a slot whose only content is a `suggestion` (`suggestion_only`), an empty
`images` array (`empty_plural`), a required slot whose pick was impossible because the pool
was empty (`empty_pool`), and one `source_identity` bound to the same slot on two distinct
template entities (`shared_identity`). Suggestions never satisfy a slot (criterion 1).

D2. Manifest path: `<compositions_dir>/assignment-manifest.json` — under the project's
composition outputs, before the audit (design "Assignment manifest … under the project's
composition outputs"). The audit resolves it as a sibling of the compositions dir so
`site-media-publisher` consumes one canonical path.

D3. Audit subroutine `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`
gains a Step 0 "Resolve assignments" that runs `assignImageSlots` on the resolved
`compositions_dir` (plus family membership and pool map inputs), then applies the image
checklist rows through `checkImageSlots` instead of the inline `image`/`images`/`media_path`
presence test. Each gap becomes one `missing_slots` item naming page, section and slot —
per-finding triage falls out of the existing findings shape (criterion 7). The two existing
image rows are replaced by gap reporting; path-safety and shape findings stay as they are.

D4. Unit Derivation gains one verbatim field: `assignment_manifest_path` copied from the
manifest path resolved in Step 0, on every mapped `missing_slots` finding (criteria 7, 8).
The gate-repairs adapter needs no change — `ROUTE_KINDS` already maps
`composition-maps-impeccable-audit` to `missing_slots` and `Finding` preserves extra keys.

D5. `design-compose-batch` SKILL.md `batch.reads.create` and `batch.reads.repair` gain
`assignment_manifest_path`. `design-create-compositions/subroutines/targeted/missing-slots.md`
gains: fill named image slots from the assignment manifest entry for that page/section/slot,
never from `suggestion`. Custom items write `images[]` entries with the assigned
`media_path`. Template items write nothing: the slot binds per entity through the
manifest entry itself, and one entity's `media_path` on the shared section would fan
out to every member (criterion 3). Template member `images[]` resolve from the manifest
at the extraction boundary — `extract-template-family.ts` joins
`<member>|<consumer>|<slot>` and carries `media_path` only from `assigned.source_identity`
(`phases/content-extraction.md` Step 3b documents the rule for the agent path).

D6. Pre-assembly recheck lives in `phases/image-prop-wiring` (subroutine doc plus the
`verify-composition-coverage.js` call path): after normalization, run `checkImageSlots`
against the wired data plus the manifest. `absent requiresImage` keeps its current skip
only when the slot is not required — a manifest-declared slot with no bytes is a gap
regardless of `requiresImage` (criterion 4). New halts `IMAGE_SLOT_UNASSIGNED` and
`IMAGE_SLOT_SHARED_IDENTITY` sit beside the existing `IMAGE_PROP_*` codes; the same
`checkImageSlots` function is the predicate, not a reimplementation.

D7. Singular-to-plural normalization (criterion 6) runs inside `assignImageSlots`: a CUSTOM
section with `image` and no `images` is rewritten to `images: [{ slot: 'image', media_path: <image.media_path> }]`
when `image.media_path` exists; `image` holding only a `suggestion` produces no `images[]`
entry and is reported `suggestion_only`. The normalized composition file is what
content-extraction preserves as the array. Template sections skip normalization — their
`media_path` is inert placeholder data (D5), so there is nothing to normalize in. Slot id `'image'` is the canonical single-slot
name used by `slotFromMarkup` (`slot_id.length === 0 ? 'image'` precedent in
image-slot-coverage).

D8. Spine: `.claude/hooks/tests/media-intake-spine.test.ts` stage 3 replaces
`fixtures/media-intake/stage-3-assignment.standin.json` (deleted, and its STANDINS entry
removed). Stage 3a replays the committed compose recording; stage 3b runs
`assignImageSlots` + `checkImageSlots` real against the stage-3 fixture compositions and
pool map, asserting the manifest shape and that a seeded gap composition fails. The test
file's STANDINS list loses the stage-3 entry; stages 4–6 stand-ins stay.

D9. Recordings (criterion 9): committed capture script
`.claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts`, same shape as
`composition-spine/scripts/capture.ts` — `launchSkillSession`, `skipPermissions: false`,
`claude-sonnet-5-5`, consumer `.temp/proof-34b/consumer` with `acceptConsumerTrust` fallback
to a lane-suffixed dir if raced, replay test and fixtures deleted from the consumer before
launch (lesson 2026-10-08). Two recordings under `fixtures/image-slot-assignment/recordings/`:
`audit/` — one real composition slot audit run on the criterion-8 fixture reporting all
three gaps; `repair/` — one real design-compose-batch repair run reading
`assignment_manifest_path` and filling the slot with an assigned identity. Each recording
keeps `recordings.json` with model, date, source revision and capture command; replay in
`media-intake-spine.test.ts` asserts gap reports through the real checker and the repaired
composition holds the assigned `media_path`. Recordings are never hand-patched.

## Read-first

- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (audit owner)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (findings→repairs adapter; verify no edit needed)
- `.claude/skills/design-compose-batch/SKILL.md:21-57` (reads block)
- `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md` (repair subroutine)
- `.claude/skills/design-create-compositions/kit/contracts.md` (image/images/suggestion contract)
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md:114-151` (mockup enrichment, media_path origin)
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` + `scripts/lib/composition/image-prop-wiring.js` (recheck site, singular/plural alias rules)
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` (`PhotoMap`, `PHOTO_MAP_REL`, `resolveMappedOutput`)
- `.claude/skills/_shared/scripts/family-membership.ts` (`resolveFamilies`, loaders)
- `.claude/workflow/scripts/lib/session-trace.ts` (`launchSkillSession`, `SkillLaunch`)
- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` (capture script precedent)
- `.claude/hooks/tests/media-intake-spine.test.ts` + `fixtures/media-intake/` (spine test and stand-ins)
- `.claude/hooks/tests/family-membership-spine.test.ts` (real-CLI-in-spine precedent)
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` (`acceptConsumerTrust`)
- `learnings/LESSONS.md` — replay-test-in-consumer deletion, leaf-artifacts checkout, `bun test` `./` prefix, `bun install` before tsc, zombie `--isolate` stall check, shared-process test ordering

## Interfaces needed (existing, verified)

- `resolveFamilies(input): ResolveResult` — template type → real page list. In worktree.
- `PhotoMap`/`PHOTO_MAP_REL` — pool map with `revision`, `entries[].source_path/output_path/output_hash/kind`. In worktree.
- `launchSkillSession(launch): Promise<SessionRecord>` — `claude-sonnet-5-5`, `skipPermissions: false`, `allowedTools: ['Skill']`. In worktree.
- `gate-repairs.ts emit` — unchanged; verify `assignment_manifest_path` passes through `Finding` extras.

## Waves

| Wave | Unit | Owned paths | Depends on |
|---|---|---|---|
| 1 | U1 shared stage | `.claude/skills/_shared/scripts/image-slot-assignment.ts`, `.claude/hooks/tests/image-slot-assignment.test.ts` | none |
| 2 | U2 audit + repair reads | `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md`, `.claude/skills/design-compose-batch/SKILL.md` (reads block only), `.claude/skills/design-create-compositions/subroutines/targeted/missing-slots.md` | U1 (Step 0 + gap items consume its API) |
| 2 | U3 pre-assembly recheck | `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md`, `.claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (call site only), `.claude/skills/dev-build-astro/kit/contracts.md` (SectionImage normalization + recheck contract lines) | U1 |
| 3 | U4 recordings + spine | `.claude/hooks/tests/media-intake-spine.test.ts`, `.claude/hooks/tests/fixtures/media-intake/stage-3-assignment.standin.json` (delete), `.claude/hooks/tests/fixtures/image-slot-assignment/` (fixtures, scripts/capture.ts, recordings/) | U1, U2, U3 (replay asserts audit reports checker gaps and recheck passes) |

Waves capped at 3; U2/U3 share wave 2 (disjoint owned paths, no shared fixture, both gated
on U1 only). U4 serializes last because recordings must capture the landed audit and batch
instructions.

## Done-criteria → proof

| # | Proof command | Failure caught | Size | Rerun when |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/image-slot-assignment.test.ts` — `suggestion_only` gap case; audit replay in `media-intake-spine` | suggestion-only slot silently passes | seconds | `image-slot-assignment.ts` or audit subroutine changes |
| 2 | same file — `empty_plural` and four-card one-missing case | empty `images` or partial grid passes | seconds | checker or contract changes |
| 3 | same file — template entity without manifest entry names page/section/slot; `shared_identity` case | unassigned entity ships; one photo fans out | seconds | checker or resolver changes |
| 4 | same file — `empty_pool` required hero; optional-empty gallery leaves required gap reported | required slot hidden by optional absence or empty pool | seconds | checker changes |
| 5 | same file — reviewed `media_path` byte-preserved; pool-picked entries carry `pool_revision === map.revision` | resolver clobbers reviewed picks or drops revision | seconds | resolver changes |
| 6 | same file — singular `image` normalizes to `images` and extracted data holds the array | singular field dropped at extraction | seconds | resolver or extraction contract changes |
| 7 | `media-intake-spine` audit replay — `findings.json` items hold per-gap page/section/slot strings; repair replay shows `assignment_manifest_path` read | gaps collapse into one untriaged finding | minutes | audit subroutine or adapter changes |
| 8 | `media-intake-spine` repair replay — emitted `missing_slots` units carry `assignment_manifest_path` | repair worker has no assignment to fill from | minutes | unit derivation or batch reads change |
| 9 | `media-intake-spine` recording assertions — `recordings.json` carries model/date/revision/command; transcript tier check passes | stale or forged recording | minutes | audit/batch instructions change (re-record) |
| 10 | `bun run hooks:selftest` — spine stage 3 real, stand-in deleted | stage silently stays hand-written | hours | any stage-3 surface changes |

`merge_checks.verify` (`framework:verify`) is not a leaf criterion; the brief names
`bun run hooks:selftest` as the blocking check and it stays the gate.

## Restart boundaries

Slow run = `bun run hooks:selftest` (hours). Restart boundary is per-test-file:
`bun test --isolate` re-runs each file independently, so a mid-run failure loses only the
current file. The two `claude -p` captures in U4 are operator-visible, one-time recordings
made through `capture.ts`; re-run a single capture with its `--stage`-style flag rather than
the whole script. `bun install` before any tsc or merge check (lesson 2026-10-05).

## Open limitation

Recordings pin the audit and repair instructions as run once; a later leaf editing those
instructions re-records per the spine rule — replay cannot catch a semantic drift the
recording never exercised.

## Doc impact

- `.claude/skills/dev-build-astro/kit/contracts.md` — SectionImage normalization contract updated (U3).
- `.claude/skills/design-create-compositions/kit/contracts.md` — no change; singular `image` already documented as legacy fallback that `images` supersedes.
- No agent docs affected; SKILL.md frontmatter `reads` lists are the only batch-skill edits.
- `learnings/LESSONS.md` — no new lesson from planning.
