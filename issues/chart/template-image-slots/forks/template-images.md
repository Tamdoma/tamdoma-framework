# Template images

## Question

### Q1 · Census input

Where does the composition slot audit get the SECONDARY list it needs to expand template membership, and what happens when membership cannot resolve?

### Q2 · Template image source

How does a template member page bind its own named image (a product screenshot) instead of a pool pick?

### Q3 · Reuse across pages

Which fills does `shared_identity` judge, so one product screenshot can appear on several pages while decorative pool photos stay unique?

### Q4 · Publishing a reviewed fill outside the mockup bundle

How does a reviewed fill that points at a brand asset (for example `/.spec/shared/business/brand/assets/screenshots/06-nalazi.png`) reach the built site?

### Carries

- Intake: [INTAKE.md](../INTAKE.md) (#441, #442, operator words 2026-10-27T19:03Z).
- Shared opening map: `issues/chart/satellite-design-lane/slots/map-merged.md` (I13, I14 in `map-B.md`; A item 13 in `map-A.md`). No cross-chart implementation dependency.
- Operator value (autopilot switch-on): lean toward removing code and overengineered subsystems when that solves the problem.
- No operator corrections yet.

## Findings

Merged A/B notes: [template-images-merged.md](../slots/template-images-merged.md); B notes [template-images-B.md](../slots/template-images-B.md); B rebuttal [template-images-rebuttal-B.md](../slots/template-images-rebuttal-B.md).

- Q1 (A,B): `assignImageSlots` catches resolver errors and ignores `ok: false`, leaving templates unexpanded; the audit takes `secondary_path` only from an undeclared handoff key. B probe on main 8d960a461: writer `kontakt` gave `UNASSIGNED_PAGE`, zero assignments, two `missing` gaps; listing `kontakt` as SECONDARY assigned both. Tier better-than-training, 2026-10-27. Changed the fix from an image repair to a producer/consumer contract plus removing error suppression.
- Q2 (A,B): the reviewed branch is custom-only; template `media_path` is inert; `extract-template-family.ts` `loadAssignments` already joins `member|consumer|slot`; wiring requires non-empty `alt` (`image-prop-wiring.md` Step 5) and `applyCompositionExtras` copies shared entry fields, so alt must be per member. B probe picked pool images despite a named template path.
- Q3 (A,B): template reviewed fills enter `sharedIdentityGaps`; custom reviewed fills are already exempt and tested in both domains. B probe: four `shared_identity` gaps (two per domain) for one screenshot on two members.
- Q4 (A,B): `site-media-publisher.ts` `collect` reviewed branch looks only in `bundleByPath` and throws `SITE_MEDIA_DERIVATIVE_MISSING ... reviewed assignment is not in the reviewed bundle` before the brand lane; B reproduced with a real PNG at the reported path through `assignImageSlots` then the publisher; the same file unassigned plans as `/media/brand/06-nalazi.webp`.
- Standing difference: B wants the wired check to compare each reviewed slot's `src` with the site-media-map URL of its assigned identity (rebuttal Q3). A keeps key-based exemption.

## Taken

A's pick under autopilot, 2026-10-27 (not an operator answer): **1a 2a 3a 4a**.

- **Q1 → 1a.** The composition validator (finalize Gate 0) always writes the SECONDARY list at `<compositions_dir>/_secondary-units.txt`, empty when none. The composition slot audit resolves it from `compositions_dir` (like `manifest.yaml`) and passes it with `<content_path>/manifest.yaml` to `assign`; the `inputs.secondary_path` row is removed. In `assign`, when any template composition exists, a missing writer manifest or SECONDARY file, an unreadable one, or any resolver error exits 1 before any composition write or manifest write, printing the resolver error list `{error, unit, producer, detail}`; the try/catch and the ignored `ok: false` are deleted. The audit halts `VALIDATION_BLOCKED` naming that output, never image gaps. Custom-only directories still assign without census inputs. Reason: the file already exists; no new setting; removes success-shaped error handling. Rejected: 1b optional `secondary_path` binding in 4 blueprints (same omission can recur); inferring SECONDARY from a missing composition (hides unassigned pages); persisting finalize's resolver output (stale after writer changes).
- **Q2 → 2a.** A template `images[]` entry may carry `by_page: {<unit_id>: {media_path, alt}}`. `assign` records each member's fill as `pool_revision: 'reviewed'` with the SHA-256 of the real bytes, before pool picks; missing bytes exit 1 `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<path>`. A `by_page` slot never takes a pool pick: a member without an entry is a `missing` gap naming that member; a key that is not a resolved member and an unsafe path are shape findings. The shared scalar template `media_path` stays inert. Extraction puts the member's `media_path` (through the manifest) and `alt` into that member's image entry. `design-create-compositions/kit/contracts.md` states the form; the composer fills it from what each writer page names; writer comment conventions stay unparsed. Rejected: 2b custom layouts per member; screenshots as pool entries or pool affinity; pool fallback for members without an entry (wrong content in a named-image slot).
- **Q3 → 3a.** `shared_identity` judges only pool picks: every manifest assignment with `pool_revision === 'reviewed'` is skipped in `checkComposition` and in `checkWired` (exemption keys built from manifest reviewed entries, not custom composition fills). Pool picks keep today's rule. Rejected: deleting `shared_identity`; exempting all template images; a per-asset reuse flag; 3b wired URL equality.
- **Q4 → 4a.** A reviewed assignment resolves through the reviewed bundle, else through the brand lane by exact contained path under `.spec/shared/business/brand/assets`, with the recorded hash checked against source bytes before encoding and the verbatim identity aliased to the same planned item and URL. No basename or hash joining; other project paths stay refused. Rejected: 4b copying screenshots into the mockup bundle; bypassing the publisher.

Standing consultant dissent (B, Q3): keep wired URL equality for reviewed assignments, so a swapped existing screenshot fails. A's reason for not adopting: extraction binds the exact identity by `member|consumer|slot` and wiring resolves URLs only through the single site-media map; the custom reviewed path has the same key-based exemption without an observed swap; removal over adding.

A's correction after B's final check ([template-images-final-check-B.md](../slots/template-images-final-check-B.md)), 2026-10-27, both adopted:

- **Q2 + F1.** `design-create-compositions/subroutines/finalize/composition-validator.md` Gate 4 rule 8 (every `images[]` entry needs a scalar `media_path`) and `kit/contracts.md` rule 9 accept the template `{slot, by_page}` form, and Gate 3 path safety plus the composition slot audit's path-safety findings cover every `by_page` member `media_path`.
- **Q3 + F2.** The wired and composition exemption sets are the union of today's custom composition fills and manifest `reviewed` entries, so a check run with no assignment manifest keeps today's custom reuse behavior (tested in `image-slot-assignment.test.ts` "reviewed custom pages may reuse a photo in compositions and wired data").
