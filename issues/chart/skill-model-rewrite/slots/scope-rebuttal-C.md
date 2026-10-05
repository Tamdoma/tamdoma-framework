# Slot C rebuttal: K2 scope and IA checker

Read 2026-10-05 at main `852bf22ef`: `scope-merged.md`, `scope-A.md`, `scope-B.md`, `ia-check-B.md`. Disagreements only. `SM:<line>` is `scope-merged.md`. Paths are under `.claude/` unless they start with `slots/`.

## 1. D1-D6

### D1 Blueprints and workflow docs. No change: reference only.
- X1 Strongest objection to B (in): nothing judges the result. No scripted gate reads main-session behaviour, the 3+3 runs launch one skill and never read a blueprint, and these files hold the most pins (`SM:29`). The 4a audit would be the only proof for 713K of text.
- X2 One correction in B's favour. `SM:29` says "never injected into a fork". `skills/meta-create-blueprint/SKILL.md:176,313` reads `workspaces/global/blueprints/_template.md` in a fork. That one file is authoring surface and belongs in G2 (`SM:17` omits it).

### D2 Prescribed style in authoring skills. No change: separate leaf.
- X3 Strongest objection to B (same rewrite): a prescribed-style hunk is an intended meaning change. In one diff with a no-loss rewrite, the auditor cannot separate it from a loss. G3 already uses this reason for stale facts (`SM:18`).
- X4 I take one point from B. The separate leaf must cover each template the meta skills select, not `_template` alone (`scope-B.md:23`, `skills/meta-create-skill/SKILL.md:164-168`).

### D3 Client-facing text. I change part of my position.
- X5 My fact T2 is wrong as used at `SM:41`. The 43 files are picked by name, not by reader. 13 are in `dev-build-astro`, 8 are authoring templates in the two meta skills, and 3 of the 43 are directories. The count is not "client-facing text".
- X6 I drop my file-name rule (`SM:38`). New rule: text is frozen when it is copied into an output a person reads, or parsed downstream. That covers deliverable skeletons, quoted question strings and fenced output examples. Other files named "template" follow D2 or K3.
- X7 I keep byte-stable for that narrower set. Strongest objection to B (reword if propositions stay): the audit verdicts are "kept, lost, meaning changed" (`forks/conservation-proof.md`, 4a). None of them measures how a question reads to a client. B's own example, the quoted routing question at `skills/arch-create-ia/subroutines/detection/business-scope.md:81-89`, is such a string.
- X8 Strongest objection to my side: the frozen set must be listed per skill before the rewrite starts (A S12). Without the list the rule is applied by the rewriter's judgement.

### D4 Skill descriptions. No change: out.
- X9 Strongest objection to B (in, "keeping trigger coverage"): no check exists for trigger coverage. `hooks/scripts/scan-skill-shape.ts:645` checks only that a description field is present on inputs. The gain is small: 25,707 characters.
- X10 Strongest objection to my side: blueprints dispatch skills by name, so selection by description matters less here than in a normal project. The risk is low on both sides. Out costs nothing.

### D5 Stale facts. I change position on approval.
- X11 One approval per skill list is enough. Per-fix approval only where the fix changes a check or a client-visible output, such as `skills/test-audit-technical-seo/subroutines/validation/ecommerce-seo-validation.md:190`.
- X12 My two sources were from memory. A and B read the Google pages today (`scope-A.md:33`, `scope-B.md:37-39`). Use theirs.

### D6 Other model-read text. I change position to B's rule.
- X13 "Include only when a named first-party consumer reads or emits it" (`SM:57`) answers my list without an operator round per folder. The inventory is built in the first leaf.
- X14 Code-emitted text: no change, out. B's "owned prose in generators" has one known target, `skills/_shared/scripts/make-batch-slots.sh`, and its output is one inject line with no prose (`skills/meta-batch-slot-7/SKILL.md:17`).

## 2. Facts and agreed points

- Y1 `SM:11` N5 is tagged (B,C). The Google source is B's only. Mine was from memory.
- Y2 `SM:12` N6 is tagged (A,C). The blueprint lines `workspaces/website/blueprints/ecommerce-website.md:691,1033` are A's only. I confirmed them.
- Y3 `SM:71` I8 says nothing about pageType is scripted until K4. One part is the same in all three forms and can be scripted now: the HOME row has pageType `CUSTOM` (`skills/arch-create-ia/kit/contracts.md:142`, `subroutines/output/site-tree-diagram.md:57`, `kit/architecture-template-service-area-business.md:37`). I drop my "accept the union" proposal (`slots/ia-check-C.md` I1). B is right that it hides the contradiction (`slots/ia-check-B.md:5`).
- Y4 `SM:72` I9, PLB or SAB. I change position to B's PLB. In the pilot diff `mapping/plb-locations.md` changed more than `mapping/sab-service-areas.md` (844 against 769 characters, `slots/probe-repair-C.md` per-file table), and the re-audit found a loss there (F41, `forks/conservation-proof.md` probe result).
- Y5 `SM:67` I4 takes scope from the deliverable frontmatter. That value is model output. With `business_type` unset, a wrong detection passes unnoticed. Add: the runner passes the fixture's expected `business-type`, and the checker fails when the frontmatter differs. This puts the rewritten `detection/business-type.md` under the gate.
- Y6 `SM:65` I2, category rule. The scriptable form catches a hub written with TYPE `CUSTOM` under `/services/`. A hub written with TYPE `SERVICE` is not detectable from the tree (`slots/ia-check-B.md:11`). Record this as a named limit.

## 3. Missing operator decisions

- Q1 May stale-fact and contradiction fixes edit a blueprint when D1 is "out"? N6 has two blueprint lines, and the navigation file name conflict has a blueprint side (`workspaces/website/blueprints/local-business-website.md:653`). Recommended: yes, as their own commits. D1 limits rewording only.
- Q2 Order for the pilot. The checker rules and the before-runs depend on the pageType decision (N3) and on C1-C8. Recommended: decide and commit the arch-create-ia contradiction fixes first, take the base commit and before-runs after them, then rewrite. Reason: a rule on a contradicted table fails the before-runs or passes them by chance (`slots/ia-check-C.md:12`).
- Q3 D3 needs an owner for the per-skill frozen list (X8). Recommended: the leaf brief carries it, and the independent auditor checks it before the rewrite starts.

## 4. Result

My final positions: D1 reference only, D2 separate leaf, D3 byte-stable for copied-out and parsed text only, D4 out, D5 one approval per list, D6 B's consumer rule. The operator decision that blocks the pilot is Q2: fix the arch-create-ia contradictions, including pageType, before the base commit.
