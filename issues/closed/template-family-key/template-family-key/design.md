# Design: template-family-key

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/contracts.md (A's picks under full autopilot, not operator words)

Question:

#### 3 · What names a page family?

A family is one template file and the pages it serves. The family resolver (the script that assigns each page to one template) keys families by the template's type, and the plan now writes several templates of one type, so 65 of 123 Buffalo pages vanished from its output and the image assigner gave templates the wrong page lists.

Research: better-than-training · `family-membership.ts` `loadCompositions`, `resolveFamilies`, `image-slot-assignment.ts` assign, `page-assembly.md` step 2, `compute-content-batch-assignments.md` Step 1, `dev-build-emdash` `route-families.ts` and `build-seed.ts`, read 2026-11-21 · the file basename equals the planner unit id and is unique · it kept the type as a label and left the EmDash builder out.

- **3a (recommended)** Key families by the template file name; keep the type as a label; the image assigner joins each template on its own file; page assembly's route parameter sentence names the key. The EmDash builder keeps its own type buckets, recorded for a future report.
- **3b** Rename the type field everywhere so every reader must change, EmDash included. Wider than the report.
- **3c** Refuse two templates of one type. Refuses plans the planner writes on purpose.

```text
3a                         3c
templates/                 templates/
 service-location.json      service-location.json
   -> family service-       service-location-
      location (29)          sanborn.json
 service-location-           -> STOP: two files
   sanborn.json                 share a type
   -> family service-
      location-sanborn (6)
```

Pitfalls avoided: a page in two files still fails naming both files (done-criterion); every existing recording keeps its keys because each file name equals its type there (done-criterion: replays pass unchanged); a consumer built on the old keys rebuilds after the framework update, named in the finding line (signpost 6a).

#### 6 · How do the leaves split and which recordings go stale?

Research: better-than-training · `.claude/hooks/tests/fixtures/composition-spine/recordings/{stage-2,finalize,landing/finalize}` contain the Gate 13 text; held drafts in `issues/chart/assembly-finalize/slots/leaf-drafts/assembly-recordings/`, read 2026-11-21 · three held re-record drafts cover the stale families · no new re-record leaf.

- **6a (recommended)** Five leaves under four owners, no order between them. The held composition-spine re-record grows to stage-2, finalize and landing finalize, blocked by the phone leaf and the family leaf; the held schema-spine re-record waits on the family leaf; the held gate-route-binding re-record waits on the fragment leaf. All stay held on needs row N1.
- **6b** One leaf per report: #748's two outcomes share one leaf and cannot be checked apart.

Pitfalls avoided: re-records run only under an approved grant, each stage at most 2 attempts; stage-2 records before stage-6 because stage-6 reads its output.

Taken (A's picks, 2026-11-21, with focused-check corrections):

3. Family key, 3a (simplicity: one identity, no alias map). Key = template file basename; `templateType` stays a label; image assigner joins each template on its own key; `page-assembly.md` step 2 parameter sentence names the key. EmDash keeps its own type buckets: Off route, recorded for a future report. `compute-content-batch-assignments.md` Step 1 label stays: its classification line already takes the family name from the resolver's `families` key, and an edit would stale client-voice recordings no chart holds. Rejected 3b (wider than #744) and 3c (refuses planned output). Standing dissent: B asks to correct that label.

6. Split and recordings, 6a (signposts 5a). Owners `office-phone-set/office-phone-set` (#742), `recorded-photo-identity/recorded-photo-identity` (#743), `template-family-key/template-family-key` (#744), `form-link-truth/{binding-form-rule, built-fragment-targets}` (#748); no blocked-by among them. Held assembly-finalize drafts: `composition-spine-rerecord` grows to stage-2, website finalize, the whole landing walk (prep, compose, finalize, since `capture-landing-composition.ts` always runs all three and rewrites `recordings/landing/`, B F7), then stage-6 and stage-10; a verified stage-2 is committed before website finalize, stage-6 and stage-10, which consume it (B F7); blocked-by adds `office-phone-set` and `template-family-key`. `schema-spine-rerecord` adds `template-family-key`. `gate-route-binding-rerecord` adds `built-fragment-targets`. Each stage at most 2 attempts; all stay held on needs row N1. Rejected 6b.

Excluded binding decisions: the other picks in forks/contracts.md belong to their own leaves; signposts 1 and 7 do not apply to this leaf.


/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: deterministic checks; proof is the resolver's and assigner's own tests at the CLI and function boundary with synthetic compositions. The page-assembly.md sentence changes a delivered prompt of composition-spine `stage-10` and schema-spine `worker`; the held assembly-finalize drafts `composition-spine-rerecord` and `schema-spine-rerecord` re-record after this leaf lands (pick 6). Signpost 6a: a consumer built on old keys rebuilds after the framework update; no migration, no alias map.

## Held disagreements

- not a decision, the decision stands: against keeping the `compute-content-batch-assignments.md` Step 1 label "(template type name, family pages only)". B: the label misnames the key (slots/map-rebuttal-B.md). Consequence if built as written: the label stays imprecise while the operative line takes the family name from the resolver's `families` key. Raised by B; unanswered by the operator.

## Leaf architecture

Owned surfaces: `family-membership.ts` `loadCompositions`, `resolveFamilies` and the `TemplateComposition` type; `image-slot-assignment.ts` template doc loading and assign join; `page-assembly.md` step 2 parameter sentence; tests.

State the change alters and its consumers: the family key. Consumers: `image-slot-assignment.ts` assign (changed), `compute-content-batch-assignments.md` Step 1 classification (takes the printed key; text unchanged), `extract-template-family.ts` (explicit `--family`/`--composition`; unchanged), `finalize/coverage.md` scope (union of resolved sets), `unit-outcomes.ts` `script_families` (keyed by `review_for`, not by this map), `page-assembly.md` route parameter (changed sentence; existing sorted collision suffix rule kept). Open for the plan: whether any other reader uses `templateType` as a lookup key rather than a label (D final check found none among importers).

Exclusions: dev-build-emdash `route-families.ts` and `build-seed.ts` keep their type buckets (Off route, recorded for a future report); `compute-content-batch-assignments.md` and `content-extraction.md` text; Buffalo data (signpost 6a).
