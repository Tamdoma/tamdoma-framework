# Fog before handoff: B's blind notes

Inspected 2026-11-11, HEAD `d41fd0ce3f062f52158fe65d0539473eee82e8c5`.
No paid call, network, subagent or git write. Only this return file changed.
Skill paths below are under `.claude/skills/`.

## F1. Proof and money

**Position:** distinguish proof of delivery from proof of model behavior.
The standing-design line beginning “A proof with a model or outside stage”
requires fresh output when replaying a model stage whose input changed.
It does not require adding a model stage to a property fully established by
real script or context execution. A free delivery proof makes no claim about
new model behavior, and must not present an old recording as that behavior.

| Leaf | Model-facing change | Smallest proof |
|---|---|---|
| P1 | None for the shared validation fix. Existing producer output is preserved. | Free real producer → loader → prep → assembly/verification → render case in F3. No search or writer stage is needed to prove acceptance of honest supplied content. |
| P2 | Yes, especially synthesized repair facts and assigned dilutors. | Free real prep/repair constructors and brief validation on copied and synthesized branches. For the targeted repair behavior already promised by scope, one fresh links repair from an emitted repair brief, then real assembly, finalization and verification. |
| P3 | Yes, findings now deliver their own remedies. | Free closed-code coverage, invalid external code rejection, emitted repair brief and actual rendered context. One fresh repair with multiple independently planted findings proves the delivered remedies reach a working repair. No paid session per finding code. |
| P4 | Yes, word rule removed and character limit printed. | Free actual create/repair context construction and chrome parsing. Four short words pass, an overlong label fails, nonblank remains required. This proves the specified delivery and acceptance properties without a model stage. |
| P5 | Yes, display/design context loses copied or repeated rule blocks. | Free actual direct-create and repair context construction, including design selections and fit, plus real display/package validators. The property is one owner delivered correctly. A fresh display/design authoring session is needed only if the leaf also claims model-output behavior, rather than delivery. |
| P6 | Yes, citation credit, draft contract and hub wording change. | One fresh writer batch containing a top-N and hub case, then one fresh repair dispatch, through real assembly/finalization/verification. Include third-party-host credit and the actual common text. Slug compatibility and finalizer routing are free script cases. |
| P7 | Yes, mandatory writer/reviewer restrictions are removed. | Free real positive variations for all three retired refusals, plus the surviving link, source, rank and integrity negatives. If merged with P6 as F4 recommends, its fresh create/repair proof covers their combined instructions. |
| P8 | Conditional. The proposed review responsibility changes model inputs. | First trace the real route for free. It currently fails the repair-path prerequisite below. Keep the refusal and spend nothing on a manually inserted review. If an existing route is demonstrated, fresh real truth review must catch independent unsupported-name plants and accept sourced names on both create and repair output. |

Recorded cost references, **not measured prices for those proposed runs**:

- K1: `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json`:
  USD **0.5177221 for one four-page writer session**, 2026-10-23, command
  `bun .claude/workflow/scripts/record-satellite-write-stage.ts`.
- K2: `.../client-voice-spine/review/satellite/meta.json`:
  USD **0.6769181 for one review run including parent and reviewer usage**,
  2026-10-23. Its capture command is recorded there.
