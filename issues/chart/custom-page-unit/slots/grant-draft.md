# Draft grant and split, chart custom-page-unit (awaiting operator approval)

## Split (A's pick under autopilot, 2026-10-19)

One standalone issue with one leaf: `issues/open/custom-page-unit/custom-page-unit/` in repo `framework`, sources `Tamdoma/tamdoma-framework#301`. The mapping script, the custom-page unit and the recapture are one outcome (a hub page gets written); no part is independently checkable or mergeable alone.

## Needs sheet

None. The capture uses the existing local Claude Code login on this host (`claude` 2.1.303); no new key, file or account.

## Grant to approve (paid model launch, approved 2026-10-20)

- approved: operator, 2026-10-20, answer "approve all." in door pane wA:pMT, after the plain-language summary of this grant (A session 40998426-461f-4e0e-9e7f-618126f14e3c)
- principal: the leaf's implementer seat on this host, running `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts --case happy`
- account: operator's local Claude Code login (credential held by the `claude` CLI config in the home directory, never copied)
- targets: Claude model sessions launched by `claude -p` inside the capture (recorded pin `sonnet-5-5-high`)
- operations: the capture's prep, write-batch and verify sessions, its consumer setup in a temporary directory and its cleanup
- effects: billing only; no public, DNS, retention or destructive effect; outputs land under `.claude/hooks/tests/fixtures/client-voice-spine/website/happy/`
- bounds: at most 3 runs of the happy case for this leaf; last recorded happy run cost $1.76 and took about 4.5 minutes (`website/happy/meta.json`); two extra CUSTOM rows add two writer units
- stop line: any other capture case, model change or more runs needs new approval
- lifetime: until the leaf merges or is abandoned

The charting proof call (one real happy capture before handoff, per the operation-proof rule) runs under this same grant once approved.
