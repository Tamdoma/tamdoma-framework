# Final-shape check, slot C

2026-10-05. Disagreements only. My points are stated correctly in the merged drafts. Three new problems, one old one.

## context-acceptance

- G1 The named D&R handoff does not exist. Criterion 3 and the design name `.spec/workspaces/website/orchestrator/handoffs/2026-09-09T22-10-00Z__development-data-extraction-prep.json`. That folder holds four files, all dated 2026-09-18 (`go-live`, `analytics-apply`, `analytics-consent-none`, `analytics-lead-thank-you-pageview`). A `find` for `2026-09-09T22-10-00Z*` in the whole project returns nothing. Only the log names it (`logs/development/dev-build-astro/2026-09-09-dr-maintenance-data-extraction-prep.md:7`).
- G2 Even if it existed, it would list the wrong inputs. That run did three jobs: environment-check, the content-extraction pre-pass, compute-content-batch-assignments (same log, lines 17-22). The new 9a route also runs setup, tailwind-setup, font-setup, content-collections and offer-reservation, which need design tokens and fonts the old handoff had no reason to name.
- Fix for G1 and G2: the leaf writes a new handoff for `development-data-extraction-prep`. Its inputs are dev-build-astro's required website inputs (`SKILL.md:113-127`) resolved to D&R's deliverables. Name the D&R project as the source, not the old handoff. Keep the pass condition as written.
- G3 The grant lacks one operation. The setup job scaffolds Astro and installs packages, which is a network install inside the consumer site folder. Add "package installs inside the scratch consumer site folder" to `operations`.

## delivery-live-check

- G4 The grant is recorded as approved but was not asked. Its `answer` says "added at leaf review (C E8, B F9), operator confirms at dispatch". 32a, 36a and 37a did not cover a $10 spend in this leaf. The rule is that human-only prerequisites have recorded completion before handoff (`shapes.md:150`). Fix: ask the operator one question before this leaf is written to `issues/open/`, and record that answer.
- G5 Criterion 2 says three "child transcripts". With the shell disabled or a low `bashOutputMaxChars`, the host may start no fork, as it does for a failing page line (proof p10). Then no child transcript exists and the criterion cannot be met. Fix: "a child transcript, or the Skill failure record when no fork starts". In that case the reason word comes through the criterion 5 path. The same wording is needed in context-acceptance criterion 1 for the `shell-disabled` and `persisted` cases.
- G6 The grant's `operations` omit rebuilding the consumer. The consumer holds my stand-in pager today, and criterion 2 needs the real pager. Add "rebuilding the scratch consumer from the leaf's branch", as context-acceptance has.

## paged-injection

- G7 Old wording, not from the merge. Why says "Today's framework settings refuse page lines in a trusted consumer". That is true only for skills without `Bash` in `allowed-tools`, which is 11 of 72 (`proof-C.md` F3). Fix: "refuse page lines for skills that do not list Bash".

## Other leaves

No change: host-version-floor, extension-routes, substrate-verify-route, component-build-split, batch-size-fit, route-required. The component-build-split logs exist at the named path. analytics-early-install is held, and I agree nothing depends on it.

## Most important

G1. The fresh-site run points at a handoff file that is not on disk, and the old run it describes did less than the new route does. The leaf must build its own handoff from dev-build-astro's required inputs.
