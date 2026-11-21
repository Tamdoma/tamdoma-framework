# Design: underscore-deliverable-names

## Binding decisions, verbatim

Copied from the chart `issues/chart/design-lane-runs/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #735 (forks/seed-decision-735.md, Taken)

## Operator decision (Ivan Juras, 2026-11-19)

Accept an optional leading underscore in the name segment of the workspace deliverable pattern in `.claude/hooks/validation/validate-spec-path.ts`:

```diff
-      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/([a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
+      pattern: /deliverables\/([a-z-]+)\/([a-z0-9-]+)\/(_?[a-z0-9-]+)(?:\.[a-z0-9]+|\/.+)?/, description: 'workspace deliverable',
```

This was applied locally and verified. The hook tests pass, and two later finalize runs wrote `_variant-notes.md`, `_mockup-notes.md` and `_photo-treatments.yaml`.

Done when: a design-create-mockup finalize run writes its underscore-named notes files under `deliverables/design/mockups/` with no spec-path refusal.


seed decision from Tamdoma/tamdoma-framework#735, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Checks and proofs, Q3 (#735) (forks/checks-and-proofs.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/checks-and-proofs-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q3 (#735) 3a. Workspace pattern only, per the lock. The recorded finalize names (`_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml`, `_variant-review/summary.json`) go through the real validate-spec-path hook in the flat `deliverables/design/mockups/` dir (refused today, accepted after) and in a project dir; traversal stays refused. Rejected: widening category and shared patterns (no reported refusal, B).

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

Options as asked (forks/signposts.md, Question):

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped.
- 3a at the point the wrong state is created (the declaring skill, the producer); no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf.
- 6a consumer repos are read as evidence and never edited; a producer that adds a field makes its consumer fail loud with no old-shape fallback; satellite fixes apply to future plans and open cycles, live sites are not migrated.

- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: the other leaves' fork answers: path-resolution Q1 and Q2 (one-mockup-layout), path-resolution Q3 (resolver-keeps-output-path), checks-and-proofs Q1 (motion-document-alias), checks-and-proofs Q2 and Q5 (fable-design-pins), checks-and-proofs Q4 (impeccable-html-captures)

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the path decision has one right answer, so the real hook proves it with the recorded finalize names (the model stage's output, recorded from the reported run, handoff 0889dd04) replayed through it. No fresh model run: the change touches no model-facing input. Red first: the flat-directory names are refused on main (charting-proofs P1).

## Leaf architecture

Owned surfaces: `.claude/hooks/validation/validate-spec-path.ts` (the workspace deliverable pattern in `buildWorkspaceOutputPatterns`), and the leaf's hook test.

Exclusions: the category and shared deliverable patterns (recorded Off route); the finalize skill's file names.

State changes and consumers: workspace deliverable names may now start with one `_`. Consumers: `validateSpecPath`, `decideSpecPath` and `specPathFamily` through the PreToolUse hook. Open for the plan: any other reader of the workspace pattern list that relies on a name never starting with `_`.
