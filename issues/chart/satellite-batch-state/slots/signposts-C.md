# Signposts missed angles (slot C)

## M: Missed signposts questions

1. **Producer narrowing vs. added checks.** When satellite defects escape to the human gate, narrow the producer or add downstream checks?
   - Options: (a) Narrow producers first (drop message-less contact profiles, lower renderer `:hover` specificity, ease 10-way visual novelty) and add checks only where producers cannot prevent it; (b) Keep variety and add programmatic/LLM gates per class; (c) Deterministic save/build probes only.
   - Steers: #866, #867, #869, #870, #868. Unsettleable: trades variety and external-image freedom against review churn, false rejections and save cost.

2. **Bounding opposing quality loops.** When two stages break each other's invariants—copy review vs. cross-site verify (#868), variety vs. topic fit (#870)—how does the loop close?
   - Options: (a) Single-direction pipeline where the later stage preserves the earlier invariant; (b) Scoped loopback on changed units only; (c) Merge competing rules into one pass.
   - Steers: #868, #872 (final outcome owner), #870. Unsettleable: both directions occurred (#868: 46/118 post-verify defects vs. 3 post-review repeats; #870 off-topic motifs vs. #575/#536 convergence).

3. **Paid re-records for fingerprinted rules.** With N5 supplied, may leaves change rules invalidating committed recordings (`PHOTO_RULE_IDENTITY`, `network-plan.md`, blueprint order)?
   - Options: (a) Allow paid re-records inside `paid_budget` in dedicated leaves; (b) Only when free proofs cannot suffice; (c) Free proofs only.
   - Steers: #868, #869, #870, any #865 host probe. Unsettleable: 30-session/day `paid_budget` is shared with active `issues/open/` leaves.

4. **Consumer contract for `test:factory-update`.** Must history-pinned fixtures pass in consumers that fetched `tamdomasource/main`, or are they framework-repo-only?
   - Options: (a) Consumer-safe: skip unless pin is on consumer history, or synthesize commits; (b) Restrict history-pinned fixtures to framework checkouts.
   - Steers: #864 (all five `requirePinned` callers). Unsettleable: distribution policy, not code fact.

## S: Last session's signposts to change

- **2:** Keep satellite build/review site-scoped; clarify content rewrites/repair outcomes (#868, #872) stay unit-scoped.
- **6:** Drop the obsolete `merge-suite-truth` HEAD-measurement clause; keep merge-gate policy.
- **7:** Replace #852/#853/#855 specifics with #871's boundary: read-only public DNS or recorded fixtures, never host resolver state or zone writes.
- **8:** Drop everis/gill/Buffalo names; keep "new walks only."
- **9:** Rewrite order: (1) #865 stop-recovery (blocks any forked phase under load), (2) #868/#872 content-lane order/outcomes, (3) fit fixes (#866, #867, #869, #870), (4) #871, #864.

## N: Foreseeable operator-only needs

- No new API keys (#871 DoH is unauthenticated; N5 supplied).
- **#869 fixtures:** Testing anatomy rejection on real broken images needs operator permission to import sanitized images from `MDConsultingNY/essex-union-podiatry` or an image-generation grant outside `paid_budget`.
- **Budget contention:** Active `issues/open/` leaves share the 30-session/day `paid_budget`; operator priority is needed if this session adds paid probes/re-records.

## D: Dropped, delivered or covered

None of #864–#872 is delivered on HEAD (`5351fc6f3f`) or covered by `issues/open/` or recent charts:
- `#864`: `requirePinned` (`fixture-harness.ts`) still runs `cat-file -e` only (5 callers).
- `#865`: `recheck-completion.ts` still refuses start-only ledgers (`SubagentStop` timeout `8`); `open/walk-stop-truth/` covers running shells and missing logs (Off-route #848/#858), not timed-out stop hooks (overlap watch: `subagentstop-skill.ts`).
- `#867`: `styles.ts` still emits `.text-role-link:hover`; `satellite-design-fit` landed prepared-preview Playwright checks (`pinned-renderer-check.ts`), reusable here.
- `#866`, `#868`, `#869`, `#870`, `#871`, `#872`: verified open on HEAD (`cf-transport` has #608 DoH unused by `resolveNs`).

## G: Four-chart grouping changes

- **Split #865 out of `satellite-batch-state`.** `#868`/`#872` share the satellite content lane (`satellite-network-v2.md`, `write-satellite-batch`, `unit-outcomes.ts`, `supersedeReviewedPages`). `#865` is a repo-wide hook-lifecycle mechanism (`recheck-completion.ts`, `subagentstop-skill.ts`, `settings.json`) that hit `network-rendered-review` and affects every forked skill.
- **Consider splitting `satellite-fit-checks`:** `#866`/`#867` are deterministic free-proof contracts; `#869`/`#870` are LLM visual-fit rubrics with variety-loop and recording-churn risks.
- **Keep #871 and #864 standalone:** each has one isolated mechanism.
