# Slot B notes: suffix-promise

Independent position, 2026-11-11. I did not read map-A.md.
Pick 1a and 2a. No paid recording for this leaf.

## Q1. Narrow the promise: 1a

### 1. Pick, reason and cost

Pick 1a. Remove an undecided freeze that the check never enforces and that
already preserves false notes. Keep the existing delimiter rule. This
changes two instruction files, no script, record field, refusal or migration.
The cost is a small text diff and free proof that the revised files reach
the reviewer. Sources: E1-E4 below.

Exact replacement for `lanes/website.md`, Process step 3:

```markdown
3. Keep byte-identical:
   - the frontmatter block
   - every `<!-- section: id -->` marker, in order
   - the single `<!-- METADATA -->` delimiter
   - every approved span, in both block and inline form, including its markers
```

Exact replacement for the last bullet of `kit/quickref.md`, Edit rules:

```markdown
- Keep the structure the lane names. `check-review-edit.ts check` compares recorded fields for the selected lane. It also requires one website metadata delimiter and non-empty pitch prose fields. On a finding, fix your own edit. Never restore from the before record.
```

“Recorded fields” points to the recorder as the owner of the compared
values. It does not promise that every lane instruction is a comparison.
`comparePage` additionally checks the current delimiter count and current
pitch prose validity, so those are described separately. This is a short
account of the existing script, not a new rule table.
Source: `check-review-edit.ts`, `websitePage`, `pitchPage`, `comparePage`.

No other live file repeats the suffix freeze. The targeted search across
`.claude` and `docs`, excluding historical fixtures and vendored bundles,
found that phrase only in the website lane, and the universal proof claim
only in quickref. Earlier map inspection covered the other lanes and SKILL.
Do not change SKILL.md, writer-brief.md, contracts.md, other lanes or docs.
Their existing title, approved-text and content/metadata-boundary rules
remain true. Do not rewrite historical recordings or chart evidence.
Sources: E3 and `map-B.md`, F2/F5/F8.

The operator gives up an instruction that notes remain untouched, without
giving up any existing script refusal.

### 2. Rejected options

- 1b: Reject. It adds a blocker for a valid correction, such as changing the
  pantry note from 12 to 24 after correcting the body. It also needs a new
  record field and a policy for baselines that never stored suffix bytes.
  No suffix-value consumer or immutable provenance requirement justifies
  that complexity. Sources: `comparePage`, saved records, E2/E3.
  The operator gives up valid note corrections and simple old-run
  compatibility in return for enforcing the freeze.
- 1c: Reject. No changed suffix was recorded, but the promise itself has
  already kept false notes. Leaving it also leaves quickref claiming more
  than the check proves. Sources: E2/E3.
  The operator gives up accurate instructions and keeps the known stale-note
  behavior in return for avoiding this small text change.

### 3. Evidence, tiers and date

- E1. **operator**, 2026-11-11: signposts Taken carries the operator's
  instruction to reduce pointless constraints, justify touched blockers and
  let in-flight sites receive fixes. `copy-review-step/design.md`, Binding
  decisions / From checks fork, preserves the delimiter but never decides
  that the whole suffix is immutable. These named decisions support 1a
  without reopening the delimiter-count or sibling-rule questions.
- E2. **better-than-training**, inspected and measured 2026-11-11:
  `map-B.md`, F1/F4, documents the real `recordLane`/`compareLane` probe:
  a changed suffix gives `[]`. Six recorded website review cases have
  28 page pairs, 26 edited bodies and no changed suffixes.
  `ecommerce/contradict-fact/review/after/product-pages/pantry-pack.md`
  says 24 pouches in the body and 12 in its unchanged Decisions note.
  The source is the before/after files, not a guessed failure scenario.
- E3. **better-than-training**, source inspection 2026-11-11:
  `check-review-edit.ts`, `websitePage`/`comparePage`, stores and checks
  no suffix bytes. `writer-brief.md`, Structural outputs, and
  `contracts.md`, Required Sections, define internal Handoff Notes after
  the delimiter. `context-build.ts`, `buildContext`, reads kit quickref
  and the selected route's subroutine document from their current files.
- E4. **operator-named session precedent**, dated 2026-11-11:
  `writer-checker-rule-source/forks/paid-proof.md`, Findings C4, drops paid
  runs for writer-text changes that change no script acceptance, using
  free proof from the real context builder. The current fork explicitly
  asks whether to apply that precedent here. It fits 1a with 2a.

Free delivery measurement made in this turn, tier better-than-training:
`inject-context.ts`, CLI `run`, rendered `write-review-copy` with the website
route and a temporary handoff. It exited 0 with empty stderr. Its 6,274
characters included the complete current website lane and quickref source
documents, including both old statements. It selected neither landing nor
pitch. The handoff exercised context rendering, not admission validation.
Temporary directory `/tmp/suffix-promise-B-llodh5u3` was deleted afterward.

This proves the transport path now. After the leaf changes the two files,
repeat the same source-to-render comparison to prove the revised text is
what reaches the worker. No shadow framework, new loader or paid session
is needed. Sources: `inject-context.ts`, `run`/`emit`;
`context-build.ts`, `buildContext`'s kit and selected-subroutine branches.

Observable leaf results and their free proofs:

- P1. The website lane retains frontmatter, ordered section markers, the
  single delimiter and approved spans, without freezing the suffix.
  Proof: agent review of the two-file diff and the rendered website lane.
- P2. Quickref describes the recorder's comparisons and the current-value
  checks, without claiming to prove every lane instruction.
  Proof: agent review of that rendered section against `comparePage`.
