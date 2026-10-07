# Merged territory map: Stopsol intake #123-#175

Base: framework HEAD 09f8b8047. Stopsol runs release dbfc9b7db (main 069b4ef82), 322 commits behind, with 112 locally patched framework files. Tags: (A), (B), (A,B) = slots that reached the point independently. Locks L01-L12 are B's list, accepted by A.

## Status corrections after merge

- #160, #168 delivered upstream; close with commits (A,B). #160: 5f1a69f5e, 82c250dd6, e9e8fa5df. #168: b578a9b98, fcde509be, b3317688e.
- #142 PARTIAL, not delivered (A). Route was fixed (subroutine now says `Route: composition-slots`, composition-slot-audit.md:126), but it still never asks for `## Summary` + one `Coverage:` line, which validate-log-route.ts:81-99 requires. B called it delivered.
- #143 PARTIAL, not delivered (A). 601be7524 made offer keys optional, but `workspace` stays required (offer-reservation.md:10-14), the route still always lists prep/offer-reservation (dev-build-astro SKILL.md:255-263), validate-handoff-schema.ts:365-368 checks required inputs of every route entry, and the blueprint phase (local-business-website.md:137-145) binds no `workspace`. B called it delivered.
- #169 NOT a missing owner (B). schema-graph-rendering.md:11 already tells the per-page worker to emit one JSON-LD block, and dev-assemble-batch injected it already in 615211271, which is inside Stopsol's release. A's subagent had called the owner removed. The worker did not follow an existing rule once. Goes to Fog of verifier-boundaries pending a same-HEAD replay (B X05).
- #133 latent: 3.71 s vs 5 s budget on this host, consumer timing unmeasured (A,B).
- #137 worse at HEAD: blepsis `--output` under .spec is blocked by the classifier (A,B).
- New regression (A): e9e8fa5df set mockup `lens-client-review` to `route: site-review` (local-business-website.md:94), so mockup publish never runs.
- Cross-cutting pitfall (A,B): Stopsol patches target the old release and several conflict with HEAD. Leaves are designed from HEAD, never ported from the Stopsol diff. Human step: operator discards Stopsol's local framework edits before its next update (admin-factory-update stops on local edits).

## Proposed charts, forks, order

Each line: chart slug, seeds, forks in take order. "no fork" = point repair, handoff after map.

