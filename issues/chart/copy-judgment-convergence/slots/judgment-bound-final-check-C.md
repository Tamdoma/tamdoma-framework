# judgment-bound final-shape check, slot C (round 1)

Not "none". Defects in the [NEW] changed-page scope follow. The [NEW] per-round directions point has one defect, stated in F5.

## F1. A recorded finding on a page whose body did not change becomes unstateable, and its repair is lost

State: a finding page's repair batch failed, was not run, or assembled an identical body, while another page of the same finding did change. On recheck the judge sees the unresolved collision on the unchanged page. Under the scope rule, either the finding names only unchanged pages and the whole verdict is COPY_VERDICT_INVALID, or it also names the changed page and the repair routes only to that already-repaired page. The page that still needs the repair never gets it re-routed, and the new run's findings replace the old repair list. The judge's only legal exits are an invalid verdict or omitting a known recorded finding, which reads as a pass. That breaks the shape's own rule that exhaustion is never acceptance, and it is the recovery-illegal pattern in the lesson I cited: a blocking verdict whose recovery is illegal in a reachable state must end there, here it cannot even be stated. It also removes the HALT Protocol early end, since an identical returning finding can no longer reach the script to be recognised as identical.

Evidence: tier direct code read, HEAD be6bb957cf, 2026-10-30, `verify-network.ts` main flow derives the run verdict and findings from the current buckets each run, so a re-route that adds nothing for a page drops it from that run's repairs. Tier prose read, 2026-10-30, `_shared/common-boilerplate.md` section "HALT Protocol" for the identical-finding early end and exhaustion. Tier recorded lesson, `learnings/history/2026-10-29-veto-recovery-illegal-after-advance.md`, 2026-10-29.

Removal that keeps the shape: recorded findings from the stored verdict stay stateable and routable on their original pages regardless of hash change. Changed-page scope then governs only findings that are not continuations of a recorded finding.

## F2. The baseline for "changed" is unnamed, and the first-verdict reading re-scopes already accepted rewrites

The shape compares against "the evidence the stored verdict was bound to" without saying whether the stored verdict is the first of the cycle or the latest recheck. Under the first-verdict reading, a page repaired in round 1 and judged acceptable at recheck 1 stays "changed" for the whole cycle, because its hash differs from the first evidence. Recheck 2 may then re-flag that exact text under a finer reading, even though the shape's stated reason for excluding unchanged pages is that they were already judged acceptable. This page was judged acceptable, at recheck 1, on identical text. That reopens criteria drift for every ever-repaired page, which in the intake was most of the flagged set. Under the latest-verdict reading this defect disappears, but the shape must say the baseline advances to each accepted recheck's evidence.

Evidence: tier direct code read, HEAD be6bb957cf, 2026-10-30, `verify-network.ts` section `collectCopyEvidence` shows `body_sha256` is per page in the serialized evidence, so either baseline is implementable from a stored evidence doc and the choice is purely the shape's to name. Tier unverified field report, INTAKE.md section "Source: Tamdoma/tamdoma-framework#505", 2026-10-30 read, for finer shapes being flagged in rewritten copy on later passes.

## F3. `body_sha256` change is a wider scope than the fields the judge actually judged

A page whose body changed for a non-copy repair (a factual fix in a mid-body paragraph, for example) but whose headings, opening paragraph, client mentions and heading sequence are byte-identical re-enters judge scope. Its judged evidence is the same text the first pass accepted, yet a recheck finding on it is now valid. The scope rule therefore does not deliver its stated property that already-accepted text is never re-flagged. It delivers it only for pages no repair of any kind touched. The inverse miss does not exist, since the judged fields derive from the body, so any judged-field change changes the hash. Judging scope by a hash of the per-page judged fields already serialized in the evidence would match the stated property exactly.

Evidence: tier direct code read, HEAD be6bb957cf, 2026-10-30, `verify-network.ts` section `collectCopyEvidence` serializes per page `body_sha256` alongside `headings`, `opening_paragraph`, `client_mentions` and `heading_sequence`, and the ITEM_KIND table routes many non-copy codes (for example `unknown_proper_noun`, `unsourced_number`) to the same paragraphs repair that rewrites bodies.

## F4. A finding whose only changed member receives no repair is silently dropped

State: the changed page in a recheck finding is a read-only peer, or a site outside the current run's affected sites, and the affected page in the finding is unchanged. The scope test passes because the finding names a changed page. Routing then goes to changed affected pages only, which is an empty set. No bucket is created, so the run can compute to a pass while a judged finding was written and neither repaired nor handed to the operator. That contradicts the shape's operator-stop rule for findings left at the bound and, in miniature, the same recovery lesson as F1. The shape needs one clause: a scope-valid finding that routes nowhere is a residual for the operator decision, or invalid, never a silent drop. Which of the two is a pick for the leaf, but "passes" cannot be the outcome.

Evidence: tier direct code read, HEAD be6bb957cf, 2026-10-30, `verify-network.ts` section `routeCopyVerdict` skips members whose site is not in the run's affected sites while still naming them in other members' detail, and the main flow sets the run verdict to pass when no findings buckets remain.

## F5. The two [NEW] parts disagree on which pages need a direction

Q2 requires a direction per affected page of each finding, with script presence checks. The Q1 scope routes repairs only to changed affected pages. The shape does not say whether presence is checked over all affected pages in a recheck finding or only over the pages that will receive a repair. If the script checks all and the judge, following the scope, writes directions only for changed pages, valid recheck verdicts are rejected. If the judge must write directions for unchanged pages too, that work is written for pages that by rule never receive a repair. One sentence naming the checked set removes this. My pick within this check: presence is required exactly for pages a repair routes to.

Evidence: tier proposed-shape text, `judgment-bound-final-shape.md` sections "Q1 (1a)" and "Q2 (2a)", read 2026-10-30. No code yet contradicts or confirms it, since neither directions nor the scope exist in `verify-network.ts` at HEAD be6bb957cf.

## Also unnamed, smaller than the defects above

A page present in the current evidence but absent from the baseline evidence (added page, renamed slug) has no baseline hash to compare. The shape should state absent means changed. Under the opposite reading a never-judged page can only be flagged alongside a changed page and still receives no repair, combining the F4 outcome with a first-judgment miss. Tier proposed-shape text as in F5, 2026-10-30.

Bottom line: F1 is the one that must change before this shape is recorded, because it recreates a blocking state with no legal statement or recovery. F2 and F3 decide whether the scope actually stops re-flagging accepted text. F4 and F5 are one-clause fixes.