- P3. Both changed source documents arrive intact in the real website-route
  context, and the route selects the website lane.
  Proof: run the actual `inject-context.ts` CLI using an outside-checkout
  handoff, compare rendered sections with the current source documents,
  then delete the temporary files. Compare source delivery, not fixed prose
  or a hard-coded sentence order.
- P4. Acceptance stays unchanged: a suffix-only correction still passes,
  missing/duplicate delimiters still fail, and changes to preserved website
  frontmatter, ordered markers or approved spans still fail.
  Proof: no script diff plus temporary real `recordLane`/`compareLane`
  examples for those outcomes. The existing review-copy-edit test can
  supplement this. Its earlier run passed, but it does not cover every
  listed website outcome by itself.
- P5. Old saved baselines remain usable with the same output and no new
  suffix field. Proof: replay the existing local/ecommerce saved records
  against their after trees, or inspect unchanged record/comparison code
  together with those focused free checks. Leave old capture evidence intact.

No existing test, recording replay or gate is expected to turn red for
1a. The affected replay tests check outputs/model pins rather than exact
lane prose or current prompt hashes. Their old “no suffix edit” behavior
is still allowed. Sources: `client-voice-spine.test.ts`, stage 5 and ecommerce
review cases; `local-area-facts.test.ts`, final comparison;
`review-copy-edit.test.ts`; `check-review-edit-selection.test.ts`.
This is a prediction from their assertions, not a claim that all were run
again in this turn. The actual measurement here was the free context render.

No fresh paid recording is needed. The acceptance claim is corrected
instructions delivered to the worker, with unchanged script behavior.
It is not a claim that a fresh model now fixes every stale note. A model
may behave differently after the freeze disappears, but that possibility
alone does not invalidate the C4 precedent or require paid proof.

### 4. Pitfalls and what removes them

- R1. Turning quickref into a second inventory of every lane rule creates
  another copy to synchronize. The proposed wording refers to recorded
  fields and distinguishes the two current-value checks. No registry.
- R2. Calling an old replay proof of new model behavior overstates its
  evidence. Keep the historical recordings and limit the new claim to P1-P5.
- R3. A test demanding exact instruction wording freezes prose again.
  Judge meaning as an agent and test source delivery dynamically.
- R4. A nearby cleanup could change the delimiter refusal or other lanes.
  Keep the leaf at these two Markdown edits. The fork carries those other
  questions to framework-check-review.

### 5. Question the fork does not ask

No further decision is needed for 1a. The leaf should explicitly say its
free context check proves delivery, not model obedience. Otherwise the
acceptance wording can quietly reintroduce a paid behavior requirement.

## Q2. Leave note handling to the existing review rule: 2a

### 1. Pick, reason and cost

Pick 2a. Once the freeze is removed, SKILL Step 4 already tells the reviewer
to fix concrete defects in place and remove or narrow claims unsupported
by records. An encountered note saying the page contains 12 pouches when
its corrected body says 24 is a concrete factual defect. The reviewer
should correct it under that rule and log the edit under Step 5/Output.
It needs no second note-specific instruction.

That does not require rewriting every note. A true historical description
of an earlier draft can stay. A note that falsely describes the current
page is different. Sources: SKILL Step 4, Step 5 and Output; the pantry
before/after files named in E2.

The model might leave a false note despite the general rule. Under 2a,
the leaf makes no note-consistency guarantee and adds no exhaustive note
sweep or success condition. That is acceptable for this fork: the existing
review rule remains applicable, and downstream website consumers discard
these internal notes. Sources: `map-B.md`, F3; merged map M2/M3.

Cost: no extra instruction, paid run or new upkeep obligation.
The operator gives up a specific guarantee that every body edit is followed
by a correction of every affected writer note.

### 2. Rejected option

Reject 2b. It makes note maintenance a named required behavior, beyond
closing the instruction/check mismatch. A fresh paid capture would need
to show a planted body correction and its dependent note correction, while
preserving the boundary and approved text and logging the changes.
It adds an obligation for notes that the website pipeline never consumes.
Sources: fork Question 2b; SKILL Step 4/Output; E2 and the F3 readers.

The operator gives up the smaller, free change and accepts a new review
obligation plus paid proof and recording upkeep in return for that guarantee.
No cost estimate for such a capture was established here, and none ran.

### 3. Evidence, tiers and date

- E5. **better-than-training**, source inspected 2026-11-11:
  SKILL Step 4 applies its four questions to each passage, directs concrete
  edits and bars unsupported claims. It contains no exception for false
  writer notes once the website freeze goes. Step 5/Output requires an
  edit row with before, after, source and reason for every edit.
- E6. **better-than-training**, recordings inspected 2026-11-11:
  E2's pantry note demonstrates a correction the general rule can handle.
  It does not establish how reliably a fresh review will handle it with
  the freeze removed. The observed recordings kept their suffixes unchanged.
- E7. **operator**, carried in this fork on 2026-11-11: keep work narrow,
  reduce pointless constraints, and obtain approval for each paid call.
  This supports solving the demonstrated promise gap without bundling a
  new assurance about internal-note maintenance.

### 4. Pitfalls and what removes them

- R5. Treating 2a as a ban on note edits would recreate the freeze by
  implication. State in the leaf that existing Step 4 governs encountered
  defects, without adding lane text or a guaranteed note outcome.
- R6. Calling 2a a promise that notes now stay correct would imply unrun
  model proof. Keep that behavior outside acceptance, as Q2 explicitly says.
- R7. Ordinary review edits must still preserve approved spans wherever
  they appear, including in a suffix. Keep the existing approved-text rule
  and `approved_text_changed` comparison unchanged.

### 5. Question the fork does not ask

If the operator later requires current, reliable notes, first decide whether
Decisions means a historical writer account or current downstream guidance.
That would define the maintenance behavior before buying a recording.
It is not a prerequisite for removing today's byte-identity promise.
