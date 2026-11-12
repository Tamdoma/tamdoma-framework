# Transport notes B

Blind notes on Transport Q1 and Q2, checked 2026-11-10.
HEAD: d41fd0ce3f062f52158fe65d0539473eee82e8c5.
Only this return file was written in the checkout. No agents, network,
paid calls, git writes or implementation changes.

Picks: Q1 1b, extended to direct routes once per dispatch; Q2 2a for
finding-specific remedies. The shared P6 constraints still reach create and
repair through Q1. They are not a catalog of unrelated repair instructions.

## F16. Actual transport today

Paths in this note are repo-relative.

### Page create

`write-satellite-content/scripts/prepare-briefs.ts` `briefJson` writes
`04-content/briefs/<slug>.json`. Its main loop writes the manifest and invokes
batch-lane create. `unitFor` supplies the brief's spec_path.

`_shared/scripts/batch-lane.ts` `emitHandoffs` and
`batch-size-fit.ts` `batchHandoffJson` serialize work.items with those paths.
`context-build.ts` `buildContext` selects the page-kind subroutine and injects
the parent's quickref and cross-site-copy contract. It does not load the page
brief: write-satellite-batch has batch.reads, but no batch.inject.create.

`write-satellite-batch/SKILL.md` `## Work` makes the worker read spec_path on
turn 1. Thus brief data arrives as a file Read after the initial instructions.
It is not already printed into the initial context.

### Page repair

`verify-network.ts` `repairBrief` copies or synthesizes page context.
Its main function validates page repair briefs and writes
`04-content/briefs/repairs/<slug>.json`. Findings carry spec_path separately
from `items: code + ': ' + detail`.

`batch-lane.ts` `repair` preserves the extra entry fields and moves kind/items
under `unit.repair`. `buildContext` selects both the page-kind document and
the repair-kind document, deduplicated by document path within the batch.
The worker then reads path and spec_path under batch.reads.repair.
One repair-kind document can therefore accompany findings of several kinds.

### Chrome create and repair

Create is not a batch chrome unit and has no separate chrome brief today.
`write-satellite-content/SKILL.md` prep selects phases/prep.
That document's `## Chrome copy` tells the parent session to write chrome.json
after the prep script, using persona/sitemap and the shared chrome instruction.
The direct parent has Read/Bash and can follow that document reference.

Repair is a write-satellite-batch unit. `verify-network.ts` `repairBrief` emits
identity, section_roots, label_constraints and collision/peer strings.
The worker reads its repair brief and chrome.json and gets repair-chrome.md.

Important current gap: the chrome instruction's full body is not injected by
`buildContext` for either route. repair-chrome.md points to that file, but
batch Work forbids reading unnamed library files. A reference to the shared
rule is not proof that this repair writer received the rule.

### Display create and repair

Create is the direct write-satellite-content/display-copy route.
`targeted/display-copy.md` tells it to read home body, dossier, persona and
config. There is no separate display brief today.

Repair is a batch display unit. `verify-network.ts` `repairBrief` returns the
context from `home-display.ts` `loadDisplayCheckCtx`, plus identity/facts.
The worker reads that repair brief and the sidecar, and receives repair-display.
Both display documents currently contain copied DISPLAY_COPY_RULE text.

### Design text covered by P5

`design-satellite-homepage/SKILL.md` has direct routes, not batch metadata:
network-plan selects units/network-plan; default selects both units/site-design
and repairs/site-design-repair. `context-build.ts` follows those declarations.

A free builder probe found two SITE_PACKAGE_RULES blocks and two drawn-rule
sentences in the default context. Moving them to one computed section removes
actual duplicated input, not merely duplicate source files.

## Q1. Channel for script-owned rules

### Pick, reason and cost

D5: pick 1b for common rule guidance and checker-owned bounds.
Use the existing context builder to include the owner's exported text/function
once for the relevant dispatch. For batches that means once per batch, not
once per unit. It must also cover the direct prep, display-copy and P5 design
routes. A batch-only implementation misses real writers.

