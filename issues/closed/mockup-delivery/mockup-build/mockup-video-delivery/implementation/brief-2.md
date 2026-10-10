# Worker brief u2 — composition `videos[]` key (plan U2, D3)

Leaf: mockup-video-delivery. Plan: `issues/open/mockup-delivery/mockup-build/mockup-video-delivery/plan.md` (D3 verbatim).

## 1. Goal

Composition maps declare video placements as a typed `videos[]` key — `{slot, use_id}` — never through `images[]`. The contract doc and the validator checklist enforce the shape.

## 2. Numbered acceptance criteria

1. `.claude/skills/design-create-compositions/kit/contracts.md` documents `videos`: array of objects each `{slot: string, use_id: string}` where `use_id` names a declared use in the project's `video-uses.json`/`video-map.json`; unique `slot` values per section; `use_id` is an identifier, not a path — no Gate-3 path-safety scan applies to it. One line states video uses never appear in `images[]`.
2. `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 4 gains a numbered `videos` rule mirroring rule 8/9 for `images`: array of `{slot, use_id}`, no duplicate `slot` within a section.
3. `scripts/verify-canonical-section-coherence-fixtures.js` (and its `kit/fixtures/canonical-section-coherence/` fixture set) gains: one positive fixture a composition carrying `videos: [{slot, use_id}]` passes, and one negative duplicate-`slot` fixture fails — only if the fixture mechanism actually exercises the validator rules; if the script checks fixture JSON shape against declared expectations only, add the fixtures in the format it consumes. Inspect the script first; match its mechanism, do not bolt on a second harness.
4. Video stays out of `images[]`: no fixture or doc change suggests an `images[]` entry may hold a video.

## 3. Read-first list

- `.claude/skills/design-create-compositions/kit/contracts.md` (fields list ~:80, rules ~:343-352)
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (Gate 3 :105-120, Gate 4 :122-140)
- `.claude/skills/design-create-compositions/scripts/verify-canonical-section-coherence-fixtures.js` + `kit/fixtures/canonical-section-coherence/` (fixture format)
- `.claude/skills/_shared/scripts/image-slot-assignment.ts:152-190` (`images[]` decl shape being mirrored)
- `issues/open/mockup-delivery/media-intake/video-intake-optimizer/plan.md` D2 (`video-uses.json` `{uses: [{use_id, source_path, role, captions, text_alternative}]}` — read in the registered checkout `issues/open/`)
- `<skill-folder>/ponytail.md`

## 4. Change list and needed interfaces

Owns: `kit/contracts.md`, `subroutines/finalize/composition-validator.md`, `scripts/verify-canonical-section-coherence-fixtures.js` (fixture additions only, if the mechanism supports them), `kit/fixtures/canonical-section-coherence/` new fixture files.

Interfaces consumed (do not change): `video-map.json` `uses[]` entries keyed by `use_id` (see video-intake plan D2/D3); image slots stay `{slot, media_path}`.

## 5. Do-not, reasons and exceptions

- Do not edit `image-slot-assignment.ts` or any mockup-bundle file — U1 owns them. Reason: wave-1 disjoint paths. Exception: revised brief from A.
- Do not add video entries to `images[]` semantics or the slot manifest; video binds by `use_id`, not pool pick. Reason: plan D3. Exception: revised brief.
- Do not invent a validator script — the validator is prose gates in `composition-validator.md`; code-side enforcement beyond the existing fixture checker is out of scope. Exception: revised brief.
- Do not apply Gate-3 path rules to `use_id` (it is not a path). Reason: plan D3. Exception: revised brief.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A authorizing it. Reasons and exceptions restated: binding as written; conflicts come back to A.

## 6. Ordered steps

1. Read contracts.md field list and rules 8-10; validator Gate 3/4; the fixture script.
2. Add the `videos` field doc + structure rule (no `media_path`, identifier `use_id`).
3. Add fixtures per criterion 3 as the script's mechanism dictates; run it.
4. Run the changed-tests command; commit.

Advisory size: ~3-4 files, under 20 turns.

## 7. Commands

```
export AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c 'bun run hooks:parity && bun run contracts:verify'
```
Also run: `bun run test:canonical-section-coherence`.

## 8. Done-when, evidence and report

Rules and docs written; fixture check green with pasted output. Commits touching existing test-path files (`tests/`, `test/`, `fixtures/`, `*.test.*`, `*.spec.*`) end with `Test-Change: <exact path> <source and reason>` per file in the final trailer block; new fixture files need no trailer, but a commit editing an existing fixture file does.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
