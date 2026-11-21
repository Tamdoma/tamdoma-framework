# Design: impeccable-html-captures

## Binding decisions, verbatim

Copied from the chart `issues/chart/design-lane-runs/`. Seed-decision Taken sections are copied whole. A's picks are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #736 (forks/seed-decision-736.md, Taken)

## Operator decision (Ivan Juras, 2026-11-19)

Scope the default-route screenshot step to HTML artifacts.

In both `.claude/skills/test-audit-design-impeccable/SKILL.md` (Process step 6 and the checklist line) and `subroutines/phases/whole-skill-default.md` (step 6 and line 118):
- Desktop and mobile evidence is captured "of each audited HTML artifact".
- Add: "When no audited artifact is HTML (a design system's Markdown and YAML), capture nothing; this is complete coverage, not residue."

This was applied locally. The rerun audit of the design system passed with `coverage: complete`.

Done when: design-system-impeccable-audit on a Markdown and YAML design system ends DONE with complete coverage and no screenshots.


seed decision from Tamdoma/tamdoma-framework#736, taken at import on 2026-11-19, not asked, decided by ivanjuras

### Checks and proofs, Q4 (#736) (forks/checks-and-proofs.md, Taken)

A's picks under full autopilot, 2026-11-19, after merged notes, one rebuttal each and the final-shape check (slots/checks-and-proofs-{merged,rebuttal-B,rebuttal-C,final-shape,final-check-B,final-check-C}.md). Not operator words.

Q4 (#736) 4d. The leaf lands the consumer's default-route hunks verbatim (SKILL.md step 6 and checklist line, whole-skill-default.md step 6 and checklist line). The done-test's model stage is the recorded consumer run Buffalo Exterminators handoff 66cd8352, quoted in the leaf design with its three facts (result DONE, coverage complete, "Browser evidence: none required, no audited artifact is HTML") and read date 2026-11-19, cited by path and never copied into framework fixtures. Its model-facing inputs equal head's for this route once the leaf lands. Corrected 2026-11-19 after the leaf review, A's: no synthetic completion-hook case, since it passes on main today and proves nothing (B); the design quotes the consumer's four hunks (B). Reason: a locked done-test cannot be cut, and the recording exists, so no paid run. Rejected: 4a paid run, 4b alone.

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

Excluded here: the other leaves' fork answers: path-resolution Q1 and Q2 (one-mockup-layout), path-resolution Q3 (resolver-keeps-output-path), checks-and-proofs Q1 (motion-document-alias), checks-and-proofs Q2 and Q5 (fable-design-pins), checks-and-proofs Q3 (underscore-deliverable-names)

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the screenshot step is an instruction a model follows, so the recorded-output rule applies: the model stage is proven by the recorded consumer run, whose model-facing input equals head's for this route after the leaf lands. Quoted facts from that log, read 2026-11-19 (charting-proofs P7): `result: DONE`; `coverage: complete`; step 7 "Browser evidence: none required, no audited artifact is HTML". The log was written at 11:21:22 local, one minute after the consumer's SKILL.md edit (11:20:17). whole-skill-default.md at the consumer's base equals main byte for byte; SKILL.md differs only in other routes' table rows. The log stays in the consumer repo, cited by path, never copied into framework fixtures (hard limits). No synthetic completion-hook case: `skill-completion.ts` has no screenshot rule for this route and blocks only on the log's own residue coverage, so such a case passes on main today (B, slots/checks-and-proofs-final-check-B.md) and would prove nothing (no vanity tests). No paid run.

The consumer's hunks, which the leaf lands verbatim (git diff -U0 at Buffalo Exterminators, read 2026-11-19; SKILL.md line numbers are the consumer's, on main step 6 is at about line 144 and the checklist line at about 177; whole-skill-default.md is identical to main):

```diff
diff --git c/.claude/skills/test-audit-design-impeccable/SKILL.md w/.claude/skills/test-audit-design-impeccable/SKILL.md
index ed8491278..b69f75b7a 100644
--- c/.claude/skills/test-audit-design-impeccable/SKILL.md
+++ w/.claude/skills/test-audit-design-impeccable/SKILL.md
@@ -144 +144 @@ interface AntiAiDesignSmellFailure {
-6. Route evidence capture by route: `default` captures 1440px desktop and 390px mobile evidence through `connectors/browser-automation`, or through an existing `browser_packs:` recipe when the blueprint already references one, for audit artifacts written under the run directory; `rendered-variants` captures per-variant rendered evidence through `kit/scripts/review-variants.mjs` per `phases/rendered-variant-review`.
+6. Route evidence capture by route: `default` captures 1440px desktop and 390px mobile evidence of each audited HTML artifact through `connectors/browser-automation`, or through an existing `browser_packs:` recipe when the blueprint already references one, for audit artifacts written under the run directory, and captures nothing when no audited artifact is HTML (a design system's Markdown and YAML); `rendered-variants` captures per-variant rendered evidence through `kit/scripts/review-variants.mjs` per `phases/rendered-variant-review`.
@@ -177 +177 @@ Run directory convention: `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/`.
-- [ ] Browser evidence routes through `connectors/browser-automation` or an existing matching `browser_packs:` entry.
+- [ ] Browser evidence of each audited HTML artifact routes through `connectors/browser-automation` or an existing matching `browser_packs:` entry.
diff --git c/.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md w/.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md
index 9fa330979..8de39d1c6 100644
--- c/.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md
+++ w/.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md
@@ -85 +85 @@ interface AntiAiDesignSmellFailure {
-6. Capture 1440px desktop and 390px mobile evidence through `connectors/browser-automation`, or through an existing `browser_packs:` recipe when the blueprint already references one, for audit artifacts written under the run directory.
+6. Capture 1440px desktop and 390px mobile evidence of each audited HTML artifact through `connectors/browser-automation`, or through an existing `browser_packs:` recipe when the blueprint already references one, for audit artifacts written under the run directory. When no audited artifact is HTML (a design system's Markdown and YAML), capture nothing; this is complete coverage, not residue.
@@ -118 +118 @@ Run directory convention: `<deliverable_dir>/<phase>-<YYYY-MM-DD>-<attempt>/`.
-- [ ] Browser evidence routes through `connectors/browser-automation` or an existing matching `browser_packs:` entry.
+- [ ] Browser evidence of each audited HTML artifact routes through `connectors/browser-automation` or an existing matching `browser_packs:` entry.
```

## Leaf architecture

Owned surfaces: `.claude/skills/test-audit-design-impeccable/SKILL.md` (Process step 6, browser-evidence checklist line), `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md` (step 6, browser-evidence checklist line). No test file: the proof is the recorded run read against these hunks.

Exclusions: the rendered-variants, composition-slots and satellite routes; SKILL.md's route table.

State changes and consumers: a default-route audit of only non-HTML artifacts records no browser evidence. Consumer: `.claude/hooks/posttool/skill-completion.ts` reads the log's coverage. No script, hook or test reads the changed sentences (B, C final checks).
