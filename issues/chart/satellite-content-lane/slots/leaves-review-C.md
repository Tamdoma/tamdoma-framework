# Leaves review: slot C

Two disagreements, both in render-evidence-contract. The other four leaves agree, including the adopted corrections: the existential per-page check in refuse-unlandable-facts resolves my D1; the sidecar corrections in script-outcome-sidecar (validate-log-route, pretool-skill DONE read, matchHaltSignal skip) are each backed by the real hook code; the completion-hook cleanup and `.temp/` write analysis in per-batch-scratch resolve my D2, and criterion 2 proves the admission question at the hook boundary instead of assuming it.

## R1-render: deleting the prose glosses loses meaning the schema does not carry, reproducing #879 for claim_bindings

The brief says the renderer prints fields "from `write-satellite-content/data/page-evidence.schema.json`" and the hand-copied field lists in write-satellite-batch SKILL.md, quickref.md and repair-page-procedure.md "are deleted". But the schema carries shapes only, no semantics. Verified on main: `page-evidence.schema.json` `$defs.claim_binding` and `$defs.anchor_judgment` have no `description` keys anywhere; `dossier_ref` is just `kind` enum plus a free `key` string.

The meaning lives only in the prose marked for deletion. write-satellite-batch SKILL.md section "Work" states what `dossier_ref.key` must be per kind — the fact claim text for `kind: "fact"`, the literal kind string for `google_rating` and `google_review_count`, the ranking criterion name for `ranking_evidence` — and names the `claim_binding_unknown_fact` assembly failure on any other key. quickref.md section "Writing brief" states `topic_bindings` `passage` must equal the printed text. The schema expresses none of this; a renderer reading the schema cannot print it.

Consequence: after this leaf a worker knows `claim_bindings` entries have a `dossier_ref.key` string but not what the string must be. It guesses or iterates on assembly errors, which is exactly the failure #879 reports, moved from `anchor_judgments` to `claim_bindings` and `topic_bindings`. Criterion 1 still passes because it only checks field names are listed.

Exact correction: the semantic sentences are not hand copies of the schema, they carry information the schema lacks, so they are out of scope of the deletion. Either they move into the schema as descriptions the renderer prints with the fields (one home, signpost 1a), or they stay as prose and only the pure shape copies are deleted. The done-criteria should then require the rendered context to carry the `dossier_ref.key` rules, not just the field names.

## R2-render: no done-criterion covers the swap-repair hash variant, and one unmoded command would be wrong for it

write-satellite-batch SKILL.md section "Work" carries two hash commands because they differ in behavior, not just spelling: the create/review path re-injects the brief's body client link before hashing, and the swap-repair variant hashes the published body as-is because re-injecting on an already-linked page miscounts dilutor placeholders and crashes `DILUTOR_COUNT_MISMATCH` (stated verbatim in the SKILL.md text). The brief replaces both with "one committed command" and criterion 3 tests only "the existing assembly fixture body", which is the create path.

If the one command implements the injecting behavior, every swap repair unit hashes a body assembly will not accept, or crashes, and no criterion catches it because criterion 3 never exercises the swap path. The repair round that produced half the batches in the report run (19 of 57) is exactly where swap repairs occur.

Exact correction: the command takes an explicit mode (or the design's "submode" wording is made binding) and a done-criterion proves the no-injection variant against a fixture whose body already carries the injected client link, asserting the printed hash equals what `assemble-page.ts` accepts for the swap repair.
