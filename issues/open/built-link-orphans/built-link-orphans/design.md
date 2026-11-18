# Design: built-link-orphans

## Binding decisions, verbatim

### Signposts (issues/chart/built-output-gates/forks/signposts.md, Taken; original in issues/chart/state-field-bugs/forks/signposts.md)

A's picks under full autopilot, not operator words: `1a 2a 3a 4a 5a 6a 7a`.

- 1a: decided by harm and speed. The first chart's five point defects are independent and quick to chart, and three of them stop live client work today (#631, #634, #649). Rejected 1b: no first-chart leaf depends on test-proof-integrity. Standing dissent: C would take test-proof-integrity and installed-site-recovery first.
- 2a: decided by the systems pass: the check stock only grows, and 19 seeds are checks that fail correct work or pass broken work. Removal over adding. Rejected 2b. No dissent.
- 3a: decided by the lessons-to-checks loop (12 lesson-mined seeds) and the operator's message 4 asking that the essence gets fixed so these do not recur. Rejected 3b. No dissent.
- 4a: decided by the self-pinning finding (C,D,E). Function over form. Rejected 4b. No dissent.
- 5a: decided by the fresh-install loop (all seats). Simplest rule that removes the dead ends without writing consumer project files. Rejected 5b (keeps the lockout) and 5c (writes client files from an update). No dissent.
- 6a: decided by 16 or more seeds read on older installed copies and #647's partial landing at head. Rejected 6b. No dissent.
- 7a: decided by the systems pass and every seat's leaf-size answer. Rejected 7b. No dissent.

Session account: this session prioritizes removing the four root mechanisms over patching each report, and it gives up speed on the low-harm text and feature seeds, which go last.

Hard limits, recorded once: charting proofs and leaves read client repos read-only; no live client writes, deploys, redirect reruns, network-plan reruns or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Session instructions carried to every chart (operator messages 2 and 3, verbatim in INTAKE.md): after each chart is handed off, A nudges the w-framework tab agent (hc t1xw) so it can start `akrogon next`. The standing grant applies to leaf reviews as recorded under Needs.

### Gate evidence (issues/chart/built-output-gates/forks/gate-evidence.md, Taken)

A's picks under full autopilot, not operator words.

- F1: Q1 O2, Q2 O1, Q3 O1.
  - Build: `verify-nav-closure.js` keeps its gate id and fails an indexable built page that is not reachable from `/` over built `<a href>` edges, using the anchor walk and resolver shared with `verify-href-gate.js`. Routes in `.navigation-closure-intent.json` are extra entry points, self-links are ignored, and an intent route that is already reachable is reported stale. Spec shape validation runs only when a spec exists, and a missing spec never passes empty (`spec-absent` self-test and pass deleted). Reason: the edges already exist, and reachability also catches a linked island with no way in, the shape #646's area hub had. Dissent: B and E (the reporters define the defect as no inbound link from another page).
  - Audit: `Source` joins `LINK_REQUIRED_COLUMNS` under the existing gap contract. A member is "link export incomplete" when its `Hyperlink` row count as Destination, self rows counted per row, is below its crawl `Inlinks`. Otherwise it is an orphan when no row has a different internal Source, compared after stripping `#fragment`. Incomplete members ride in the `sitemap_membership` section data, never as a `findings[]` item. The `triage-rule-edges` bundle and the triage subroutine are not edited. Its orphan set stays `/orphan/`. Rejected O3 (C,D): it mixes a count with row units. Dissent: C, D.

Leaf split: seven leaves in one issue `built-output-gates`, repo `framework`, no `blocked-by`: `built-link-orphans` (F1), `schema-route-identity` (F2), `pre-page-evidence` (F3), `layer-import-check` (F4), `bfcache-window-events` (F5), `page-map-data-pairing` (F6), `astro-fence-reader` (F7). Shared files are a merge-order matter only.

The leaves were later grouped as six standalone issues so each report closes with its own fix; `pre-page-evidence` and `layer-import-check` share the issue `pre-page-architecture` because both carry #647.