M1 `phase-outcomes`: #124, #125, #128, #152, #159, #123 count, #145, #158. Locks L01, L02.
- selection (A F1.3, B C01-Q1): fixed 3 candidates vs operator-written selected-artifact record that narrows later gates. Selection must be operator-written, never a worker's summary.json (A). Selection invalidates on later refinement (B).
- close-rule (A F1.1, B C02-Q1): history/full-batch supersession vs current obligations keyed by unit with history kept. Coverage today is file existence only (A).
- accepted-residue (B C02-Q2, A F1.2): residue stays invalid vs scoped accepted-residue outcome. Where decisions live: state.md frontmatter vs userprompt control (A).
- review-outcome (A #158, B C08-Q1): durable per-unit review outcome vs output existence. Now in batch-size-fit.ts:92 (A).

M2 `mockup-delivery`: #123 route/video, #126, #127, #129, #145 pairing, lens route regression.
- bundle (A F6.2, B C03-Q1): self-contained bundle with assets/photos vs serve external roots. Lens 10 MiB limit, %20 names (A).
- video (A F6.4, B C03-Q2 + C18-Q2): support end to end vs refuse at producer. One fork for both mockup and Astro sides (B D04).
- extension-authority (A F6.1): 11 extension lists; derive from Lens MOCKUP_CONTENT_TYPES vs one framework constant.
- direct-route (A F6.3, B practitioner Q): direct single-candidate job vs repair of a selected candidate. Depends on M1 selection.
- motion-analysis (B C04-Q1; A point): declared reveal contract plus script-type filter vs broad driver recognition.
- no fork: lens-client-review route regression (A), #145 final.html pairing (A,B).

M3 `media-delivery`: #151, #161, #162, #174 video branch (B; A had them in M2).
- media-copy (B C18-Q1, A F6.2): reference-driven single public location vs full mirror. #162 second copy came from Stopsol's own bundle (A).
- video carried from M2.

M4 `bash-capabilities`: #137, #146, #147 (A,B).
- operation-capability (A F3.1, B C09-Q1): classifier rules (exact `bun run integration`, read-only sed/paste, blepsis output via decideSpecPath) vs small owned entry points. Pitfalls from LESSONS 2026-09-18, 2026-09-19, 2026-10-01 (A). grep pipeline already passes (B).
- lens-staging (A F3.2): CLI for review-state.ts vs staging out of .spec.
- no fork: block message names the deciding classifier (A).

M5 `placeholder-scope`: #131 (B; A had it in M4). Lock L08.
- placeholder-rule (A F3.3, B C06-Q1): framework-owned family exemption via specPathFamily (A) plus semantic check that accepts quoted copy (A,B). Deadlock claim unproven (B X12).

M6 `log-contract`: #136, #142, #130, plus 6 batch skills and test-audit-design-impeccable subroutines missing Summary/Coverage (A).
- log-template (A C5): fix each template vs inject one shared log contract into every batch worker render. B: no fork, use existing shared mechanism.
- deliverable-list (B C05-Q1, A #130): structured declared paths vs parse bullets. Blocked verification must fail visibly, never WARN (A, skill-completion.ts:399-400, 437-439).

M7 `workflow-point-repairs`: no forks (A,B). #134 regex (hook-state-checkpoint.ts:638,640, use upsertProgressionField), #173 leading slash (subroutine-registry.ts:79-81), #135 manifest indent (batch-lane.ts:497-505), #144 lanes incl .candidate, #156 declared reads incl reads.repair, #143 offer route (fork-free if offer route split mirrors existing route shape).

M8 `split-phase-gates`: #172 (A,B). Lock L03.
- gate-binding: exact split phase names vs family match. Depends on M9 verifier fixes before blocking gates turn on (A). B: independent, with a selection test. Disagreement open.

M9 `verifier-boundaries`: #166, #170, #174 dist branch (A,B).
- schema-format (A,B): parse declared Markdown blocks vs producer emits JSON.
- dist-root (B C20-Q2): one canonical handoff key.
- no fork: sitemap route projection reading trailingSlash/build.format (A,B), transport and visible-copy scanners (A,B).
- Fog: #169 replay.

M10 `repair-owners`: #164 (A,B). Fork: split gates by owner vs typed repairs to the right worker. repairs.json collision is cosmetic (A).

M11 `form-status-archetypes`: #167 (A,B). Fork: archetype bound to project layout vs fixed layout adapter.

M12 `components-shape-batch`: #138 (A,B). Lock L04. Fork: keep inline census vs batch the same sample set with one merge owner. Depends on #135 (M7) and M6 log contract (A).

M13 `composition-contract`: #139, #140, #141, #153, #154, #155, #157, #163, #165, #171 (A one chart; B four charts C11-C14). Locks L05, L06, L07.
- authority (A D4/D5, B C11-Q1): one writer source per section vs explicit authority union (sources array, props-only marker). Reshapes extraction.
- role-fields (A D1/D7, B C14-Q2): keep eyebrow/CTA required and fix producers vs reopen L06.
- cta-placement (A D2, B C13-Q1): terminal CTA vs approved CTA present anywhere. Reopens A70.
- surfaces (A D3, B C12-Q1): build re-alternates vs semantic surfaces from tokens.
- family-membership (A D9, B C14-Q1): composition pages[] authoritative.
- no fork: #165 H2 kept (splitUnits :196-209), hero by role, H1 kept, Check 16 substring (A,B).
- Fog: D6 shared shape detector, D8 image owner (A).

M14 `analytics-setup`: #148, #149, #150 (A one chart; B three).
- consent-inputs (A,B): checkpoint/intake-bound inputs vs question tool in skill.
- click-targets (A point, B C16-Q1): explicit target kind vs selector inference.
- docs-identity (A,B): identity check first vs pinned IDs.

M15 `csp-authority`: #175 staging origins (A,B). Botpoison/unpkg part stays with open chart form-uploads fork botpoison-csp (A). Lock L11.
- csp-owner: one assembly point fed by resolved integrations vs deploy-side assembly. Depends on M14 consent-inputs if analytics stays owner (B D06).

M16 `consumer-repo-health`: #132, #133 (A one chart; B two). Lock L09.
- legacy-relay (A,B): limit relay rule to the shipped release tree (A) vs explicit operator migration step (B) vs adopt retired file set.
- hook-test-budget (A,B): measure on consumer first; in-process classifier for most cases (A).

## Dependencies (actual)
- M2 direct-route and gating "only judge selected" <- M1 selection (A,B).
- M1 review-only closure <- M1 review-outcome (B D03, now same chart).
- M3 video <- M2 video fork (B D04).
- M8 enabling blocking gates <- M9 verifier fixes (A).
- M12 <- M7 #135 and M6 log contract (A).
- M13 extraction multi-source <- M13 authority (A,B).
- M15 <- M14 consent-inputs if analytics stays CSP owner (B); M15 <- form-uploads botpoison-csp (A).
- Live proofs for M2 upload <- M4 operation capability (B D05).

## Round order
M1 selection first: it reshapes M1 close-rule, M2 direct-route and M2 gating (A,B). Then M13 authority, then M4. Point-repair chart M7 can hand off once the operator approves the split.

## After B rebuttal (rebuttal-B.md, all accepted by A)
- R01: #169 cause unresolved. Verified gap: batch-size-fit.ts:67-75 batch handoffs carry no schema binding, dev-assemble-batch SKILL.md:55-57 forbids reads outside work.items. Add to M7 declared reads or own leaf; no new JSON-LD owner.
- R02: M8 dependency narrowed: only sitemap, consent, schema, architecture gates wait on matching M9 fixes; registration and selection tests proceed.
- R03: M10 repairs.json overwrite loses earlier receipt (test-verify SKILL.md:214,231-233; gate-repairs.ts:156-158). Fails closed, not cosmetic.
- R04: M13 adds fork shape-acceptance (section-shape-contract.ts:3-18,73-78,103-108; extract-template-family.ts:213-221,353-354,438-445).
- Precedent for operator selection state: state.md managed fields selected_extension_ids / extension_selection_log (hook-state-checkpoint.ts:776-777).
- Not proposed to operator yet: chart folders unwritten pending split approval.
