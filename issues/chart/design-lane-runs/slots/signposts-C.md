# Signposts Angles — Slot C

## Missed Questions

1. **Recorded-pin test & effort-oracle policy.** `issues/chart/design-lane-runs/forks/seed-decision-734.md` (locked) updates slot count to 11 in `.claude/hooks/tests/skill-effort-pins.test.ts` and moves `declared-surfaces.test.ts` + `media-intake-spine.test.ts` to recorded pins. `issues/seeds/729-write-review-copy-website-review-spends.md` *deletes* the oracle tests in `skill-effort-pins.test.ts` and `validateV2SkillPins` in `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, moving `client-voice-spine.test.ts` + `local-area-facts.test.ts`. Eleven more test files (`composition-spine.test.ts`, `finished-site-review.test.ts`, `schema-spine.test.ts`, `writer-proof.test.ts`, `csp-spine.test.ts`, etc.) still assert live `skillPin(...)`.
   - *Options:* (a) Narrow: migrate only the 4 tests broken by #734/#729 and keep `skill-effort-pins.test.ts` per #734; (b) Systemic: migrate all recorded-session tests and make `.claude/workflow/scripts/contracts-verify.ts` the sole oracle (requires Fix-bar correction to #734).
   - *Steers:* #734, #729, `contracts-verify.ts`, `skill-effort-pins.test.ts`, future pin moves.

2. **Cross-network operator state vs per-network config.** #730 (`issues/seeds/730-satellite-provider-research-ranked.md`) and #732 (`issues/seeds/732-satellite-editorial-identities-repeat.md`) share one cause: isolated client repos lack operator-wide state. The framework already has a cross-repo D1 ledger (`.claude/skills/_shared/libraries/hosting-ledger/index.ts`). #732's patch (pool 20→40 + manual `excluded_identity_ids`) exhausts after 4 of ~35 operator networks.
   - *Options:* (a) Offline per-network config exclusions only; (b) Operator-level shared ledger/registry (e.g., `tamdoma-hosting-ledger`) plus non-finite/cross-network-unique identity surfaces for #732.
   - *Steers:* #730, #732, satellite config schema, D1 hard limits, adopting vs redesigning #732.

3. **Scope breadth across shared code paths (dropped from prior signpost 5a).** `issues/chart/writer-follows-spec/forks/signposts.md` set one mechanism per shared code path. Five seeds hit this: 10 positional skills carry `output-type: log` (`.claude/skills/admin-activate-{partner,workspace}/SKILL.md` + 8 `admin-satellite-*` skills, #738); 12 skills share `.claude/skills/_shared/subroutines/targeted/apply-change.md` (#731); `.claude/hooks/validation/validate-spec-path.ts` repeats `([a-z0-9-]+)` on `workspace`, `category`, and `shared category` deliverables (#735); `write-review-copy` serves 4 lanes (`website.md`, `landing.md`, `pitch.md`, `satellite.md` in `.claude/skills/write-review-copy/subroutines/lanes/`, #729).
   - *Options:* (a) Generalize across every caller/lane on the shared path; (b) Fix only the reported skill/lane/pattern.
   - *Steers:* #729, #731, #735, #738, #739, #741.

4. **Coupling to the 5 open charts parked on paid-launch approvals.** `issues/chart/place-pages/CHART.md` (#719) and `issues/chart/writer-follows-spec/CHART.md` (#721/#722) hold waiting drafts touching `.claude/skills/write-content/libraries/writer-brief.md`, `.claude/skills/test-verify/scripts/check-writing-pages.ts`, and `write-review-copy/subroutines/lanes/website.md`—the exact files #724 and #729 edit.
   - *Options:* (a) Block #724 (and #729 prompt/review edits) behind waiting #719/#721/#722 leaves; (b) Land independently on `main` (stripping unmerged #722/#710 hunks from #729) and absorb later rebase/re-record churn.
   - *Steers:* #724, #729, #731, chart order, cross-session `blocked-by`.

5. **Lock authority & "fight holes" rule.** Does last session's Fix-bar correction grant cover the 4 locks (#724, #734, #735, #736), and does #729's prose ("Plan M1-M4 was approved by the operator", no `seed-decision-729.md`) count as decision-named under A's signpost 3?
   - *Options:* (a) Only `seed-decision-*.md` locks (Fix-bar corrections allowed); #729 prose is evidence; (b) Treat #729 M1–M4 as a soft lock permitting `repeated-passage`.
   - *Steers:* #729's gate/pin/deletions, #734/#729 reconciliation.

## Grouping Problems

- **#736 misgrouped in `completion-log-stops` → move to `design-lane-runs`.** `issues/chart/completion-log-stops/forks/seed-decision-736.md` edits only `.claude/skills/test-audit-design-impeccable/SKILL.md` and `subroutines/phases/whole-skill-default.md`, never `.claude/hooks/posttool/skill-completion.ts`.
- **#731 mismatched in `completion-log-stops`.** `issues/seeds/731-write-content-apply-change-runs-skip.md` is a subroutine skip in `write-content/subroutines/targeted/apply-change.md` (hook rightly blocked `NO_LOG`), unlike #738/#739 where `skill-completion.ts` false-positives on contract-compliant runs.
- **#734 (`design-lane-runs`) vs #729 (`review-copy-cost`) collision.** Both edit `skill-effort-pins.test.ts` (contradictorily), `contracts-verify.ts`, and recorded-pin tests. #729's diff also bundles `agent-ledger.test.ts` `factNames` sorting and stale `package.json` `--isolate` edits (absent from `main`'s `package.json`) belonging in `test-run-fixes` or dropped.
- **#729 is a 5-defect bundle.** `issues/seeds/729-write-review-copy-website-review-spends.md` mixes: `repeated-passage` + `lanes/website.md` + `writer-brief.md`, 4-lane Opus→Sonnet pin move, review edits voiding writer outcomes (`.claude/skills/_shared/scripts/batch-lane.ts`), rogue 20-subagent fanout/orphaned `/tmp/wrc` waits, and oracle-test deletions.
- **#723 and #740 in `test-run-fixes` share no mechanism.** `issues/seeds/723-bun-test-commands-written-with-a-bare.md` is brief/command authoring (`learnings/LESSONS.md`), while `issues/seeds/740-foundation-split-acceptance-each-split.md` is test isolation in `.claude/hooks/tests/foundation-split-acceptance.test.ts`.
- **#741 and #735 are general hook infrastructure.** `.claude/hooks/infrastructure/handoff-resolver.ts` and `validate-spec-path.ts` serve all producers; #741 pairs with #733 causally only.

## Lifetime Risks

- **Host paid-launch block parks #724/#729:** `issues/chart/place-pages/CHART.md` and `writer-follows-spec/CHART.md` show paid captures stalling unless deterministic code leaves split from re-record leaves.
- **Stale consumer diffs poison `main`:** #729's diff bases on Buffalo `33ddfafc` (predating `f84bcd4d3`–`a44088fdd`) and leaks unmerged #722/#710/#720 lines (`"length is never a finding"`, `pest_town_facts`, `serving_office`, `reviews[]`) into `lanes/website.md` and `content-writing-coverage.md`.
- **4-lane regression from #729 Sonnet pin:** Tested only on already Opus-cleaned website pages, yet shifts `landing`, `pitch`, and `satellite` too.
- **#732 finite-pool churn:** Growing 20→40 shifts pinned draw hashes (`plumbing-plan-baseline.json`, `topic-ownership-absent.test.ts`) yet exhausts at network #5 of ~35.
- **#740 vs `main`:** `#705` (`e3c7e28e6`) already landed env restoration after Buffalo's release; `foundation-split-acceptance.test.ts` still calls `process.chdir(TEMP_ROOT)` without `git init`—verify on `main` first.
- **Billed external APIs:** #728 (`issues/seeds/728-dev-cf-domain-purchase-per-network-has.md`) and D1 ledger changes (#730/#732) must stay strictly mocked.

## Picks on A's Six

1. **Chart order — Change:** Run `test-run-fixes` first, then `design-lane-runs` (with #736), `completion-log-stops`, `satellite-ops-fixes`, `operator-network-spread`, and `review-copy-cost` + `area-facts-in-context` last due to #734 and parked-chart coupling.
2. **Consumer patches — Split by patch:** Ship locked #734 (reconciled with #729), cherry-pick #729 onto `main` (stripping #722/#710/stale `package.json` hunks), redesign #732 past its finite pool.
3. **Where fixes sit — Clarify gates:** Keep fix-at-source, but decide explicitly whether #729's `repeated-passage` and #723's bare-path check qualify as permitted gates.
4. **Proof — Same + split clause:** Keep 4a, separating deterministic leaves from paid re-record leaves early so host launch denials don't freeze code fixes.
5. **Leaf split — Allow bundle splits:** Default one leaf per report, but allow splitting unsplit multi-defect seeds (#729) without a seed decision.
6. **Consumer repos — Same + live-network caveat:** Read-only consumers and fail-loud producers, while ensuring #733 layout rules and #725 open-cycle binding don't strand live satellite networks.
