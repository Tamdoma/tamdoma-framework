# Design: built-fragment-targets

## Binding decisions, verbatim

### Signposts (forks/signposts.md; A's picks under full autopilot, not operator words)

Questions:
2. Operator decisions (12 locks proven on Buffalo Exterminators). 2a land as decided; the consumer diff is evidence ported per mechanism after inspection on main, adapting mechanics to main's newer contracts; stale hunks dropped; a mistake found is fixed by A as a dated correction under the operator's 2026-11-20 words. 2b port consumer diffs whole. Steers every lock leaf.
3. "Decisions (lead agent, delegated)" headings (#748 to #754, #757, #760, #764). 3a ordinary forks with the lead agent's pick as the starting recommendation, kept unless main, a lock or question 4 contradicts it. 3b treat them as locks. Steers extraction, composition, assembly and browser-gate charts.
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 3a, bounded by 4a: a lead-agent pick that adds a check is kept only when nothing else catches that failure (D Q3 O2). Reason: removing over adding. Rejected 3b.
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Chart fork: forks/contracts.md (A's picks under full autopilot, not operator words)

Question:

#### 5 · How should a link to a missing on-page target be caught?

A cta links to `#inspection-form` on a page whose hero renders no form. Nothing checks this on the built site; the planning check counts every id the component could render.

Research: better-than-training · `verify-href-gate.js`, `lib/link-resolution.js` `hrefTarget`, `post-build-gate.md` remediation table, read 2026-11-21 · no built-output check reads element ids, and the href repair row sends the fix to the link, wrong for a target that never renders · it added the remediation row.

- **5a (recommended)** The existing link gate (`href-gate`) fails a fragment whose id is absent from the page it resolved, and a new repair row sends the fix to whoever owns the missing target: the page plan or the link.
- **5b** Buffalo's hunk alone. It skips trailing-slash and rewritten pages and keeps the old repair row, so the repair edits data and the finding returns.

Pitfalls avoided: `#` and `#top` pass, `#main` must exist, a target rendered only in the browser counts as missing and the rule says targets are server-rendered, grouped failure lines stay, EmDash server pages are skipped as a stated limit (done-criteria and design lines).

#### 6 · How do the leaves split and which recordings go stale?

Research: better-than-training · `.claude/hooks/tests/fixtures/composition-spine/recordings/{stage-2,finalize,landing/finalize}` contain the Gate 13 text; held drafts in `issues/chart/assembly-finalize/slots/leaf-drafts/assembly-recordings/`, read 2026-11-21 · three held re-record drafts cover the stale families · no new re-record leaf.

- **6a (recommended)** Five leaves under four owners, no order between them. The held composition-spine re-record grows to stage-2, finalize and landing finalize, blocked by the phone leaf and the family leaf; the held schema-spine re-record waits on the family leaf; the held gate-route-binding re-record waits on the fragment leaf. All stay held on needs row N1.
- **6b** One leaf per report: #748's two outcomes share one leaf and cannot be checked apart.

Pitfalls avoided: re-records run only under an approved grant, each stage at most 2 attempts; stage-2 records before stage-6 because stage-6 reads its output.

Taken (A's picks, 2026-11-21, with focused-check corrections):

5. Built fragment, 5a (signposts 4a: nothing else catches it on built output). The fragment check runs only when the href's outcome is `ok` (D C1, B F6: a slash variant keeps `variant-of`); `lib/link-resolution.js` `resolveHref` `ok` outcome carries the resolved page pathname, additive, so a 200 rewrite's terminal page is checked (B F6, D C2); a fragment on a non-HTML built file passes (D C3, B F6); `#`, empty and `#top` pass; text directives are not ids; grouped lines kept. `post-build-gate.md` gains a `missing-fragment` repair row (restore the target at its owner or fix the link at its origin) and the server-rendered-target rule. It applies to the EmDash crawl too, which has no repair row for any href finding today (D C4). Rejected 5b (repair loop, skipped rewrites).

6. Split and recordings, 6a (signposts 5a). Owners `office-phone-set/office-phone-set` (#742), `recorded-photo-identity/recorded-photo-identity` (#743), `template-family-key/template-family-key` (#744), `form-link-truth/{binding-form-rule, built-fragment-targets}` (#748); no blocked-by among them. Held assembly-finalize drafts: `composition-spine-rerecord` grows to stage-2, website finalize, the whole landing walk (prep, compose, finalize, since `capture-landing-composition.ts` always runs all three and rewrites `recordings/landing/`, B F7), then stage-6 and stage-10; a verified stage-2 is committed before website finalize, stage-6 and stage-10, which consume it (B F7); blocked-by adds `office-phone-set` and `template-family-key`. `schema-spine-rerecord` adds `template-family-key`. `gate-route-binding-rerecord` adds `built-fragment-targets`. Each stage at most 2 attempts; all stay held on needs row N1. Rejected 6b.

### Source decision: #748 lead agent (starting recommendation under signpost 3a)

#### Decisions (lead agent, delegated by Ivan Juras, 2026-11-19)

The operator said: "consult with the consultants (agy neon and claude code fable 5.2 high) and start implementing. Seed the issues with your decisions. Think about it from the systems perspective." Consultants: AGY (gemini-4-neon-high) and Claude Fable 5.2 high. Decisions applied locally and verified:

1. Form-ness comes from the binding: the props a section's `binding.shown` lists or binds. It no longer comes from the component's Props. The Props-wide action/submit sweep in `candidate-binding.js` is deleted. The existing `shown` loop already checks every shown prop and honors `outside`.
2. Add the basic guardrail on built output. `verify-href-gate.js` fails an href with a fragment (`#id`, or `/route#id`) when the target built page has no element with that id (`missing-fragment`). This catches any "link to a form/section that never renders", however the composition expressed it.

Not in scope: a composition-time anchor check that knows which variant renders the id.
Done when: an optional `action?`/`submitLabel?` on a component that a binding never shows gives 0 findings; a shown, blank `submitLabel` still fails; a fragment link to a missing id fails href-gate.

Excluded binding decisions: the other picks in forks/contracts.md belong to their own leaves; signposts 1 and 7 do not apply to this leaf.


/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: deterministic checks over built HTML in the self-test fixtures; no live build. The `post-build-gate.md` row changes a delivered prompt of gate-route-binding `build-verify`; the held assembly-finalize draft `gate-route-binding-rerecord` re-records after this leaf lands (pick 6). Stated limits: an id rendered only by a `client:only` island counts as missing (the rule says targets are server-rendered); the same script runs over the dev-build-emdash crawl, which has no remediation row for any href finding today.

## Leaf architecture

Owned surfaces: `link-resolution.js` `resolveHref` `ok` outcome and a sibling id export; `verify-href-gate.js` main loop, fragment check and self-test cases; `post-build-gate.md` href-gate description and remediation row.

State the change alters and its consumers: the `resolveHref` result shape. Consumers: `resolveHref` is read by `verify-href-gate.js` only (changed); `verify-nav-closure.js` imports `pageAnchors`, `hrefTarget`, `walkChain`, `builtPageSet`, `builtFileSet`, `readRedirectRules` and `basePathname`, none of which change shape (A,B,D; leaf-review-B LR7, D P9); its self-test is the regression check. The gate list in `verification-gates.json` is unchanged, so `gate-route-binding-replay.test.ts` command comparison is unchanged. Open for the plan: whether the id index parses each built page once.

Exclusions: a composition-time variant-aware anchor check (#748 Not in scope); dev-build-emdash remediation text; Buffalo's 32 dead links (consumer data, signpost 6a); `form-declarations-gate` and `status-page-schema-graph` rows in the same file (other leaves).
