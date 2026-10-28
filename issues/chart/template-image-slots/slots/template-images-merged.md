# Merged notes: template-images

Main 8d960a461, 2026-10-27. A notes from A's own reads; B notes in `template-images-B.md`.

## Q1 · Census input (#441)

- **Fixed census file (A,B).** The composition validator (finalize Gate 0) writes the SECONDARY list at the fixed path `<compositions_dir>/_secondary-units.txt`, an empty file when there are none. The audit resolves it like `manifest.yaml`, from the compositions directory, and passes it with `<content_path>/manifest.yaml` to `assign`. The `inputs.secondary_path` row is removed. Cost: one producer contract line, one consumer row.
- **Fail loud (A,B).** `assign` removes the `try/catch` and the ignored `ok: false`. When a template exists, a missing writer manifest or SECONDARY file, an unreadable file, or any resolver error exits 1 before any composition normalization or manifest write, printing the resolver's `{error, unit, producer, detail}` list. The audit halts naming that failure. No image gaps are produced from a membership failure. Custom-only directories (landing blueprint) still assign without census inputs (A,B).
- **Re-resolve on current inputs (B, A agrees).** The audit runs the resolver on the current writer manifest rather than trusting a stored census snapshot.
- Rejected: optional `secondary_path` handoff binding across 4 blueprints (A,B); infer SECONDARY from missing composition (B); expand from `pages[]` after failure (B); persist resolver output from finalize and read it in assign, stale after writer changes (A).
- Evidence: `image-slot-assignment.ts` `assignImageSlots` catch and `resolved.ok` branch (A,B); `composition-slot-audit.md` Inputs table and Step 0 "call assign without them" (A,B); `composition-validator.md` Gate 0 stages the list with no fixed name (A,B); B's probe on main: members alpha/beta plus writer `kontakt` gave `UNASSIGNED_PAGE` from the resolver, zero assignments and two `missing` gaps; adding `kontakt` as SECONDARY assigned both (B).
- Pitfalls: absent file read as empty census, removed by the producer always writing the file and the consumer treating absence as an error when templates exist (A,B). A real unassigned page must still refuse (B).

## Q2 · Template image source (#442)

- **Per-member reviewed fill on the template slot (A,B).** Template `images[]` entry gains `by_page: {<unit_id>: {media_path, alt}}` (B's shape; A had a `media_path`-only map). `assign` records each member's fill as `pool_revision: 'reviewed'` with the real-byte SHA-256, before any pool pick. Missing bytes exit 1 with `SITE_MEDIA_DERIVATIVE_MISSING:<page>:<section>:<slot>:<path>` like custom fills. A scalar `media_path` on the shared template stays inert (sample fan-out guard kept) (A,B).
- **No pool fallback on a by_page slot (B; A adopts).** A slot with `by_page` needs an entry for every member. A member without one is a `missing` gap naming that member. A had proposed pool fallback; B's rule wins because a pool photo in a named-image slot is wrong content. Unknown member keys and unsafe paths are shape findings (B).
- **Alt per member (B; A adopts).** Wiring requires non-empty `alt` (`image-prop-wiring.md` Step 5). `extract-template-family.ts` `applyCompositionExtras` copies the shared entry's fields, so one shared alt would describe the wrong screenshot. The member's `alt` from `by_page` goes into that member's image entry.
- **Authoring (A,B).** `design-create-compositions/kit/contracts.md` states the form and validation rules. The composer fills `by_page` from what each writer page names. Writer comment conventions (`shot=`, `<!-- asset: -->`) stay unparsed (A,B).
- Rejected: custom compositions per member (A,B); screenshots as pool entries or pool affinity (A,B); fan out the scalar template `media_path` (B); hand-edit the generated manifest (B); parse writer comments (A,B).
- Evidence: `assignImageSlots` reviewed branch is custom-only and template `media_path` is inert (A,B); B's probe picked `pool/a.webp`, `pool/b.webp` despite a named template path; `extract-template-family.ts` `loadAssignments` already joins `member|consumer|slot` (A,B).

## Q3 · Reuse across pages

- **Judge only pool picks (A,B).** `shared_identity` skips every assignment with `pool_revision === 'reviewed'`, custom or template, in both the composition domain (`checkComposition`) and the wired domain (`checkWired`, whose exemption set is built from manifest reviewed entries instead of custom composition fills). Pool picks keep today's rule. Custom reviewed reuse is already allowed and tested (B: `image-slot-assignment.test.ts`), so this extends one existing policy.
- Rejected: delete `shared_identity` (A,B); exempt all template images (B); exempt `source: composition` (B); per-asset reuse flag (A).
- Evidence: B's probe with alpha/beta reviewed and one shared URL gave four `shared_identity` gaps, two per domain.
- Pitfall: decorative duplicates slipping through, removed by keeping a pool-duplicate negative case in both domains (A,B).

## Q4 · Publishing a reviewed brand asset

- **Confirmed failure today (A,B).** `site-media-publisher.ts` `collect`: the reviewed branch looks only in `bundleByPath` and throws `SITE_MEDIA_DERIVATIVE_MISSING ... reviewed assignment is not in the reviewed bundle` before the brand lane runs. B reproduced it with a custom reviewed fill of a real PNG at the reported screenshot path; the same file without an assignment plans as `/media/brand/06-nalazi.webp`. The reporter's custom-page workaround hits it too.
- **Resolve reviewed fills through bundle, else the brand lane (A,B).** Exact contained path under `.spec/shared/business/brand/assets`, recorded hash checked against source bytes before encoding, the verbatim identity aliased to the same planned item and URL. No basename or hash joining. Other project paths stay refused (A,B).
- Rejected: copy screenshots into the mockup bundle (A,B); bypass the publisher (B); reorder the brand scan only (B).

## Leaf split (A, B agrees on independence)

Three parallel leaves under one standalone issue, sources #441 and #442 on every leaf:

1. census input and fail-loud membership (Q1);
2. template per-member reviewed fills and reuse rule (Q2, Q3);
3. reviewed brand-asset publishing (Q4), independently reachable through custom fills today.

## Points where slots differ

- **Wired URL equality (B) vs key-based exemption (A).** B wants the wired check to compare each reviewed slot's `src` to the site-media-map URL of its assigned identity, so a swapped screenshot fails. A keeps today's custom behavior (exempt by key, presence checked) and extends it to template reviewed keys, adding no new input to `check --data`. A's reason: removal over adding, parity with the existing custom path; extraction already binds the exact identity by `member|consumer|slot`.
- **Pool fallback** (A, withdrawn) vs strict per-member fill (B): resolved to B.
