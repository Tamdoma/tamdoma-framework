# Rebuttal: satellite-identity-spread merged map, slot C

All sources read 2026-10-21. Tiers as in map-C.

## Agreed evidence

1. Correction on attribution, not content: map-C claimed the `local_qa` template match and 12-entry QA pools, not that `patient_teacher` holds "Patient" and "Plain". The claim is true. I verified it today in `.claude/skills/arch-define-entity/data/name-pools/patient_teacher.json` (descriptors). Better-than-training.
2. The merged map names one peer reader. There are two. `network-plan.ts` `peerState` and `site-draws.ts` `peerDrawState` both read the peer `persona.json`, and the preview one takes only `persona_id`, `brand_archetype`, `temperament` (`site-draws.ts:177-188`, `peerDrawState`). Whichever side allocates or certifies names, that side's peer reader must start carrying `business_name`. If both do, both must. Better-than-training.
3. No disagreement on the rest. The merged line that the operator already rewrote and re-synced the skinsation network by hand (INTAKE #325 Observation) removes my map-C R6 operator step. Operator tier.

## Fork N1 Q1: which names count as too close

Disagreement with the standing A-vs-C framing in `## Where slots differ`. The operator text settles most of it: near-identical means "same words apart from one adjective" (INTAKE.md:49, #322 Expected behavior). Operator tier. That is A's final-string word rule. My structural key (topic plus fixed tail) is stricter than the report asks for, and in a one-topic network it would allow only one site per topic-and-tail combination, wasting the 12 descriptors that exist to differentiate them. I withdraw it as the primary rule.

Two points I still hold against the merged wording:

1. "Compare final strings after compaction" is listed as a separate B line. It has to be inside the rule, not beside it. `compactBusinessName` truncates past 64 characters by dropping trailing words (`generate-persona.ts`, `compactBusinessName`), so two structurally different renders can become equal or one word apart after compaction. Better-than-training.
2. A's rule as stated does not decide two cases the pools actually produce. Legacy-pool descriptors and stems are two words each (for example `clinical.json` descriptors "Trusted Metric", "Clear Standard"). Swapping a two-word descriptor changes two tokens while the rest of the name stays identical, so an exactly-one-word rule passes it. Names of unequal word count are also undecided: is an inserted word a clash? Better-than-training for the pool shapes. These need the positive and negative examples B asks for, written before handoff, and the two-word-descriptor pair must be one of the examples.

## Fork N1 Q2: reservation, and A's preview move

I accept A's move of name allocation into the shared preview. My map-C generator-first lean missed the second consumer.

Evidence for it: `parityGate` in `build-pools.ts` states its contract as "Fails exactly when network-plan's draws would fail on the same pool bytes" (`build-pools.ts:779`). `previewSiteDraws` already runs `assertIdentityPoolFits` as a pre-run check (`site-draws.ts:462-466`), so pool-capacity failures were deliberately put in the preview even though identity selection stays in the generator. Contact slugs are already allocated there with reserved and excluded sets and a retry (`site-draws.ts:209-218`, `drawContactSlug`). In build mode the candidate pool bytes are materialized under a scratch artifact root so the preview resolves the exact set a write would commit (`build-pools.ts`, parity gate comment in the build path), so the frozen `name-topics` the name draw needs are available to it. All better-than-training.

Disagreement is with the merged map presenting this as a relocation. Four costs are unstated:

1. The preview cannot render today's name. `assignPersonaCell` returns a `PersonaCell` with no seed, and `deterministicSeed` plus `canonicalBlacklist` are internal to `generate-persona.ts` (`assignPersonaCell`, `canonicalBlacklist`). The move needs a shared exported name-render or name-assign function in `generate-persona.ts`. Copying the renderer into `site-draws.ts` following its "verbatim from network-plan.ts" precedent (`site-draws.ts:205`) would create two renderers that can drift, and the non-clashing-names-stay-byte-identical criterion would then rest on copy discipline. Better-than-training.
2. The preview cannot see overrides yet. `effectivePreviewSite` returns only `site_id`, `site_type`, `target_city`, `region` (`site-draws.ts:145-156`). Allocating in the preview includes plumbing `business_name_override` into the preview site shape, and overrides of sites later in config order must be pre-reserved before earlier generated draws, or a generated name can take a later operator-set name and the halt arrives on the wrong site. Better-than-training.
3. Parity must grow. `network-plan` halts `PLAN_DRAW_MISMATCH` on `persona_id` and archetype only (`network-plan.ts:816-819`). If the preview draws the name, that check must include `business_name`, or preview and written persona can disagree silently. Passing the drawn name in through the existing `business_name_override` input erases the operator-set versus drawn distinction inside the generator, so override-clash halts must be decided where the origin is still known (preview or network-plan), not inside `generatePersona`. Better-than-training.
4. Q1 and Q2 are not independent, and the merged map treats them as separate questions. Under A's final-string word rule, name-space feasibility cannot be count-asserted the way identities are, because it depends on the rendered strings. The preview then has to actually render every name to certify the network, which is the full move. Under a parts-based rule a capacity assertion in the preview plus allocation in the generator could have kept `--check` honest. Picking A's Q1 rule is what forces the strong form of A's Q2 move. That coupling should be written into the fork so a later reader does not try to split them.

One qualification on A's parity claim: it is already scoped, not total. `network-plan` can halt inside `generatePersona` today on failures the preview never reproduces, for example the identity draw still colliding after its retry (`network-plan.ts:802-809`). So the honest claim is narrower: pool-dependent draw failures belong in the preview by precedent, and name exhaustion is one. That is enough to carry the move. Better-than-training.

No disagreement on override-clash halts, named exhaustion errors, byte-identical non-clashing names, or pool enlargement being separate.

## Fork N2: identity fit

Q1 no disagreement on the pick. One attribution correction: "Drop `topic_focus`: (C reject)" overstates map-C. I listed it as an option whose cost is a persona schema change reaching every frozen-persona reader. My position is out of this leaf's scope, not rejected in principle.

Q2 no disagreement. My standing-fixture position is recorded accurately in `## Where slots differ`.

## Split

No disagreement. The preview move widens the names leaf to `_shared/scripts/site-draws.ts` and the `build-pools` parity tests, but it shares no file with a data-only identities leaf, so parallel leaves with no dependency still hold.

## Off route

No disagreement.
