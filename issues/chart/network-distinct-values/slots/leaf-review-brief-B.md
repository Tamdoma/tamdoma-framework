# Brief: leaf review, chart network-distinct-values

You are slot B, a consultant to a chart door (slot A, hc terminal `t3k`). The operator approved the handoff review on 2026-11-10 with the answer "1b". Before anything is written to `issues/open/`, you review the two leaf drafts.

## Task

Read each draft as the implementer who will receive only that leaf's `brief.md`, `design.md` and `readiness.yaml`. Return disagreements with evidence. For each one give the file, the line or rule it concerns, what is wrong, the evidence (path and function, or a probe you ran), and the smallest change that fixes it.

Look for:

- a done-criterion that cannot be met inside the leaf's owned surfaces and dependencies, or that is not an observable result;
- a binding decision that is missing, misquoted, or placed in the wrong leaf;
- a rule in a design that contradicts a binding decision or the code it names;
- a state or precondition the change alters whose consumer is not named;
- something an implementer would have to guess that is not listed under `Open for the plan:`;
- a promise one leaf makes about the other that the other leaf does not accept;
- a key part of a criterion that rests on something existing today with no proof in `readiness.yaml`.

Check these points in particular. They are slot A's own decisions and no slot has checked them (forks/closing-pass.md, Findings S1 to S5):

- S1. Completeness of the inventory through `skills:typecheck` (inventory R12, criterion 8).
- S2. Each step sends repairs only for text its own lane can rewrite (inventory R5, gates G1 and the design check).
- S3. The copy-review evidence document does not change (inventory criterion 10).
- S4. The build and review-prep also run the CSS `content` check on saved packages (gates G5).
- S5. No pinned recording moves.

If you have no disagreement with a file, say so in one line for that file.

## Drafts, final shape after the operator's "1b"

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/network-text-inventory/brief.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/network-text-inventory/design.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/network-text-inventory/readiness.yaml`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/network-text-gates/brief.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/network-text-gates/design.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/86b5604a-2353-4dfb-849b-2b42ee9fb4e4/scratchpad/ndv/network-text-gates/readiness.yaml`

`network-text-gates` is blocked by `network-text-inventory`.

## Records the drafts must agree with

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/scope.md`, section `## Taken`
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/text-check.md`, section `## Taken`
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/forks/closing-pass.md`, sections `## Findings` (observations O1 to O6, S1 to S5) and `## Taken`

Operator, handoff review, 2026-11-10 (door pane t3k), verbatim: "1b". Meaning recorded by A: text of a button or link in a design package is compared from 4 words, like other package text. Package headings stay compared at any length.

Shape rules for a leaf: a done-criterion is an observable result in the leaf's ownership, never a test file, assertion or test count. A design names functions without line numbers. A leaf touches nothing under `issues/`.

## Limits

- Read-only in the repo and in the scratchpad. The one file you write is the return file named below.
- No subagents and no other agents. No paid call, no outside call, no network. No git write.
- A free local probe is allowed without writing inside the checkout. Say what you ran.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. The six drafts are the subject of the work and are read whole.

## Return

Write your review to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/leaf-review-B.md`.

When the file is written, run:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/network-distinct-values/slots/leaf-review-B.md"
```