Keep page-specific facts in their existing briefs: assigned URLs, allowed
names, ranked windows, identity and update sources are unit data, not a global
guide. Do not move those arrays into a generic shared section or recompute
frozen planning decisions from current defaults.

The builder should select the relevant domain's pure text projection. It must
not run prep, verify or network I/O while assembling a prompt. The owner still
holds the rule, and judgment prose remains shared text.

Residual drift under 1b: a domain owner can still write an explanation that
misdescribes its own predicate, and saved unit facts can become stale. Derive
bounds/lists from the actual constants and keep independent behavior tests.
This option removes the separate transport copy, not those other failure modes.

Cost: a small integration in the existing context path and deletion of copied
mechanical blocks. It touches a shared builder, so prove unaffected skills'
rendered contexts and the existing fit path. It avoids inventing chrome-create
and display-create brief files just to transport the same common rule.

### In-progress fix and model input

With 1b, installing the framework fix changes the next dispatch's computed
guidance. No content-prep rerun is needed merely to refresh that guidance.
An already-running writer has already received its input; the fix takes effect
on its next supported dispatch/retry, not retroactively inside that session.
This follows `buildContext`'s reads of installed modules/docs at build time.

This does not fix stale unit facts. P2 data corrections still require affected
prep/verify construction. A saved chrome repair brief's label_constraints must
not contradict the new computed bound. Remove redundant rule output where
appropriate and refresh an affected repair through verify when needed.
Do not claim an installed code update refreshes every saved artifact.

All options change model input when they relocate, deduplicate or add text.
For a transport-only move, free proof establishes that the current owner's
rules reach the actual rendered create/repair/direct contexts with unchanged
policy. It does not prove new model behavior. Citation corrections, newly
available chrome guidance and selected repair remedies need the current
model proof already budgeted by scope. Keep that targeted within the USD 3
cap, with each actual call named to the operator first. No calls run here.

### Rejected options

O9: reject 1a as the universal common-rule channel.
It is already right for unit facts, but chrome/display create have no brief
file to reuse. Applying it everywhere adds creation/refresh contracts or
repeats common text across page briefs. Pending briefs retain old guidance
until affected prep or verify regenerates them. That is another rule snapshot
to manage when only the installed explanation changed.
It can deliver in-progress fixes, but only after the relevant regeneration.

O10: reject 1c. A generated document is not an independently authored rule,
but it still adds generation/check modes and a checked-in derived artifact
where the existing context builder can call the owner directly.
It preserves the stale-document failure and build/check synchronization work.
Once installed source and generated documents agree, it can also serve a new
dispatch without prep; it has no special in-progress advantage over 1b.
It leaves the current two-document design injection duplicate unless that
selection/copy is separately removed.

### Evidence, tier, source and date

- E15, operator, 2026-11-10: scope.md Taken chooses one owner, dispatch delivery,
  P1–P6, a USD 3 proof cap and deletion of independent copies. Signposts Taken
  requires fixes to reach networks under construction and leaves live networks
  unchanged.
- E16, better-than-training, source checked 2026-11-10:
  `_shared/scripts/context-build.ts` `buildContext` reads the installed skill,
  kit and selected documents, and already calls renderLogFactsContract.
  `buildSlotRender` uses the same builder for worker slot rendering.
- E17, better-than-training, source checked 2026-11-10:
  prepare-briefs `briefJson`/`unitFor`, verifier `repairBrief`/`main`, batch-lane
  `repair`/`emitHandoffs`, and batch Work establish the paths in F16.
- E18, better-than-training, measured 2026-11-10:
  six buildContext probes covered page create/repair, chrome repair/direct prep
  and display repair/create. None injected a marker placed inside spec_path.
  Chrome routes did not include the full chrome-rule body. Both display routes
  included the copied rule body. The design default probe included two package
  rule blocks. These are builder results, not full hook-admission or model runs.

### Pitfalls and what removes them

