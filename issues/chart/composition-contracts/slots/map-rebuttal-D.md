# Map rebuttal D: composition-contracts

Slot D, 2026-11-21, framework main 0977bcd96b. Read: `slots/map-merged.md` only. Evidence tier for every line below is better-than-training (inspected on main today) unless marked.

## Points where slots differ

### 1. M2 fix site: O3 publisher. Final.

Reason: O1 (composer prose) fixes one writer and leaves two that write a legal value the publisher refuses.

- `design-create-compositions/subroutines/targeted/missing-slots.md` writes `media_path: <assigned.source_identity>`, a pool `source_path`. The next `assign` labels it `reviewed` (`_shared/scripts/image-slot-assignment.ts` custom fill branch) and the publisher throws. Step 6b prose cannot reach this writer.
- O1 also changes the compose prompt of four recordings. O3 changes none.

On B's provenance concern: O3 does not weaken the bundle lane. A path inside the bundle still needs its provenance binding (`.claude/hooks/tests/site-media-publisher.test.ts:761` stays as is). The new lookup accepts only a path that `photo-map.json` records, with the hash that the same entry records for that path. That record is the pool's own provenance. A path no record names still throws (`site-media-publisher.test.ts:897`).

Correction to my own map (F2, second writer). I cited `.claude/workflow/orchestrator/input-resolution.md:150` for direct mode. Step 2.6 there lists the skills it sets `media_path` for, and design-create-compositions is not in that list (`input-resolution.md:146`). What does hold: the skill declares a `media_path` input (`design-create-compositions/SKILL.md:63`, `build/page-composition.md:22`), and its canonical path is the managed pool (`.claude/workflow/skill-dependencies.yaml:225-234`). So the direct-mode writer is supported by the declared input, not by an observed orchestrator write. Mark it "declared, not observed". The pick does not depend on it: Buffalo's observed case and the missing-slots writer are enough.

### 2. M1: union of office set and `--phone`. Final. The record arms the rule.

Reason: "record wins" false-fails a correct main number that no office carries.

- The main phone lives only in prose (`business/info.md`). `facts/gbp-profiles.yaml` holds per-office phones only (`admin-add-business-records/scripts/business-facts.ts` `GbpOffice.phone`).
- A business whose main line is a toll-free or tracking number has a correct number in copy that is in no office row. Under "record wins" Gate 13 fails it, the composer cannot fix it, and the record is operator-owned. That is the same loop as #742 with a different number. Tier for the toll-free case: model-knowledge. Buffalo does not show it, because its main number equals two office numbers.

What I concede to B: the union keeps one agent-typed value. An agent can pass a wrong third number by typing it as `--phone`. It is one scalar, a comma list fails loud, and Gate 13 text names its source. Full removal needs a structured main-contact record, which is a new seed (my Q6), not this chart.

The record arms the rule when the business-data flag is given, with or without `--phone`. A rule the agent can switch off by leaving out a flag checks nothing (`design-create-compositions/scripts/check-candidate-bindings.js:376-378`).

### 3. M3: I withdraw the rename. Keep `templateType`, add the key. Emdash out, as a seed.

Reason: A read both emdash files and found their own bucket model. A rename forces a change in a builder no seed reports, which widens the leaf past its outcome.

Conditions for the family-key leaf:
- The printed `families` map and the in-process join in `image-slot-assignment.ts` assign mode use the new key. No astro-lane reader joins on `templateType`. Proof is the two-file fixture through `assign`, not typecheck.
- The loader comment "templateType (lowercased) wins over basename" (`_shared/scripts/family-membership.ts` `loadCompositions`) is rewritten, because emdash still imports that function.

My L4 leaf is dropped. The emdash collision (first file wins in `route-families.ts`, last wins in `build-seed.ts`) goes to Off route as a seed, so it is recorded and not silently left.

## Other disagreements

### M4: "delete the Props sweep" should be "restrict it to required props"

A's grep confirms my R19: no other rule in `candidate-binding.js` catches a required `action` or `submitLabel` that the binding neither shows nor binds. Deleting the sweep removes the only catcher. `lib/action-check.js` `action-missing` fires only on a cta-role section.

- The false findings in #748 were all on optional props (seed "Done when": "an optional `action?`/`submitLabel?`").
- The Props shape already carries the flag (`_shared/libraries/component-loader/index.js:153` `required: !member.optional`). The href branch already uses it (`candidate-binding.js:920`).
- So the sweep keeps one condition: skip a prop that is not required. A required prop cannot be optional per variant, so the "one component, form and formless variants" argument does not apply to it.

Under 3a this is where main contradicts the lead agent's pick. Done-criterion with one right answer: a required action or submit prop that is unbound and outside `outside` still fails. Cost: one condition and one fixture. `isForm` stays binding-side as agreed.

### M1 recordings: no disagreement, one withdrawal

A's grep is right. `hooks/tests/fixtures/declared-surfaces/recordings/composer` names the validator file but holds no "Gate 13" text (my grep today). I withdraw the declared-surfaces part of my Q2. The composition-spine widening stands.

### Dropped facts worth keeping

- M2: after O3 the remaining `SITE_MEDIA_DERIVATIVE_MISSING` case names an identity and no producer skill (my Q3). It is written in design and refused in dev-build-astro prep.
- M3: a consumer built on the old key has `src/data/_approved/<family>/` folders and route files under old names. Under 6a the finding line names the re-copy and rebuild (my R13).
- M5: dev-build-emdash runs the same gate (`dev-build-emdash/verification-gates.json:113`). Server-rendered pages have no built file, so the fragment check skips them silently (my R25). State it in the leaf.

## No disagreement

M5 pick and pitfalls. The split at five leaves. The recordings section for the family-key, fragment, media and form leaves.

## What matters most

Two changes to the merged map: M4 should restrict the sweep to required props instead of deleting it, and M3 drops my rename so emdash stays out of the chart as a seed.
