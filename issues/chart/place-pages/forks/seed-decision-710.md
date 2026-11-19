# Seed decision #710

## Question

Tamdoma/tamdoma-framework#710: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (3 edits, last 2026-11-19T00:47:11Z); permission admin; pull time 2026-11-19T01:05:22Z.

## Findings (A, 2026-11-19)

- Fix-bar finding (B, C, D): the `view.office === undefined` fallback keeps a wrong concrete ref on stale route facts; corrected below under the operator's grant.
- Non-blocking (B): after #713 a one-office sidecar `resolution_brief` reaches every page; this decision's Not in scope keeps it out; recorded for the operator.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

Operator constraint: the most elegant fix that does not complicate the process (no extra phases, steps, files, operator work or stem growth) while making every page's sources its own office's records and reads.

Implement O1: assembly derives each page brief's section source from the page itself, with two small script changes. The sidecar source becomes the stem's reason (stem brief only); a page brief source is computed, never copied:
1. `plan-units.ts` writes `office` for every local route: its own `office`, else its landing's `offices[0].office`, else its parent's.
   ```ts
   const officeOf = (e: PlanEntry): string | undefined =>
     e.office ?? e.offices?.[0]?.office ?? (e.parent === undefined ? undefined : officeOf(entryOf(e.parent.route)));
   ```
2. `assemble-wireframes.ts` `pageSection` (line 149), with the page's `office` passed in `PageView`:
   ```ts
   const pageSource: Source =
     section.source_tier === 'client_fact'
       ? { kind: 'client_fact', ref: view.office === undefined ? section.source_name : section.source_name.replace(/^locations\/[^/]+\//, `locations/${view.office}/`) }
       : section.source_tier === 'default' ? { kind: 'default', ref: section.source_name }
       : (required[0]?.source ?? { kind: 'default', ref: section.id });
   ```

Contract (`kit/contracts.md`): §Route Facts, `office` is set on every local page (rule above). §Briefs, new paragraph: assembly derives a page brief section `source` from that page (consensus/rare/lock: the source of the section's first required topic on that page, else `{kind: default, ref: <section id>}`; client_fact: the sidecar ref with the `locations/<segment>/` replaced by the page's office; default unchanged). §Local Area: the sidecar writes `locations/<office>/geo-areas.md` literally. §Source Tiers `default`: a library section id, or in a page brief the section's own id.

Gate: no new check, since the wrong state can no longer be produced. Two acceptance edits in `resolve`: page-brief `default` may resolve to the section's own id; a stem-brief ref with `<office>` resolves once per office of the stem's pages.

Tests: `.claude/hooks/tests/ia-spine.test.ts` stage 6, add a two-office-one-stem hand set asserting every page brief section names only its own read and `locations/<own office>/`. Recorded Buffalo replays (`wf-c1`, `wf-c5a`, `wf-c5b`) may need recapture if they compare `route-facts.yaml` (unverified).

Risks: R1 a landing with several offices makes `offices[0]` arbitrary (`ia-plan.ts:349` allows it; occurrence unverified). R2 `hasRouteFacts` (`wireframe-scripts.ts:84`) keys on `office`, so a read-less landing would newly get a brief. R3 existing projects must rerun `plan-units.ts` (effect on finished units unverified).

Not in scope: O2 (split stems by office) and O3 (gate-only check), and the follow-ups in R4: `assemble-wireframes.ts:138` stamps the stem tier on every page topic; topic waivers match text across all reads (`verify-section-traceability.ts:175`); a sidecar `resolution_brief` can name one office; write-content Step 5b picks "the location it serves" in prose (`extract-unit-specs.md:762`) and should read the page's office from the same route-facts field.

Done when: Per `kit/contracts.md:200`, each page's `local-area` source is its own office's `locations/<office>/geo-areas.md`, and pooled consensus/rare sources do not name another office's read.

seed decision from Tamdoma/tamdoma-framework#710, taken at import on 2026-11-19, not asked, decided by ivanjuras

Correction 2026-11-19 (A's, under the operator's grant of 2026-11-19T01:23:02Z "if you find holes in my decisions, you can fight it and come up with better solutions"; finding by B, C, D, forks/office-source.md): in `pageSource`, a `client_fact` section whose sidecar ref starts `locations/` on a page with no `office` stops assembly with `EVIDENCE_STALE` naming `plan-units.ts`, instead of copying the sidecar ref; other refs keep the locked fallback. A stem-brief ref with `<office>` on a stem whose pages hold no office reports `SOURCE_UNRESOLVED`. Reason: the locked fallback reproduces the wrong-office ref on stale route facts and the gate passes it.