- R14: only batch workers receive computed text. Prove direct prep, display-copy,
  design network-plan/default and every affected batch create/repair selection.
- R15: global current defaults replace per-site contracts. Pass or describe the
  existing resolved roots/routes distinction and keep frozen renderer behavior.
  A shared guide may state both contracts; it cannot assume all sites upgraded.
- R16: measurement and dispatch use different guidance. Put the projection in
  buildContext, used by buildSlotRender and fitSlot, rather than append it after
  fit or only in a Skill command substitution. Keep the existing fit checks.
- R17: copied mechanical prose remains in page-kind, repair or phase documents.
  Delete it in the same leaf and retain only judgment/procedure references.
  Delete only the word-for-word guard for the removed copy, not unrelated
  checks in check-design-instructions.ts.
- R18: new text accidentally affects unrelated skills. Select by the existing
  skill/routes/unit families and test their boundaries. Do not add a generic
  extensible rule registry to every skill for hypothetical consumers.

### Questions the fork does not ask

Q11: Will 1b explicitly cover direct routes? “Once per batch” alone is incomplete
for chrome create, display create and the design texts already in P5.

Q12: Which saved rule-valued brief fields disappear, and which remain necessary
unit facts? Set that boundary before claiming a framework update alone fixes
all pending writer inputs.

## Q2. Carrier for a finding's repair instruction

### Pick, reason and cost

D6: pick 2a for finding-specific actions. A domain-owned typed definition carries
the repair kind and an actionable remedy. The repair brief contains the remedies
for all findings on that unit, not only the kind that won priority selection.
Remove the per-code catalogs from the five repair documents.

This does not remove the common P6 constraints from repair writers. Under D5,
create and every relevant repair still receive the same governing rules.
The distinction is concrete: the guide explains the allowed citation forms;
a finding's remedy says which invalid binding or passage this unit must fix.
Do not inject unrelated diagnostic remedies just because both are text.

Keep artifact procedures with their owner: draft conversion, published-body
swap mode, final-body hashing, complete chrome/display shape and assembly.
A list of remedies cannot replace the information needed to finish the artifact.
Share procedural text rather than repeating it per finding record.
Use the owner's existing rule fragments/constants inside remedies instead of
retyping their bounds or complete citation policy. The action prose can still
misdescribe the checker, so independent behavior/repair proof remains necessary.

Cost: one typed finding owner replacing the two code-to-kind copies; verifier
repair-brief projection; the existing page-brief schema admitting its explicit
repair-instruction field; removal of manual lists; mixed-finding and artifact
scope tests. No second schema framework or new repair lifecycle is needed.
The wording/payload change needs the targeted current repair proof.

### Compile guarantee and in-progress fix

“Without an instruction does not compile” requires closing the emission types.
ITEM_KIND is currently Record<string,string>, `add` accepts a string code and
assembly decodes code strings from error messages. A new required property on
a dictionary entry does not prove that every produced code has an entry.

Type the internal declared codes/emission boundary against the owned records.
Dynamic error decoding remains an explicit runtime boundary with named failure
for an unknown code. Do not cast an arbitrary string into the code union or
invent a generic successful repair for an unknown code. Do not promise a compile
check for all possible external/runtime strings.

Installing the record fix changes future verifier output. An existing repair
brief is still a saved snapshot. Rerun verify for the affected repair to get
new remedies, then dispatch it through the existing receipt-bound repair path.
No full prep rerun is required just to refresh those repair instructions.
The next dispatch also receives the updated common guide through D5.
Keep bound copy acceptance and receipt identity; do not reset the cycle to
make this transport change easier.

### Rejected options

O11: reject 2b as the carrier for diagnosis/remedies.
A common guide belongs in P6, but giving every repair every code's remedy adds
irrelevant text and does not bind each emitted code to an action. It can still
omit the new code's recovery or the complete shape of an invalid artifact.
One shared guide avoids copies, but it does not replace selected remedies.

