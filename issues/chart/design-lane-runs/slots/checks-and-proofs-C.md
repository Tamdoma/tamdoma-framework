# Fork Notes: checks-and-proofs — Slot C

## Q1 (#737 — `document` alias in `motion-vocabulary`)

- **Pick: `1b`** — accept unshadowed constant aliases (`constantBindings`) initialized from unbound `document`, `window.document`, or `globalThis.document` (and chains), plus direct `window.document.querySelectorAll` / `globalThis.document.querySelectorAll`.
  - *Reason:* `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`collectBindingContext`) already computes `referenceBindings` and `constantBindings`. Supporting `window.document`/`globalThis.document` adds ~10 lines over `1a`, prevents identical false failures across mockup, Astro, and pitch callers, and still rejects element-scoped queries (`el.querySelectorAll`).
  - *Cost:* ~15 lines in `index.js` (both AST passes, including `extractObserverContract`) + unit tests.
- **Rejected:** `1a` leaves `const d = window.document`/`globalThis.document` failing identically; `1c` violates signpost 3a (prompt friction instead of fixing the checker; leaves Astro/pitch failing on valid JS).
- **Evidence:** *practitioner* (2026-11-19): `.claude/skills/_shared/libraries/motion-vocabulary/index.js` (`unwrapQuery`, `collectBindingContext`, `collectVariableEvidence`, `resolveCollectionSelector`, `extractObserverContract`); `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js`; `.claude/skills/dev-create-pitch/scripts/verify-pitch-motion-coverage.js`; `issues/seeds/737-motion-vocabulary-check-fails-a-reveal.md`.
- **Pitfalls & removals:** Shadowed `document`/`window`/`globalThis` or reassigned `let d` → require `!referenceBindings.has(rootId)` and `constantBindings.has(bindingId)`. Missing second AST pass (`extractObserverContract`) → destructure `constantBindings` there and share one helper.
- **Unasked question:** Exclude `document.querySelectorAll.bind(document)`? Yes—unreported and out of scope.

## Q2 (#734 — Dispatch done-test)

- **Pick: `2a`** — real `pretool-skill.ts` / `effort-guard.ts` boundary test on a real `design-variant-batch` handoff targeting `meta-batch-slot-11` (plus negative assertion that `meta-batch-slot-1` blocks `slot-worker-pin-mismatch`), no model launch.
  - *Reason:* `slot-worker-pin-mismatch` is decided before spawn in `.claude/hooks/infrastructure/effort-guard.ts` (`evaluateDispatch`) via `.claude/hooks/pretool/pretool-skill.ts`. Matches signpost 4a; avoids host paid-launch denial.
  - *Cost:* Does not re-verify live API acceptance of `claude-fable-5-2` (already proven in Buffalo per `seed-decision-734.md`).
- **Rejected:** `2b` (paid Fable launch): host-blocked, costs money, adds zero proof for a pre-spawn hook verdict.
- **Evidence:** *operator* (2026-11-19): `issues/chart/design-lane-runs/forks/seed-decision-734.md`. *practitioner* (2026-11-19): `.claude/hooks/infrastructure/effort-guard.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/hooks/tests/slot-dispatch.test.ts`.
- **Pitfalls & removals:** Testing `evaluateDispatch` alone misses pool/frontmatter reads → run through `pretool-skill.ts` using real `batch-slot-pool.json` and `meta-batch-slot-11/SKILL.md`.
- **Unasked question:** Also assert `fable` `capacity: 1` blocks a second concurrent claim? Yes—confirms pool parsing.

## Q3 (#735 — Finalize done-test)

- **Pick: `3a`** — feed exact underscore write paths from committed `mockup-{bundle,video}` `mockups-finalize` recordings through `validate-spec-path` in both flat (`deliverables/design/mockups/_*.{md,yaml}`) and project (`deliverables/design/mockups/<project>/_*.{md,yaml}`) layouts.
  - *Reason:* Recordings already write `_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml`; only the hook regex changed. Free under signpost 4a.
  - *Cost:* No fresh finalize launch (already proven twice in Buffalo per `seed-decision-735.md`).
- **Rejected:** `3b` (paid finalize run): host-blocked; tests unchanged model behavior.
- **Evidence:** *operator* (2026-11-19): `issues/chart/design-lane-runs/forks/seed-decision-735.md`. *practitioner* (2026-11-19): `.claude/hooks/tests/fixtures/mockup-{bundle,video}/recordings/mockups-finalize/transcript.jsonl`; `.claude/hooks/validation/validate-spec-path.ts` (`buildWorkspaceOutputPatterns`).
- **Pitfalls & removals:** Recording's raw `mockups/mockup/_variant-notes.md` already passed without the fix (matched `\/.+` after `mockup`) → must test stripped flat `deliverables/design/mockups/_variant-notes.md` plus traversal negatives.
- **Unasked question:** Add `_?` to sibling `category deliverable` and `shared category deliverable` patterns in `validate-spec-path.ts` or keep lock-strict? (Small scope call.)

## Q4 (#736 — Design-system audit done-test)

- **Pick: `4b`** — deterministic proof that `inject-context.ts` delivers the HTML-scoped step 6 on `default` (preserving `rendered-variants` in `SKILL.md`) and `skill-completion.ts` accepts a zero-screenshot `coverage: complete` design-system audit log, explicitly stating fresh framework-side model behavior unproven (relying on Buffalo's pass in `seed-decision-736.md`).
  - *Reason:* No committed recording exists to re-record; waiting on a paid grant (`4a`/`4c`) parks a locked, operator-verified 2-file doc edit indefinitely behind host launch denials (signposts 1a/4a).
  - *Cost:* Fresh framework-side live audit behavior remains unverified until an operator-approved run.
- **Rejected:** `4a`/`4c` park a locked 2-file fix on a host-denied paid run with no existing recording fixture.
- **Evidence:** *operator* (2026-11-19): `issues/chart/design-lane-runs/forks/seed-decision-736.md`. *practitioner* (2026-11-19): `.claude/skills/test-audit-design-impeccable/{SKILL.md,subroutines/phases/whole-skill-default.md}`; zero `design-system-impeccable-audit` recordings in `.claude/hooks/tests/fixtures/`.
- **Pitfalls & removals:** Desyncing `SKILL.md` vs `whole-skill-default.md` or breaking `rendered-variants` → assert both files' step 6 and checklist lines in a test.
- **Unasked question:** Whether to open a separate follow-on recording leaf if a design-system-audit spine fixture is later wanted.

## Q5 (#734 findings — Fix-bar vs recorded-only)

- **Pick:** **`effort-guard.ts` `modelFamily` = Fix-bar (fix in #734 leaf); 9+ other live-pin tests = recorded-only; recorder opus mentions = recorded-only.**
  - *Reason:* (1) `effort-guard.ts` `modelFamily` (`/^claude-(opus|sonnet|haiku)-/`) returns `null` for `claude-fable-5-2`; though this host omits `availableModels`, any host with managed/user family allowlists (`["opus","sonnet","fable"]`) deterministically blocks all Fable skills with `model-not-available`. (2) The other 9+ live-pin tests (`composition-spine.test.ts`, `finished-site-review.test.ts`, `schema-spine.test.ts`, `writer-proof.test.ts`, `csp-spine.test.ts`, `client-voice-spine.test.ts`, `local-area-facts.test.ts`, etc.) never test `design-create-design-system` or `design-variant-batch`; `hooks:verify` passes without touching them (signpost 7a). (3) Recorders (`declared-surfaces/scripts/capture.ts`, `record-mockup-{bundle,video}.ts`) launch parents on `claude-sonnet-5-5`/`medium` and read child pins via `skillPin(skill)`; their only `claude-opus-5-5` strings are prose comments—zero breakage.
  - *Cost:* One-token regex edit + unit test + dated Fix-bar note on `seed-decision-734.md`.
- **Rejected:** Recording `effort-guard.ts` leaves a latent runtime block on family-allowlisted hosts; treating the 9+ tests or recorder comments as Fix-bar breaks signpost 7a without a #734 failure.
- **Evidence:** *practitioner* (2026-11-19): `.claude/hooks/infrastructure/effort-guard.ts`, `.claude/hooks/tests/effort-guard.test.ts`, `.claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts`, `.claude/workflow/scripts/record-mockup-{bundle,video}.ts`.
- **Pitfalls & removals:** Untested family alias → add `effort-guard.test.ts` cases for `claude-fable-5-2` with `user: ['fable']` (allow) and `['opus']` (block).
- **Unasked question:** Generalize `modelFamily` to `/^claude-([a-z]+)-/` so future Claude families never repeat this bug? Yes.
