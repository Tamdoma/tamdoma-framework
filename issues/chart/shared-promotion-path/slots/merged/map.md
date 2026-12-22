# Merged: map (shared by shared-promotion-path, ia-route-parse, eyebrow-h1-claim)

Skipped batch (one consultant return, no relabelling): seat B, address t6tb, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-21-40-833Z_ad6ae02f-e873-4c46-8035-d462f42336e2.jsonl, collected 2026-12-18T22:29Z. Points tagged B (slots/map-B.md) and A (slots/map-A-note.md). origin/main e7a086156c. Paths start at `.claude/`.

## #1086 shared-promotion-path

- M1 trace: a direct targeted handoff names `deliverable_dir` at the shared root; the schema allows it (`workflow/orchestrator/handoff-schema.md:233`); `targeted/apply-change` edits in place; verification reads the declared shared files and passes; `promoteSharedDeliverableForHandoff` calls the workspace-only `deriveSharedDeliverableRoots` and refuses before reading the record (`hooks/infrastructure/shared-promotion.ts:176-187,380-404`). [A, B]
- M2 option a, pick: recognise the shared spelling only at promotion, as an edit to an existing promotion. Map it to its local counterpart with category, name and nested suffix; return already promoted when the record names this workspace's local root, no local payload, no strays, obligations present; no first move, replace, record rewrite or archive advice from a shared declaration. Missing root, absent/unreadable/foreign record, missing output or no workspace still refuse. Keep `deriveSharedDeliverableRoots` local-only. Cost: one branch. [A, B]
- M3 option b: derive accepts both spellings for every caller. Cost: the replace branch can move stale local output over the in-place edit, and archive advice could move an edited unrecorded root. [A, B]
- M4 option c: refuse the shared spelling at handoff validation. Cost: no legal handoff for an in-place edit of a promoted deliverable, since the write window follows `deliverable_dir`. [A]
- M5 pitfall, local payload beside a shared edit: refuse with no change, naming both roots; reuse `localSubtreeHoldsOutput` and `localEntriesOutsideRel`. Ordinary local reruns keep replacing. [A, B]
- M6 pitfall, relative inventory: verification joins relative log outputs to `inputs.output_path`/`output_dir` (`hooks/infrastructure/deliverable-verification.ts:276-289,381-389` `outputRootsOf`); the already-promoted obligation check (`shared-promotion.ts:509-514`) does not, so a relative file can pass verification and fail promotion. Reuse `outputRootsOf` there. Checked by A 2026-12-18. [B]
- M7 verification and checkpoint already read the shared files; unchanged. Archive script stays local-only and keeps refusing a shared declaration (`hooks/scripts/archive-unrecorded-shared-root.ts:64-67`, checked by A). [A, B]
- M8 leaf: one. Proofs in `hooks/tests/shared-promotion.test.ts` and `hooks/tests/promotion-recheck.test.ts`: shared direct handoff completes with marker, record, consumers, edited bytes and siblings unchanged; nested edit and recheck; relative inventory; refusals for missing/foreign record, local payload, absent artifact; archive refusal with no move; existing local replacement tests kept. [A, B]
- M9 Off route: a shared root promoted from another workspace keeps its "different origin" refusal. [A]

## #1088 ia-route-parse

- M10 trace and cause: the `iaRoutes` regex in `skills/design-create-compositions/scripts/check-candidate-bindings.js:283-289` needs a trailing slash then `|` or `)`. The IA contract writes slash-free routes by default (`skills/arch-create-ia/kit/contracts.md:224`), so default-policy routes are missed, and links in a Notes section are taken. The backtick line is not a contract row. Probes: A scratch 2026-12-18, B in memory. [A, B]
- M11 copies: `skills/dev-build-astro/scripts/check-extracted-entries.js:227-234` (used at `:1051-1052`, secondary links at `:783,877-885` compare normalised targets) and `hooks/tests/composition-spine.test.ts:219-239`. [A, B]
- M12 one change, no fork: both CLIs take routes from `skills/arch-create-ia/scripts/ia-tree.ts` `parseIaRows`, normalised before the union, parsed once outside the unit loop; both regex copies deleted; the spine reads through the same reader. Rejected: widen the regex; read page-plan.yaml. [A, B]
- M13 input states: omitted IA, `-` and a nonexistent file give zero IA routes as today (census passes `-`); a supplied malformed IA surfaces `IaTreeError`. [A, B]
- M14 fixture cost: all 48 `skills/dev-build-astro/test/check-extracted-entries/*/ia.md` lack `## Page Hierarchy` (seven distinct contents); convert them keeping their route sets; other tests pass copies directly (`hooks/tests/extracted-entries-regressions.test.ts`, `joint-step-order.test.ts`, `thin-composition-gates.test.ts`, `landing-label-coverage.test.ts`). [B]
- M15 leaf: one, owning reader use, both CLIs, spine and fixtures. Proof: a route absent from writer and census in both URL policies resolves; a Notes-only link stays unresolved; no IA and malformed IA; a secondary link; the extraction fixture runner after conversion. [A, B]
- M16 the reported consumer line stays unknown; the consumer fixes its IA row (signpost 4a). [A, B]

## #1087 eyebrow-h1-claim

- M17 trace: with a plan the hero heading takes the plan H1 and claims nothing (`skills/dev-build-astro/scripts/lib/page-data/derive.ts:572-580`); scalar claims exclude level-1/2 headings (`:744-747`); the eyebrow stays empty. [A, B]
- M18 close, pick: the writer contract forbids a `#` line (`skills/write-content/kit/contracts.md:264,295`); no current producer writes one (website blueprints, write-batch, writer-brief, core-contact, custom-page checked by B). Written as a paragraph, the same ref fills the eyebrow (B in-memory probe: `heading: Kontakt`, `eyebrow: Javite nam se`). [A, B]
- M19 rejected build: make a displaced H1 claimable; renders obsolete titles silently and gives `#` a meaning the contract forbids. [A, B]
- M20 different mechanism, observed: with two paragraphs, binding order heading/body/eyebrow moves both paragraphs into body and leaves the eyebrow blank with no error (`derive.ts:483,714-716,749-775`; `skills/_shared/libraries/binding-resolution/index.js:164-204`). Not needed by this outcome; to be filed. [B]

## A's leaning

Agree with every point above. #1086 option a with M5 and M6. #1088 the one change with M13 and M14. #1087 close, file M20.

## Not carried

- none

## Open questions

- none

## Where positions differ

- none

## Rebuttal: map-rebuttal (2026-12-18)

Skipped rebuttal batch (one return): seat B, address t6tb, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-18T22-21-40-833Z_ad6ae02f-e873-4c46-8035-d462f42336e2.jsonl, collected 2026-12-18T22:30Z. Source: slots/map-rebuttal-B.md.

- B on M8: the archive proof must seed an existing unrecorded shared target with edited bytes and assert refusal with bytes intact; the current test names a missing directory (`hooks/tests/promotion-recheck.test.ts:914-925`). Outcome: carried into the leaf's proof.
- B on M12: there is a caller fork. check-extracted-entries is skipped by the website lane (`skills/dev-build-astro/subroutines/phases/content-extraction.md:253`); switching it to the contract parser costs 48 fixture conversions, keeping the scan keeps two meanings of a known route. Outcome: carried as a fork in ia-route-parse.
- B on M13: `parseIaRows` throws for a missing hierarchy or a recognised short row but skips non-row lines inside a hierarchy; promise only that. Outcome: carried, M13 narrowed.
- B on #1087: no disagreement.