Excluded here: the other forks' picks belong to their own leaves.

### Standing design

/home/ivan/.akrogon/current/skills/chart-issues/assets/standing-design.md: interpretation for this leaf. Every done-criterion is proven by a fixture case at the script boundary (self-test, `bun test` or the existing runner), the cheapest test that catches the failure. A bug-fix criterion shows its case red before and green after; new behavior shows one deliberate break turning its case red. No model or outside stage is under test, so there are no recordings to make, no paid calls and no live runs. Recorded model inputs named under Excluded stay byte-identical, so no existing recording goes stale. A test that pins a literal this leaf removes is rewritten to assert the property or deleted with its reason (signpost 4a). No test keeps a hand-copied list of another file's entries. Client repos stay read-only and fixtures use scrubbed synthetic domains.

## Leaf architecture

Owned:
- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` (`verifyProject`, its self-tests, deletion of the `spec-absent` pass and its fixture) and `scripts/fixtures/nav-closure/**`.
- A new import-safe module under `.claude/skills/dev-build-astro/scripts/lib/` holding the anchor walk and link resolution moved out of `verify-href-gate.js` (`pageAnchors`, `hrefTarget`, `resolveHref` and the `fileUrl` keying in `verifyProject`), used by both scripts; importing `verify-href-gate.js` itself runs its CLI and exits, so it is never imported (B). `verify-href-gate.js` keeps its behavior and self-tests. `astro-fence-reader` also edits this file (`frontmatterPrerendered`), which is a merge-order matter only.
- The `nav-closure` description strings in `.claude/skills/dev-build-astro/verification-gates.json` and `.claude/skills/dev-build-emdash/verification-gates.json`, and the prose that describes residency in `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `.claude/docs/validation.md` and `.claude/docs/canonical-data-sources.md` (D). Gate ids and argument lists stay unchanged.
- The dev-build-emdash test fixtures and tests that run nav-closure: `test/fixture*/src/components/{Header,Footer,MobileNav}.astro` (dropdown items render as `<span>`, so most fixture pages are linked only through the nav spec, A checked), `test/route-fidelity.test.ts` and the project `test/spine.test.ts` builds through `scripts/spine.ts` (no spec and no intent file). Each is updated so its pages are linked by real anchors or listed as intent entry points (C).
- `.claude/skills/dev-build-emdash/test/route-fidelity.test.ts`: its intent rows for collection detail pages, updated if the new stale rule flags them as already reachable (D). The plan runs it first.
- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts` (`LINK_REQUIRED_COLUMNS`, the orphan rule) and `test/sitemap-membership.test.ts`.

Consumers of the changed state:
- Gate dispatch binds `--composition-maps-path`, `--navigation-closure-intent-path` and `--dist-root` for `nav-closure` in both skills. An unbound maps path stays a loud dispatch stop by the existing binding check.
- `.navigation-closure-intent.json` keeps its file format.
- `dev-build-astro/test/mpa-navigation/run.js` runs `verify-nav-closure.js` on the MPA fixture (`nav-closure=pass` at head), and `.claude/workflow/scripts/lib/blueprint-fixture.ts` writes a nav spec so nav-closure validates. Both stay passing (D).
- `test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` states the orphan rule as `Inlinks` is 0 and lists the section fields. It is a recorded model input and stays unedited, so after this leaf it describes the old rule and omits the incomplete list. Limit named in the report; the doc fix waits for a re-record under an operator grant (Off route) (D).
- `loadNavigationSpec` in `scripts/lib/navigation/index.js` has `verify-nav-closure.js` as its only caller and stays as the spec validator.
- `test/ingest-recording.test.ts` reads only recorded outputs and never reruns the mapper (charting observation), so the recording stays valid.

Excluded:
- `subroutines/validation/spider-findings-triage.md` and `spider-findings-ingest.md` (recorded model inputs of the `triage-rule-edges` ingest recording).
- The `triage-rule-edges` bundle and its recording, which are not edited.
- Crawl-depth reporting for islands in the audit (the audit rule is inbound rows; the build rule is reachability).
