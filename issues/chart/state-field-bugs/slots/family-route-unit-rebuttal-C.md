# Rebuttal, slot C: family-route-unit merged notes

Disagreement-only. Accepted without restatement: Q1 (a); Q3 (a) — `forms-provision.md` Step 1 gives a template form one key whose `routes` are all `pages[]` members, so per-member selection covers a case that cannot arise; the Q4 budget-form correction.

## D1 Q2: bare family key silently drops units

Claim: A's option (a), the bare composition key as the family `unit_id`.

Evidence: scratch run, since deleted. Seeded a manifest with two units both `unit_id: services` — custom hub at `src/pages/services.astro`, family at `src/pages/[...service].astro` — then `CLAUDE_PROJECT_DIR=<seed> bun .claude/skills/_shared/scripts/batch-lane.ts fit manifest.yaml _batch-assignments.yaml dev-assemble-batch`. Output: `batch=1 pages=6 size=160096`, exit 0, no error. `validatePartition`'s `byId` map overwrote the first row; coverage passes because both rows share the assigned id.

Nothing upstream catches it either. `resolveFamilies` in `family-membership.ts` errors on `CUSTOM_AND_FAMILY` only when the *same census unit* is claimed by both; `custom/services.json` claiming hub unit `services` beside `templates/services.json` claiming disjoint members is legal in every check (`DUPLICATE_ROUTE` does not fire — hub `/services/` and members `/services/<x>/` differ). This is the korvat shape that filed #649: a hub plus a same-stem family.

Consequence if (a) is built: the hub page is never assembled, no gate errors at dispatch, and the first sign is a missing page downstream — if anything catches it at all. A's "no file-name use of `unit_id`" answers a different question: the collision needs only the shared id. `family:<key>` costs one prefix and has precedent (`site-review:<cause>`).

## D2 Q4: the producer-local re-record buys no proof

Claim: A's addition — give the capture family two *planned* members, which re-records `producer-local`, a second paid session.

Evidence: the proof chain does not need it. Under Q1 the family members' facts are entries in the prep-written `schema-facts.json`, a hand-staged capture input — they do not need to be planned routes. The injector stage for planned routes already runs real in `schema-spine.test.ts` stage 5 over the recorded local plan, and the post-build `schema-conformance` gate checks planned routes only (`page-assembly-finalize.md` Step 9, stage 9 of the spine). What the worker recording must prove is the model-written route importing facts keyed by member route inside `getStaticPaths`; the facts rows for those members are fixture data either way. The existing local plan (`family/facts.json` binds only `/`, `/services/drain-cleaning/`, `/contact/`, `/thank-you/`) already exercises every schema assertion stages 6–11 make; the family's schema coverage adds nothing the plan binding does not already pin.

Consequence if built: a second paid launch re-capturing a currently valid recording to prove producer behavior this leaf does not change — `test-audit-technical-seo` route planning is untouched. It also doubles the failure surface: producer first, worker after, each gated on a clean tree.

## D3 Q1 (a) contradicts the standing lock and the merged notes do not say so

Claim: the merged notes present Q1 as a free design choice.

Evidence: the r3 final shape (Q3 `· #649` of `slots/state-field-fixes-final-shape-r3.md`) is verbatim: "the batch lane reads either inline `schema_facts` or `schema_facts_path` so published manifests keep working." Option (a) deletes the inline read entirely. I now agree (a) is correct — the back-compat protects only custom-only or mid-repair runs, since no old-shape manifest could ever assemble a family (that inability is the seed) — but the lock is operator-grade text.

Consequence if unnamed: check slots reviewing against the r3 text flag (a) as a lock violation, bouncing the leaf into a repair round over a decision already made. The fix is free: a dated correction on the final shape, as the shape's own `[corrected, ...]` entries already do.
