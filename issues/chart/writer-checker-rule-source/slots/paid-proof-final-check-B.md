# Paid proof final check: B

**Do not hand off the proposed 3/4-session ceilings as executable bounds.**
The narrowing can prove useful properties, but the current recorder permits
24 sessions per invocation. Also, existing live-replay machinery can force a
real page repair, although it runs a much larger chain.

Inspected source, 2026-11-11. No recorder, paid call, network or probe run.
Only this return file changed. Paths below are relative to the repo.

## Q1. Existing machinery

**Disagree:** “one fresh page repair has no existing machinery.”
`.claude/workflow/scripts/run-satellite-live-replay.ts` `runReplay` calls
`pickFaultTarget` and `plantFault`, runs the real failed content gate, requires
exactly the planted page, emits its batch repair and awaits `runRepairSession`.
It then refinalizes, reruns verification and requires the fault to be gone.
`runRepairSession` launches the pinned slot through `launchChecked`, not recorded
model output. The full replay also runs fresh upstream writer/reviewer and later
design/review sessions. It is not a small replacement for the named-unit recorder.

The same file's trial mode also launches a real orchestrator. However, a C7
probe's `probeDecided`/`endWhen` stops once `judgeProbe` reports the defect caught.
That proves detection, not completion of a page repair.
`.claude/hooks/tests/satellite-trial-cases.test.ts` writes synthetic captures and
ledger records and tests plant/judgment functions. Those tests launch no model.

Therefore `record-fixture-weave.ts --units` is the existing **small named-unit
recording route**, not the only fresh-session machinery. A prerequisite is not
justified by claiming that page repair cannot already run anywhere.

## Q2. Does chrome cover P3?

**Yes, for the common remedy-delivery path.** The plant blanks a navigation
label, real verification emits `chrome_copy_invalid`, and verification's `main`
constructs and writes the repair brief with its `spec_path`. P3 must attach the
remedy record there for chrome as well as page buckets. The batch worker reads
`spec_path`, receives `targeted/repair-chrome`, and repairs the file without the
old per-code catalog. Capture the emitted record and actual dispatched context,
not merely the final valid chrome.

This does not prove page repair behavior. Free page cases must cover their
emitted records and rendered repair contexts, and the report must retain that limit.

**No create session** is launched for `--units site-1/chrome` alone.
`recordAttempt` builds `namedPageUnits` without chrome, retires all page units,
and maps the resulting empty create-handoff list to zero jobs.
`runBatchChunk` launches nothing for an empty list. The later chrome repair
and copy-judgment sessions are separate launches.

## Q3. Best single P6 unit

Choose **`site-2/water-heater-installers`**, a `topn_list`.
Its recorded brief has window `{start: 1, length: 5}` and the planned body client
link. It exercises the ranked list, numbering and actual client-link position.
The other three top-N units exclude the client; provider-review and comparison
units do not exercise the ranked-list path.

**Qualification:** no existing unit guarantees the two credit branches in one
fresh output. The recorder rebuilds the dossier from
`fixture-network/00-network/provider-observations.json`: providers have Google
profiles, while their fact sources are third-party `maps.example` URLs.
Those fact claims contain no numeric figures. Rating/evidence sources use the
Google profile. The model can omit those third-party facts and can write no
heading figure. This page's recorded brief also has no `topic_facts`.

Thus the proposed “including a third-party-host credit” is an additional outcome
to inspect, not something the existing invocation guarantees. Cover third-party
credit and heading credit with explicit free positive/negative gate cases.
Only call either branch freshly demonstrated if the captured body and bindings
actually exercise it. Do not add unsupported fixture facts to force it.

## Q4. Session bounds

**Disagree:** 3 and 4 are not ceilings from the code.
`record-fixture-weave.ts` has `MAX_BATCH_SESSIONS = 22` and
`MAX_COPY_JUDGMENT_SESSIONS = 2`. Create and every repair handoff consume the
same batch pool through `guardBatch`. The verification loop can call
`runRepairWave` repeatedly. `mechanicalRepairs` and `copyRepairs` count rounds
but impose no one-repair limit.

- Chrome-only: up to **22 repair sessions + 2 judgments = 24**.
- One named page: **1 create + up to 21 repairs + 2 judgments = 24**.

`run` does not retry the entire invocation after failure, but repairs inside
the invocation already repeat. A grant literal does not lower these constants,
and the CLI exposes no smaller session-budget argument.
Three/four sessions describe a hoped-for convergence path. The two current
invocations permit 48 sessions in total. The whole-weave average gives about
USD 27.58 at that count, not a usable guarantee within N1 either.

## Q5. Work after recording

The recorder writes content and metadata, not `07-build`. Re-render every
affected site's recorded dist from the new inputs at its **recorded pooled
renderer and frozen time**, then regenerate changed hashes/records through the
real renderer. Current site-1/site-2 build records pin `1.11.3` and
`2026-05-10T12:00:00.000Z`. Do not silently upgrade them or hand-edit a dist hash.

The fixture `README.md` `## Recorded inputs` describes that procedure and
re-recording each moved renderer expectation with `record-expectations.ts --record <v>`.
Its `## Command inventory` gives the fixture spine command. It does **not** give
a complete reusable CLI command for re-rendering those pinned site trees.
Site-2's `07-build/RERECORD.md` `## Re-record method` records a historical
temporary helper calling `render-sites.ts` `runFrozenBundle('1.11.3', ...)`.
That missing `/tmp/frozen.ts` is not a checked-in runnable command.

Commands to name in the leaf's checks:

```sh
bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts
bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record <v>
bun run test:renderer-expectations
bun run test:render-satellite
bun run test:satellite-content
bun test --isolate .claude/hooks/tests/fixture-weave-recorder.test.ts .claude/hooks/tests/fixture-weave-recorder-repair.test.ts
bun run test:recording-replay
```

The first command and expectation-recording procedure are from the fixture
README. The remaining commands come from `package.json` or the named recorder
test files. Record only expectations actually moved by changed inputs, then
verify all versions. Rerun these consumers at the final leaf commit.

## Q6. Recommendation

**Recommend a small prerequisite change to the existing recorder if bounded
paid runs remain required.** It must provide the per-invocation session limits
the proposed grant assumes. Add the page plant there too if a guaranteed fresh
page repair remains an acceptance property. Reuse the existing recorder and
repair-session functions. No new runner is needed.

The narrowed chrome/create proof is reasonable if the operator accepts that
page remedies and heading/third-party credit branches have deterministic proof
but no guaranteed fresh model demonstration. It does not solve the current
session-bound problem. Do not insert a private cap or plant in P3/P6 themselves:
the standing-design rule assigns missing proof machinery to a prerequisite.
The alternative full live replay already exists, but buys a much wider run
without a demonstrated cost advantage for these two properties.

Residual risk of narrowing: a page repair model can mishandle correctly delivered
instructions even when chrome repair and page creation work. State that limit
and return any failed invocation to the operator. Do not promise that unchanged
machinery will stop at the newly proposed session counts.