O12: reject 2c. The manual lists already disagree in coverage and are repeated
across repair kinds. A token-presence test proves only that a document mentions
a code, not that the selected repair receives a valid resolution for it.
It also retains both code routing maps. This preserves the drift sites.

### Evidence, tier, source and date

- E19, operator, 2026-11-10: scope Taken preserves page/display and frozen/current
  differences, receipt ownership and independent expected outcomes. It does not
  require a universal rule table.
- E20, better-than-training, source checked for this fork 2026-11-10:
  verify-network.ts `ITEM_KIND`, `KIND_ORDER`, `repairBrief` and final findings
  construction select one kind while retaining all bucket items. The display
  bucket override preserves its artifact-specific route for reused page codes.
  assemble-page.ts `CLAIM_CHECK_KIND` is the overlapping second map.
- E21, better-than-training, source/measurement 2026-11-10:
  `buildContext` selects both article and repair-links for a page repair, but
  only repair-chrome for a chrome repair. Therefore naming a code somewhere
  among all five documents is weaker than delivering it to its actual writer.
- E22, better-than-training, source checked 2026-11-10:
  `batch-lane.ts` `repair` moves kind/items into work.items and passes extra
  fields, while spec_path remains a separate brief read. Verifier `main`
  validates composed page repair briefs before writing/dispatching them.
  `data/page-brief.schema.json` forbids undeclared properties.
- E23, better-than-training, source checked 2026-11-10:
  `batch-size-fit.ts` `fitSlot` stages the handoff then calls buildSlotRender.
  Because satellite batch does not inject spec_path, file-read brief contents
  are not part of that fit measurement. New instructions in those files are
  not magically measured by the existing initial-context fit check.

### Pitfalls and what removes them

- R19: one global code means one global repair kind. Keep display/page scope
  and existing KIND_ORDER priority. Shared code identity cannot erase the
  display bucket's owner. Test mixed findings on the same page and display.
- R20: selected remedies omit a prerequisite or create a new failure. Keep the
  common guide/procedure and complete artifact shape. Prove a real malformed
  artifact repairs through assembly/verify, not just that text exists.
- R21: schema refuses newly added repair instruction fields. Extend the existing
  page brief contract and prove copied and synthesized repairs through its real
  validator before writing. Chrome/display remain their existing distinct
  repair contexts; do not force page fields onto them.
- R22: claiming compile coverage while emitters still accept arbitrary strings.
  Close declared emission types and validate the existing dynamic decoding
  boundary. Test an independently planted unmapped code without a catch-all.
- R23: transport bloat escapes fit measurement. Keep common guidance once in
  the builder and only selected remedies in brief files. Measure the Read
  payload on the actual largest affected batch/repair proof. Do not claim
  initial-context fit certifies unseen file contents or add another generic
  budgeting framework without a demonstrated need.
- R24: saved pending repair instructions remain old. State verify as the refresh
  step and exercise the same in-progress artifact through it without rewriting
  completed siblings or changing deployed output.

### Questions the fork does not ask

Q13: Does “no code without an instruction compiles” mean declared internal codes,
including their producers, or arbitrary decoded error strings? The former is
achievable; the latter needs an explicit runtime boundary too.

Q14: Do the two transport choices distinguish governing rules from targeted
remedies? Choosing 2a must not remove P6's common constraints or the procedural
information needed to rebuild a bad file.

## Free probes and cleanup

Ran buildContext over six minimal handoffs in an outside-checkout temp folder.
A marker inside spec_path was absent from all initial contexts. Selected
subroutines and rule-body presence were reported without emitting full prompts.
Folder `/tmp/transport-b-IxOZNV` was deleted.

Ran buildContext over the two design routes, plus buildSlotRender over a page
repair. The latter returned the worker Work body plus article and repair-links
subroutines. Folder `/tmp/transport-b-design-uttf71` was deleted.

No hook-admission, writer session, new transport implementation or convergence
result is claimed by these probes. They establish the current builder path.
