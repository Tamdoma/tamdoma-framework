# Design: fable-design-pins

## Binding decisions, verbatim

Copied from the chart `issues/chart/design-lane-runs/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #734 (forks/seed-decision-734.md, Taken)

## Operator decision (Ivan Juras, 2026-11-19)

Run `design-create-design-system` and `design-variant-batch` on `claude-fable-5-2` at `medium`, through a dedicated Fable batch slot. Planning, finalize, audits and the Lens upload stay on their current pins. The change below was applied locally and used for a full design phase (design system, one homepage variant, two redesign rounds, finalize, content verify, audit, Lens publish). Ship it as is:

- `.claude/skills/_shared/constants/batch-slot-pool.json`: new group `{"name":"fable","model":"claude-fable-5-2","effort":"medium","members":["meta-batch-slot-11"],"capacity":1}`. Slot files regenerated with `.claude/skills/_shared/scripts/make-batch-slots.sh`, so every slot description reads "of 11", and `meta-batch-slot-11/SKILL.md` is new.
- `design-create-design-system/SKILL.md` and `design-variant-batch/SKILL.md` frontmatter: `model: claude-fable-5-2`, `effort: medium`.
- `.claude/workflow/effort-pins/design-fable.md`: the pin basis record.
- `.claude/workflow/scripts/contracts-verify.ts`: `ExpectedModel` gains `'claude-fable-5-2'`. `EFFORT_ORACLE` entries for the two skills and `meta-batch-slot-11` are `paired_check` against `design-fable.md`.
- `.claude/hooks/tests/skill-effort-pins.test.ts`: the slot count is 11.
- Recorded-session tests check each recording against the pin it was recorded at, not the live skill pin:
  - `declared-surfaces.test.ts`: per-stage `recordedPin`. The `skillPin` helper was removed.
  - `media-intake-spine.test.ts`: uses `session.tier_check`.
- `.claude/hooks/tests/context-loading-coverage.md`: regenerated with `scan-context-loading.ts`.

Done when: `bun run hooks:verify` passes with the Fable pins, and a design-variant-batch round dispatches on `meta-batch-slot-11` without `slot-worker-pin-mismatch`.


seed decision from Tamdoma/tamdoma-framework#734, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Checks and proofs, Q2 (#734) (forks/checks-and-proofs.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/checks-and-proofs-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q2 (#734) 2a. Proof at the real pretool-skill.ts boundary with the committed batch-slot-pool.json and the generated meta-batch-slot-11 frontmatter: design-variant-batch claiming meta-batch-slot-11 is allowed, claiming meta-batch-slot-1 is refused slot-worker-pin-mismatch. No capacity assert (slot-dispatch.test.ts covers it, B). Rejected: 2b paid Fable launch.

### Checks and proofs, Q5 (#734) (forks/checks-and-proofs.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/checks-and-proofs-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q5 (#734) The effort-guard.ts `modelFamily` gap is recorded under seed-decision-734 Findings as non-blocking. C's standing dissent: Fix bar.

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

Excluded here: the other leaves' fork answers: path-resolution Q1 and Q2 (one-mockup-layout), path-resolution Q3 (resolver-keeps-output-path), checks-and-proofs Q1 (motion-document-alias), checks-and-proofs Q3 (underscore-deliverable-names), checks-and-proofs Q4 (impeccable-html-captures)

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the pins and slot pool are mechanical with one right answer, so `contracts:verify`, the selftest and the leaf's boundary test prove them. The dispatch clause is proven at the real pretool-skill.ts boundary with committed files (A's reading of "a design-variant-batch round dispatches": the dispatch verdict at the guard, not a paid model round; the other reading, a real Fable round, needs a grant under need N1 and is not taken). Criterion 1 cites `bun run hooks:verify`, which the lock names: it is neither `checks` nor `merge_checks` by name in issues/config.yaml, and the leaf runs it in its own clean worktree as its proof, naming the property no smaller test proves (A's reading; precedent: timed-out-case-keeps-its-root criterion 4 cited framework:verify with its property). Baseline: a clean-worktree `bun run hooks:verify` at HEAD (charting-proofs P6). No model stage, no paid call. Recorded-session tests check each recording against the pin it was recorded at, so no recording is re-recorded or hand-patched.

## Held disagreements

- not a decision, the decision stands. Against forks/seed-decision-734.md (Findings): effort-guard.ts `modelFamily` matches only `opus|sonnet|haiku`, so on a host whose `availableModels` lists family names (`['opus','sonnet','fable']`) a Fable pin is refused `model-not-available` (charting-proofs P5). No settings file on this host sets availableModels. Raised by C (slots/checks-and-proofs-rebuttal-C.md). State: recorded by A as non-blocking under autopilot, not acted on; C holds it is a Fix-bar finding.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/constants/batch-slot-pool.json` (the `fable` group), the slot skill files `make-batch-slots.sh` regenerates (`meta-batch-slot-1` to `-11`, with `meta-batch-slot-11/SKILL.md` new), `design-create-design-system/SKILL.md` and `design-variant-batch/SKILL.md` frontmatter, `.claude/workflow/effort-pins/design-fable.md` (new), `.claude/workflow/scripts/contracts-verify.ts` (`ExpectedModel`, `EFFORT_ORACLE`), `.claude/hooks/tests/skill-effort-pins.test.ts` (slot count), `declared-surfaces.test.ts` (per-stage `recordedPin`, `skillPin` removed), `media-intake-spine.test.ts` (`session.tier_check`), `.claude/hooks/tests/context-loading-coverage.md` (regenerated by `scan-context-loading.ts`), and the leaf's boundary test.

Reference: the operator's applied change sits uncommitted in the Buffalo Exterminators working tree on framework release 33ddfafc. That tree also carries other seeds' edits (its `skill-effort-pins.test.ts` diff removes about 140 lines, mostly #729's pin tests, owned by the review-copy-cost chart). Take only the lines the decision names. The consumer repo Buffalo Exterminators is read only (signpost 6a, hard limits).

Interfaces: group shape `{"name","model","effort","members","capacity"}` as in the decision. Slot pin read at dispatch: `pretool-skill.ts` passes the slot's frontmatter pin as `slotPin` to `evaluateDispatch` (`effort-guard.ts`), which refuses `slot-worker-pin-mismatch` on any model or effort difference.

Exclusions: effort-guard.ts `modelFamily` (Held disagreements); planning, finalize, audit and Lens pins; the live-pin tests and recorder opus mentions recorded Off route in the chart.

State changes and consumers: the pool gains an 11th slot in a capacity-1 group. Consumers: the slot claim in pretool-skill.ts, `make-batch-slots.sh`, `slot-dispatch.test.ts` (capacity and second-claim refusal), every slot description ("of 11"). Open for the plan: any other reader of the pool's group list or slot count, and any other test reading the two skills' live pins, which follows the decision's recorded-pin pattern.
