# Motion alias and proof forms for the locks (#737, #734, #735, #736)

## Question

Q1 (#737). Which `document` alias does motion-vocabulary accept? 1a an unshadowed `const` whose initializer is the unbound global `document`, through the existing binding context; 1b also `window.document` and `globalThis.document` initializers; 1c no checker change, a kit authoring rule.

Q2 (#734 done-test "a design-variant-batch round dispatches on meta-batch-slot-11 without slot-worker-pin-mismatch"). 2a the guard's verdict at the real pretool boundary on a real batch handoff (no model call), since the mismatch is decided before any model runs; 2b one paid Fable launch.

Q3 (#735 done-test "a design-create-mockup finalize run writes its underscore-named notes files under deliverables/design/mockups/ with no spec-path refusal"). 3a the finalize run's recorded write paths (committed mockup-bundle / mockup-video mockups-finalize recordings) fed through the real validate-spec-path hook, flat and project layout; 3b a paid finalize run.

Q4 (#736 done-test "design-system-impeccable-audit on a Markdown and YAML design system ends DONE with complete coverage and no screenshots"). The leaf changes model-facing skill text and no recording of this audit exists (C). 4a one real audit run under an operator-approved grant (the leaf waits on N1); 4b deterministic proof that the route text and completion hook accept a no-screenshot design-system log, with the run's behavior stated unproven; 4c both.

Q5 (#734 findings). effort-guard.ts `modelFamily` matches opus|sonnet|haiku only (B X2, C), nine more tests read live pins (B X3), recorders hard-code opus (B X4). Which, if any, is a Fix-bar finding against the lock, and which is recorded only?

### Carries

- Locks: forks/seed-decision-734.md, 735, 736 (verbatim; only a Fix-bar finding counts).
- Signposts: forks/signposts.md Taken (4a recordings first; paid run only under an operator-approved grant; deterministic work split from re-record work).
- Host fact (A, 2026-11-19): neither ~/.claude/settings.json nor the repo .claude/settings.json sets availableModels.
- Maps: slots/map-A.md, map-B.md, map-C.md.

## Findings

Map: Q1 (A,B,C) prefer a checker change; C adds window/globalThis. Q2 (B,C) free guard proof possible via slot-dispatch.test.ts / effort-guard.test.ts paths; B lists the lock's dispatch as one Fable launch. Q3 (B,C) hook test, no paid run; B: under one layout, project-dir underscore files already pass the `\/.+` tail. Q4: no recording (C); B and C differ on paid vs deterministic.

## Taken

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/checks-and-proofs-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q1 (#737) 1a. A binding declared `const` and initialized directly from the unbound global `document`, with neither name shadowed, counts as `document` in `unwrapQuery`. The const check reads the declaration kind (as `collectLiteralBindings` does), not Babel's `binding.constant`. `unwrapQuery` receives the constant-binding context at all four call sites, including `extractObserverContract`. Corpus cases: const alias passes; reassigned `let` fails; outer-scope alias used inside a nested function passes; the existing shadowed-parameter case stays failing. Reason: simplest rule that fixes the reported form; no authored use of window.document or globalThis.document on main (B grep). Rejected: 1b (C's standing dissent: same false failure could hit Astro and pitch callers), 1c kit rule only.

Q2 (#734) 2a. Proof at the real pretool-skill.ts boundary with the committed batch-slot-pool.json and the generated meta-batch-slot-11 frontmatter: design-variant-batch claiming meta-batch-slot-11 is allowed, claiming meta-batch-slot-1 is refused slot-worker-pin-mismatch. No capacity assert (slot-dispatch.test.ts covers it, B). Rejected: 2b paid Fable launch.

Q3 (#735) 3a. Workspace pattern only, per the lock. The recorded finalize names (`_variant-notes.md`, `_mockup-notes.md`, `_photo-treatments.yaml`, `_variant-review/summary.json`) go through the real validate-spec-path hook in the flat `deliverables/design/mockups/` dir (refused today, accepted after) and in a project dir; traversal stays refused. Rejected: widening category and shared patterns (no reported refusal, B).

Q4 (#736) 4d. The leaf lands the consumer's default-route hunks verbatim (SKILL.md step 6 and checklist line, whole-skill-default.md step 6 and checklist line). The done-test's model stage is the recorded consumer run Buffalo Exterminators handoff 66cd8352, quoted in the leaf design with its three facts (result DONE, coverage complete, "Browser evidence: none required, no audited artifact is HTML") and read date 2026-11-19, cited by path and never copied into framework fixtures. Its model-facing inputs equal head's for this route once the leaf lands. Corrected 2026-11-19 after the leaf review, A's: no synthetic completion-hook case, since it passes on main today and proves nothing (B); the design quotes the consumer's four hunks (B). Reason: a locked done-test cannot be cut, and the recording exists, so no paid run. Rejected: 4a paid run, 4b alone.

Q5 (#734) The effort-guard.ts `modelFamily` gap is recorded under seed-decision-734 Findings as non-blocking. C's standing dissent: Fix bar.
