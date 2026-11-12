# Brief: focused check, paid proof shape, chart writer-checker-rule-source

You are slot B. This is one focused check of a proposed final shape before the handoff review. It follows the fog exchange (`slots/fog-merged.md`, `slots/fog-rebuttal-B.md`). The correction is marked.

Repo root: `/home/ivan/Work/infra/tamdoma/framework`.

## What changed since the fog exchange

Standing design allows a live-run done-criterion only on existing machinery. A read-only fact agent read the recorders for A on 2026-11-11 (not rechecked by A beyond the argument parsing):

- `.claude/workflow/scripts/record-satellite-write-stage.ts`: runs every round-1 handoff of the client-voice-spine fixture, create only, no unit argument, no repair session.
- `.claude/workflow/scripts/record-fixture-weave.ts --grant "<literal>" --units site-N/<slug>[,site-M/chrome]`: one create session per batch handoff for named page units, unnamed units untouched. A named `chrome` unit gets no create session: the script blanks the first sorted nav label, real verify flags it, and one chrome repair session runs. No plant exists for a page unit, so a page repair runs only if real verify finds something on a named page. Copy judgment sessions run too (0 to 2, `MAX_COPY_JUDGMENT_SESSIONS`). `--grant` must equal the `GRANT` constant. A run rewrites the named units' pages, briefs and evidence, `chrome.json` for a chrome unit and `recording-meta.json` in the fixture network. `07-build` is outside its allow-list.
- Fixture kinds: `topn_list`, `provider_review` and `comparison` pages exist only on site-2, `topic_hub` only on site-3.
- Recorded average of the whole weave: USD 13.79 for 24 sessions.

So "one fresh repair with several independently planted page findings" has no existing machinery.

## Proposed final shape (CORRECTION)

- P3 paid proof: one recorder invocation with one chrome unit (`--units site-1/chrome`). The script's plant gives a real chrome finding, verify writes the repair brief with its remedy record, one real chrome repair session repairs it, verify accepts. Bound: at most 3 sessions (1 repair, up to 2 copy judgment). Page-kind remedies are proven free: every declared code has a remedy, the emitted repair brief for a hand-planted page finding carries it, and the rendered repair context no longer carries the per-code lists.
- P6 paid proof: one recorder invocation with one ranked page on site-2 (`--units site-2/<slug>`). One real create session writes the page from the corrected text, real assembly, finalization and verification accept it, including a third-party-host credit. Bound: at most 4 sessions (1 create, up to 2 copy judgment, 1 repair if verify finds something). The hub text change (3a) and the label word rule (1a, in P4) are proven free.
- No forced page repair by a model. Stated as unproven in both leaves.
- No retry inside the grant. A failed invocation returns to the operator.
- Estimate: 4 sessions typical, 7 at the ceiling. At the weave average that is about USD 2.30 typical and about USD 4.00 at the ceiling, so the ceiling is over the chart's USD 3. The operator is asked at the handoff review to approve the session bounds with that estimate, or to choose the alternative below.
- Alternative for the operator: a prerequisite machinery leaf that adds a page-unit plant to `record-fixture-weave.ts`, proven by one known-good case and one deliberate break, with P3 and P6 blocked by it. It costs a seventh leaf, its own paid run and an order between leaves.

## Task

Return disagreements with evidence, and answer directly:

1. Is `record-fixture-weave.ts --units` the only existing machinery that can run a fresh create or repair session of `write-satellite-batch` on fixture content? Check `.claude/workflow/scripts/run-satellite-live-replay.ts` and `.claude/hooks/tests/satellite-trial-cases.test.ts`: can either force a page repair with a real session, or are they replay and script-only?
2. Does a chrome-unit run really exercise P3's change (the remedy record attached in `verify-network.ts` `main`, the repair context without per-code lists)? Does a run with a named chrome unit and no named page unit launch any create session?
3. Which site-2 slug is the best single unit for P6 (third-party-host credit, heading credit, a rank list): one `topn_list`, `provider_review` or `comparison` page? Name it and why.
4. Session bounds: are 3 and 4 right ceilings per invocation from the code?
5. After a run, what else must the leaf redo so the repo's checks stay green (re-render `07-build`, renderer expectations, recording tests)? Name the commands the fixture README gives.
6. Narrowing against the machinery leaf: which do you recommend to the operator and what residual risk does the narrowing carry?

## Limits

- Read-only in the repo. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network. Do not run the recorders.
- A free local probe is allowed in a new temp folder outside the repo. Delete it and say so.
- No git write of any kind.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. The standing-design rules are in `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, the lines starting "Each done-criterion is proven by the cheapest sufficient test" and "A slow or live-run leaf".

## Return

Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/paid-proof-final-check-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/writer-checker-rule-source/slots/paid-proof-final-check-B.md"
```
