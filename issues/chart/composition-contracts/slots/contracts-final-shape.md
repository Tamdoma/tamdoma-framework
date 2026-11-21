# Proposed final shape: forks/contracts.md picks (A, full autopilot), 2026-11-21

Round: forks/contracts.md `## Question`. A's picks: 1a 2a 3a 4a 5a 6a. Lines marked [corr] change a mechanism against the merged map or the seed's lead-agent pick.

## L1 office-phone-set (#742)

- `check-candidate-bindings.js` gains one path flag naming the business data folder (`business_data_path`). When `facts/gbp-profiles.yaml` exists there, `readGbpProfiles` gives the nonblank `offices[].phone`; the expected phone set is those plus the single `--phone` value when given. [corr: union, D; B dissents]
- The record arms the contact rule without `--phone`. Absent record: today's behavior (single `--phone`, or skip when absent). Malformed record: `readGbpProfiles` throws, no fallback.
- `candidate-binding.js` contact rule: set membership; a one-member set prints today's finding text.
- `composition-validator.md` Gate 13: both commands (website, landing) take the flag; the `--phone` sentence says it is the main number and office phones come from the record. Subroutine input `business_data_path`. Regenerate `skill-dependencies.yaml` if `contracts-verify.ts` reads it.
- Done: two office numbers pass; a third number in no record fails; the same third number passed as `--phone` is accepted only as the main number (one scalar); absent record keeps today's verdicts; malformed record stops; one-number finding text unchanged.

## L2 recorded-photo-identity (#743)

- `site-media-publisher.ts` reviewed branch: after bundle and brand, an identity equal to a photo-map entry's `output_path` (hash equals `output_hash`) or `source_path` (hash equals `source_hash`) publishes that entry's derivative under the verbatim identity, as the brand alias does. Read and keep the bundle-closure `containedIdentity` filter consistent. [corr: publisher, not composer prose; B dissents]
- No change to `image-slot-assignment.ts` or composer text.
- Done: Buffalo's shape (managed `output_path` fill) maps; a `source_path` fill (missing-slots repair) maps; a hash mismatch for either kind fails by name; a path no record names fails as today; bundle provenance cases unchanged. Stated limit: a derivative re-encoded after mockup approval publishes the current recorded copy.

## L3 template-family-key (#744)

- `family-membership.ts` `loadCompositions` gives each template a key = file basename; `templateType` stays a label. `familyOf`, diagnostics and the printed `families` map use the key. Loader comment rewritten. [corr: no field rename; EmDash out, D withdrew]
- `image-slot-assignment.ts` assign joins each template doc on its own key.
- `dev-build-astro/subroutines/phases/page-assembly.md` step 2: the parenthetical defining `<param>` names the template file key. `compute-content-batch-assignments.md` Step 1 label stays. [corr: B asked to edit the label; A leaves it]
- Done: two files sharing a type with disjoint pages both appear in `families`, each with its own pages; `assign` gives each member its own template's slots; a page in both files fails `PAGE_IN_TWO_FAMILIES` naming both keys; existing family, route and spine replays pass unchanged.

## L4 binding-form-rule (#748 item 1)

- `candidate-binding.js` `checkBinding`: `isForm` from `binding.shown` plus `binding.props` keys. The Props sweep keeps only props the component marks required and runs whatever `isForm` says. [corr: narrowed, not deleted; D]
- Done: optional unshown `action?`/`submitLabel?` give 0 findings (seed Done when); a shown blank `submitLabel` fails (seed); a required unbound `action` outside `outside` fails; a formless binding of a form-capable component with an unresolved href fails under the link rule.

## L5 built-fragment-targets (#748 item 2)

- `verify-href-gate.js`: a same-site href with a fragment fails `HREF_TARGET_MISSING:<page>:<href>:missing-fragment` when the page the gate resolved for that href (exact page, slash form, 200 rewrite terminal) has no element with that id; grouped lines kept; `#`, empty fragment and `#top` pass; text directives are not ids. Reuse the existing DOM parse where practical.
- `post-build-gate.md`: a remediation row for `missing-fragment`: restore the target at its owner (the composition that should render it) or fix the link at its origin; and the rule that link-target ids are server-rendered. [corr: new row, D]
- Done: same-page and cross-route missing ids fail; existing ids, `#`, `#top` pass; `#main` with no `id="main"` fails; trailing-slash target page resolves; seed Done when "a fragment link to a missing id fails href-gate".
- Stated limits: ids rendered only by `client:only` islands count as missing; EmDash server pages have no built file and are skipped.

## Issues and recordings

- Owners: `office-phone-set/office-phone-set` (#742), `recorded-photo-identity/recorded-photo-identity` (#743), `template-family-key/template-family-key` (#744), `form-link-truth/{binding-form-rule, built-fragment-targets}` (#748). No blocked-by among them.
- Held drafts (assembly-finalize/slots/leaf-drafts/assembly-recordings/): `composition-spine-rerecord` widened to stage-2, finalize, landing/finalize, then stage-6, stage-10 (stage-2 before stage-6), blocked-by adds `office-phone-set` and `template-family-key`; `schema-spine-rerecord` adds `template-family-key`; `gate-route-binding-rerecord` adds `built-fragment-targets`. Each stage at most 2 attempts. All stay held on N1.
- L2 and L4 change no model-facing text.