- K3: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/s1-display-copy/meta.json`:
  USD **0.4930963 for two display-copy sessions**, 2026-10-24.
- K4: that chain's `recordings/spend.json`: W3 **1.619434** for the one dispatched
  site design and W5 **1.216237** for the one dispatched design repair.
  `record-homepage-chain.ts` `main` identifies those jobs. Full chain: **6.256697**.
- K5: fixture `sites/site-1/04-content/recording-meta.json`: **13.7905741 for the
  whole 24-session weave**, 2026-11-06. The copies in four sites are one run.

**Budget:** with P4/P5 limited to free delivery properties and P8 stopped at its
failed prerequisite, four writer/repair sessions (P2, P3, P6 create and repair)
plus **one additional session retry** would be USD **2.5886105 at K1's historical
unit cost**. That is a planning proxy inside USD 3, not a current quote or a
per-leaf measurement. It does not reserve a rerun of the entire plan.
Do not assume separately developed leaves can share recordings with different
inputs. Name the exact calls and spending bounds at handoff review.
If fresh design behavior or a complete-plan retry is required, USD 3 is not
defensible: two K4 design sessions alone would be USD 3.238868.
Ask the operator for the named extra allocation within the remaining N1 balance.
Do not cut functional proofs or call adapted recordings fresh to meet the cap.

**What changes this:** exact leaf criteria requiring model behavior for P4/P5,
a valid post-repair truth-review route, or measured costs of the named smaller runs.

## F2. Regrowth

**Position:** add nothing beyond the taken transport and ordinary review.
`context-build.ts` `buildContext` prints owner exports and includes the one prose
file. Direct imports make the source visible to the next maintainer.
Existing dispatch tests establish that create and repair receive the owner.
They need no repository-wide copy scanner, rule registry or equality guard.

Residual risk: a later author can hard-code another number or restate a rule.
No current type system prevents arbitrary prose duplication. Accept that risk
and review future changes against the owner, rather than adding another checker.
Repeated observed regrowth despite this arrangement would justify reconsidering
the smallest affected consumer test. Hypothetical regrowth does not.

## F3. #584 after loading

**Position:** an unrated **competitor** can appear honestly and pass after the
loader is fixed. Do not drop it, fabricate evidence, or treat its ordinal as a
rating. An unrated client under the default criterion still halts upstream.

- `arch-discover-providers/scripts/build-providers.ts` `rankGeography` sorts
  rated providers, appends the null-rating names, and emits evidence only for the
  rated set. It rejects a client lacking a rating with `CLIENT_NOT_RANKABLE`.
- `write-satellite-content/scripts/prepare-briefs.ts` `main`, `siteInputs` and
  `briefJson` retain that full order in `provider_context`; window assignment
  uses its length. A selected window can therefore include the unrated tail.
- `_shared/libraries/ranked-window.ts` `checkRankedList`, called by assembly
  and `verify-network.ts` `checkPage`, checks names, order, numbering, window and
  client placement. It does not require numeric evidence for every listed name.
  `content-weaver-contract.ts` `resolveBinding` correctly refuses a
  `ranking_evidence` or rating binding whose source entry does not exist.
  Unavailable prose needs no invented numeric binding.
- `dev-render-satellite/scripts/render-page.ts` `markdownBodyToHtml` preserves
  the numbered list and unavailable prose. `site-dist.ts` `fillSchemaPayload`
  constructs top-N schema members from sitemap provider names, not rating evidence.
  Neither adds a missing score.

Free probe: actual `buildProviders` output had 12 Austin providers, 11 evidence
entries and one unrated competitor last. A hand-written window covering ranks
10–12, with “unavailable” prose, passed `checkRankedList`, `assertClaimBindings`
and verification's `rankedDataRows`, and rendered with its true start number.
Invented tail evidence and swapped provider order failed. **4 tests passed,
10 assertions.** This bypassed the still-broken dossier loader. It is downstream
evidence, not a claim that the full corrected pipeline has already run.

Recorded policy: `issues/closed/review-lane-provenance/provider-dossier/design.md`
architecture says null-valued providers sort last. Its sibling
`review-page-contracts/design.md` says null values are described as unavailable,
never as numbers. Those are recorded leaf-design details, not new operator quotes.
This chart's operator scope decision explicitly preserves the tail. There is no
inspected decision requiring its exclusion or one exact reader-facing label.

**P1 must prove:** real producer output with a tail loads, reaches real prep and
its assigned window, and an honest page assembles, verifies and renders. Include
a window containing the tail, not only a leading window that hides it. Keep
missing-rankable-evidence, wrong-order and invented-claim negatives, and the
unrankable-client halt. Existing recordings and labelled hand-written bodies
suffice for these deterministic properties. New search, ranking policy,
tail exclusion, fabricated scores and template redesign stay outside P1.
A downstream consumer demanding numeric evidence merely for listing the name
would change this conclusion and must be resolved before calling #584 fixed.

## F4. Split

**Position:** put draft-slug ownership in P6. It changes the writer's draft
contract together with its real assembler/finalizer consumers. A separate leaf
would split that small contract. P7's three preference refusals are a different
reason for removal. Preserve verification's final-evidence identity refusal.

Prefer **merging P6 and P7**, leaving P1–P5 independent. They change the same
mandatory citation/rank guidance and its acceptance policy. A partial landing
can permit a profile link inside a rank item while `assertPageLinks` still
throws `RANK_ITEM_LINK_FORBIDDEN`, or preserve mandatory wording for a retired
refusal. Owning that instruction and refusal removal together makes the change
atomic and permits one fresh create/repair proof. Shared-file overlap alone
would not justify a dependency.

P8 cannot proceed to demotion on the current route.
`.claude/workspaces/seo/blueprints/satellite-network-v2.md` `## Workflow` places
`content-review` before `content-verify`; `## Close Branches` keeps gate repairs
inside the gate with its repair worker. There is no automatic return to truth
review. A manually scheduled review would not prove the existing repair path.
Under the taken conditional decision, keep the refusal and return the cost of
the missing review coverage. Do not add a new loop here.
An existing reachable truth-review consumer after repair would change that result.

Temporary probes were deleted: `/tmp/fog-b-tzysms75` (initial harness syntax error,
no tests ran) and `/tmp/fog-b-kx9jrpff` (four passing tests).
