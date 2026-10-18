# Slot B final-shape check

Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/bw/`. Evidence paths are repository-relative unless absolute.

## F1

agree

## F2

Remaining disagreement: the new finalize proof binds an incompatible component recording.

Draft: `receiving-contract-draft/design.md:35`; `receiving-contract-draft/brief.md:14`.

Evidence: `.claude/hooks/tests/fixtures/declared-surfaces/recordings/components/output/_component-map.json:13`, `:25`, `:76` contain empty `astroComponent` strings. Gate 12 joins each string to the component directory and reads it as a file (`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:274`, `:279`). Running that checker on the proposed recorded service composition with this map exits 1 with EISDIR at line 279. The original composition recording instead bound the composition-spine family map (`.claude/hooks/tests/fixtures/composition-spine/recordings/stage-2/handoff.json:11`). That map and its actual component files pass the same checker with the family directory as asset root.

Change wanted: use the original compatible composition-spine input set for the website finalize run, explicitly retaining its fixture provenance. Keep the separately recorded design-create-components map for the resolver/admission proof. Do not describe mixing the two incompatible sets as a passing finalize case or hand-patch either recording.

## F3

agree with the narrowed base/legal census and explicit referral of the variant chain. The chart must not claim that variant production or the complete offer walk now passes.

## F4

agree with findings-only failure and the added landing proper-noun branch. A new repair loop is unnecessary for this scope. Update the stale `landing-verify/ISSUE.md:4` summary, which still promises that the leaf “routes repairs to the landing writer,” to match the corrected brief.

## F5

Remaining disagreement: the Gate 12 ownership correction is sound, but its new live passing criterion has the same unavailable component input identified in F2.

Draft: `landing-composition/design.md:51`, `:57`; `landing-composition/brief.md:11`.

Evidence: the declared-surfaces component map named by this draft has empty Astro paths, as cited and reproduced under F2. Adding census routes does not supply the component implementations that Gate 12 reads at `check-candidate-bindings.js:279`. The new proof cannot pass merely by changing route discovery.

Change wanted: name a compatible component input set, including the files Gate 12 consumes, and its provenance for the landing capture. If those artifacts require another producer stage, give that stage an explicit owner and prerequisite before requiring Gate 12 to pass. Do not create component files or patch the recorded map inside the proof to conceal the missing producer.

## F6

agree with sharing the pure route calculation and preserving reservation behavior under the narrowed scope. The variant referral retains ownership of the empty-variant rejection.

## F7

Remaining disagreement: the composition recording now joins correctly, but the newly required proper-noun verification recording does not.

Draft: `producer-walk-check/brief.md:14` now requires the fresh copy to pass both writing checks. `landing-copy-verify/design.md:38` still captures verification of the old recorded happy deliverables, and `:52` has no dependency on landing-copy-sequence.

Evidence: `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md:43` through `:52` directs the model to read the phase evidence and compare resolved source-record keys. The deterministic writing checker performs source validation (`.claude/skills/test-verify/scripts/check-writing-pages.ts:57`, `:61`), not that two-phase model comparison. A verdict recorded against old copy does not prove the comparison against newly generated copy. Standing design `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:15` requires model replay from a real run with the relevant input provenance.

Change wanted: make landing-copy-verify depend on landing-copy-sequence and have its already-planned fresh session consume that leaf's fresh copy and evidence. Record that input identity and join it in producer-walk-check, as now required for composition. This needs no additional final-chain model session.

## F8 — new optional-privacy contract

Disagree with treating optional route reservation as permission to omit required copy.

Draft: `landing-census/brief.md:12`; `landing-census/design.md:46`.

Evidence: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:568` requires disclaimer and privacy-policy copy. `.claude/skills/write-draft-landing-copy/SKILL.md:302` lists privacy-policy.md as an output, and `:314` requires legal pages to be written. Conversely, `dev-build-astro/subroutines/prep/offer-reservation.md:85` defines optional deployed-route checks. It does not change the writing contract.

Change wanted: keep both declared legal copy outputs required by the census and make missing privacy-policy.md fail by name. Remove the new absent-optional-privacy passing criterion. Leave the deployment route's optional status unchanged.
