# Design: template-member-images

## Binding decisions, verbatim

### Template images (issues/chart/template-image-slots/forks/template-images.md, `## Taken`; A's autopilot pick, not operator words)

**Q2 → 2a.** A template `images[]` entry may carry `by_page: {<unit_id>: {media_path, alt}}`. `assign` records each member's fill as `pool_revision: 'reviewed'` with the SHA-256 of the real bytes, before pool picks; missing bytes exit 1 `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<path>`. A `by_page` slot never takes a pool pick: a member without an entry is a `missing` gap naming that member; a key that is not a resolved member and an unsafe path are shape findings. The shared scalar template `media_path` stays inert. Extraction puts the member's `media_path` (through the manifest) and `alt` into that member's image entry. `design-create-compositions/kit/contracts.md` states the form; the composer fills it from what each writer page names; writer comment conventions stay unparsed. Rejected: 2b custom layouts per member; screenshots as pool entries or pool affinity; pool fallback for members without an entry (wrong content in a named-image slot).

**Q3 → 3a.** `shared_identity` judges only pool picks: every manifest assignment with `pool_revision === 'reviewed'` is skipped in `checkComposition` and in `checkWired` (exemption keys built from manifest reviewed entries, not custom composition fills). Pool picks keep today's rule. Rejected: deleting `shared_identity`; exempting all template images; a per-asset reuse flag; 3b wired URL equality.

Standing consultant dissent (B, Q3): keep wired URL equality for reviewed assignments, so a swapped existing screenshot fails. A's reason for not adopting: extraction binds the exact identity by `member|consumer|slot` and wiring resolves URLs only through the single site-media map; the custom reviewed path has the same key-based exemption without an observed swap; removal over adding.

A's correction after B's final check, 2026-10-27:

- **Q2 + F1.** `design-create-compositions/subroutines/finalize/composition-validator.md` Gate 4 rule 8 (every `images[]` entry needs a scalar `media_path`) and `kit/contracts.md` rule 9 accept the template `{slot, by_page}` form, and Gate 3 path safety plus the composition slot audit's path-safety findings cover every `by_page` member `media_path`.
- **Q3 + F2.** The wired and composition exemption sets are the union of today's custom composition fills and manifest `reviewed` entries, so a check run with no assignment manifest keeps today's custom reuse behavior (tested in `image-slot-assignment.test.ts` "reviewed custom pages may reuse a photo in compositions and wired data").

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1 (owned by secondary-census-audit), Q4 (owned by reviewed-brand-publish).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: criteria 1-5 are proven at the `assign`/`check` CLI boundary in `.claude/hooks/tests/image-slot-assignment.test.ts`, criterion 6 at the `extract-template-family.ts` boundary in its existing test file, with temporary directories and real image bytes; criteria 1, 2, 5 and 6 fail before the change (red-first). Tests that expect a template `media_path` to stay inert are kept: the scalar placeholder rule is unchanged. Writer and checker share one rule: `kit/contracts.md` is the rule the composer reads; the validator gates and `image-slot-assignment.ts` enforce the same form. The composer's instruction change is model-facing, but no criterion needs a model run: the form is proven by the deterministic consumers. Criterion 7 is contract text, checked by reading. Criterion 8 extends stage 3 of the existing spine `.claude/hooks/tests/media-intake-spine.test.ts` with inputs this leaf can satisfy on its own base (bundle-contained or pool-path images, not brand assets, whose publishing reviewed-brand-publish owns). No live run, no new machinery. (A,B)

Recorded composer stages: `kit/contracts.md` and the composer instructions are model-facing. Investigated effect: the change adds an optional form, so existing recorded compositions stay valid under the new contract and replay unchanged. No fresh model capture is made. What stays unproven: a live composer writing `by_page` from what each writer page names. (A)

## Leaf architecture

Owned:

- `.claude/skills/_shared/scripts/image-slot-assignment.ts`: `compositionDecls` (read `by_page`), `assignImageSlots` reviewed branch for template members and pool-pick skip for `by_page` slots, `checkComposition` and `checkWired` exemption sets, `sharedIdentityGaps` callers. Not the membership block (secondary-census-audit).
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` `applyCompositionExtras` and `loadAssignments` (member `alt` from the composition `by_page` entry; `media_path` from the manifest as today; `by_page` stripped from the member's image entry).
- `.claude/skills/design-create-compositions/kit/contracts.md` (images field and rule 9), `subroutines/finalize/composition-validator.md` Gate 3 and Gate 4 rule 8 and 9, and the composer instruction where image slots are authored in `design-create-compositions` / `design-compose-batch` (Open for the plan: the exact section(s) that tell the composer how to fill template images).
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` path-safety findings bullet.

Consumers of changed state:

- `check` gap codes are unchanged (`missing`, `suggestion_only`, `empty_plural`, `empty_pool`, `shared_identity`); `composition-slot-audit.md` maps them as today.
- `dev-build-astro/scripts/lib/composition/image-prop-wiring.js` `runImageSlotRecheck` calls `check --data`; its `IMAGE_SLOT_SHARED_IDENTITY` mapping is unchanged, it only sees fewer gaps.
- `site-media-publisher.ts` reads reviewed template assignments the same way as reviewed custom ones; whether a reviewed brand asset publishes is owned by reviewed-brand-publish, not here.
- Open for the plan: where a member's `alt` is read during extraction (directly from the template composition `by_page` entry, or carried in the manifest). The manifest shape `{page, section, slot, assigned}` is read by `site-media-publisher.ts` `assignedImages` and `extract-template-family.ts` `loadAssignments`; any added field must keep both readers working.
- Open for the plan: how a `by_page` key that is not a resolved member is detected given `check` runs without membership inputs (template `pages[]` is the member list `check` already walks).

Exclusions: membership census (secondary-census-audit); publisher (reviewed-brand-publish). Both edit `image-slot-assignment.ts` in other functions; file overlap is not a dependency.
