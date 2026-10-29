# Slot B leaf draft review

Reviewed 2026-10-28. Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/785474e4-434b-4094-88bc-1bc7d700abb9/scratchpad/draft/satellite-sameness/`. Fresh source inspection was at HEAD `565f50ed0`. Evidence below is tier `better-than-training`, inspected repository source and the named draft sections, read on 2026-10-28, unless separately marked operator. No tests, model calls or edits to the drafts were performed.

## Per-file verdicts

`ISSUE.md`: F1.

| Leaf | brief.md | design.md | readiness.yaml | state.yaml |
| --- | --- | --- | --- | --- |
| qa-disjoint-draws | F2 | F3 | none | none |
| anchor-visible-target | F4, F5 | F4, F5, F6 | none | none |
| reader-focused-copy | F1, F2 | F1 | none | none |
| copy-repair-limit | none | none | none | none |
| content-prune-replan | F7, F8 | F8, F9 | none | none |
| contact-form-profiles | F2, F10, F11 | F10, F11 | none | none |

## Disagreements requiring correction

### F1 · Keep legitimate reader-facing methodology outside the prohibition

`ISSUE.md` says the rule forbids narrating “inputs and method.” That drops Taken item 3's explicit allowance for source attribution and useful ranking/review methodology. The reader-focused-copy brief's criterion 3 also treats headings about sources or method as findings without clearly distinguishing drafting constraints from useful methodology, or a unique appropriate heading from repeated authored framing.

Change these to the settled distinction: prohibit narration of production inputs, missing sources and drafting constraints; judge repeated authored framing; retain useful source attribution, ranking methodology and about-page research coverage. The design's suggestion that the rule “forbids narrating method” has the same problem. Removing `research_method` from non-about briefs also affects page-kind inputs, so do not leave a behavior-changing field removal open solely on an implementer's suspicion that it causes the prose. Retain it unless the contract explicitly settles a narrower input change.

Evidence: draft reader-focused-copy brief, Done-criteria 1 and 3, contradict each other unless this distinction is preserved. Taken item 3 explicitly allows the reader-facing method. `write-satellite-content/subroutines/targeted/page-kind-about.md`, LLM Template, requires a `how it researches` section using `editorial_identity.research_method`; quickref Writing brief requires publisher attribution. This is a rule conflict, not a request for a phrase denylist.

I accept the newly explicit instruction-only outcome. My earlier fresh-model-proof dissent does not block that narrower outcome; it still cannot establish that customer prose now complies.

### F2 · Remove test mechanics from done-criteria

The brief must describe the resulting behavior. Move these proof prescriptions into design/checks:

- qa-disjoint-draws criterion 4 makes changing network-plan's test pool sizing part of completion. The product outcome is network-sized QA pools and actionable research instructions; fixture sizing is its proof setup.
- reader-focused-copy criterion 2 prescribes an agreement check and criterion 5 is only “Existing writer and verify instruction agreement checks still pass.” State that all consumers receive the canonical rule and cannot retain a contradictory rule. Put the checks in design.
- contact-form-profiles criterion 4 prescribes reading the catalog, and criterion 6 requires an existing agreement check to pass. Keep the functional catalog uniqueness and shared designer/checker rule; move those proof instructions to design.

Evidence: the named draft Done-criteria sections and this exchange's leaf-review-brief-B.md explicitly require reporting a criterion that names a test file, assertion or count. Functional product thresholds such as supported network size are not the objection.

### F3 · Resolve QA identity and update-page questions before handoff

The QA design leaves two contract questions open even though the current source answers them. Name the existing peer identity fields: question page `slug`, topic page `topic_slug`, and slugified `geo_scope`. Do not leave new persistence or title reconstruction to the implementer.

The “whether appendedPages need QA exclusions” question is also resolvable now: the ledger's valid `new_article` variants permit only `article` and `blog_post`, not QA page kinds. Rely on that boundary invariant and state that QA reservations cover generated QA pages and recorded QA peers. Do not widen update-page support.

Evidence: `generate-sitemap.ts:162-164,662-664,725-730` supplies and validates those QA identity fields; `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json`, `$defs.update_idea.oneOf`, restricts the two `new_article` variants to `article` and `blog_post`. The draft design, Leaf architecture, explicitly leaves both questions open.

### F4 · All-hidden behavior preserves a false failure

Final-shape dissent remains: anchor brief criterion 4 deliberately fails a page merely because every h2 is hidden. A synthetic target chosen by source order does not prove that the page offers a broken fragment link. There is still no rendered eligible target in that case. Prefer an explicit absent anchor case, consistent with no-h2 handling, while retaining failure for a visible target actually covered by a pinned header.

Evidence: operator-tier intake #463 accepts a rendered target or not-applicable treatment on a correct page. `_shared/libraries/satellite-site-capture.ts:366-370` already omits an anchor job when no source target exists. `_shared/libraries/page-measure.mjs:389-399` reports the selected element's visibility; it does not establish that any published link promised that hidden target. Taken item 2 records this dissent, and the draft implements A's rejected alternative unchanged.

### F5 · Anchor target observability and freshness are already partly settled by source

Brief criterion 1 requires the **measured anchor** to name the chosen ID, but captureAnchor currently returns only `target_visible` and `covered_by_pinned`. The design then leaves “whether the measured record must name the resolved id” open, despite the criterion requiring it and Taken item 2 saying no new measured shape. Settle one contract: either prove the chosen fragment from browser navigation without requiring new production metadata, or explicitly name the new measured field and its consumers. Do not make the worker guess which binding statement wins.

The design also leaves job-hash changes and a one-time invalidation open. Existing `measurementIdentity` already hashes both files this fix changes. Rely on that existing mechanism; no separate invalidation mechanism is needed.

Evidence: `page-measure.mjs:389-399,1354-1364`; `satellite-site-capture.ts:506-523` writes the returned measurement under `anchor`; `:92-107` hashes page-measure and satellite-site-capture source, and `:582` stores `measurement_hash` in the manifest. Draft anchor design, State changed and its consumers, leaves these choices open.

### F6 · The browser proof interpretation contradicts standing design

The anchor design says Playwright necessarily bypasses the product, then declares it unused. That does not follow: proof orchestration and the CDP product being exercised are distinct. More importantly, standing-design.md explicitly requires browser flows through headless Playwright with traces and no video. The draft cannot silently replace that requirement with an interpretation.

Resolve the proof contract before handoff. Identify an existing compliant path that still invokes the real capture product, or explicitly settle the policy exception. If required proof machinery is absent, follow standing design's prerequisite rule rather than leaving the worker to build it in this leaf. I am not proposing replacing the product's CDP implementation.

Evidence: standing-design.md, browser/runtime evidence and proof-machinery bullets, read in the opening map; draft anchor design, Standing design, expressly disclaims Playwright. Existing `satellite-site-capture.test.ts` and `page-measure.test.ts` invoke `pageMeasure.launchIsolatedBrowser` and the real capture functions, but that alone does not demonstrate traced Playwright proof.

### F7 · Prune criterion freezes outputs prep legitimately rewrites

Content-prune-replan criterion 1 requires **every file** for a retained sitemap slug to remain unchanged. Prep itself rewrites selected page briefs on a new request, and a re-plan can change a retained hub's children or other brief inputs. That criterion cannot coexist with normal prep behavior.

Require that pruning preserves retained artifacts, and that unselected existing bodies/pages/evidence remain intact. Permit the normal producer to regenerate selected briefs from current authoritative inputs. Criterion 4 can separately require an unchanged-input rerun to be idempotent.

Evidence: `write-satellite-content/scripts/prepare-briefs.ts:685-711` queues current briefs and `:759-763` writes those briefs on a new request. `briefJson` uses current sitemap data, including `sitemapChildren`. The draft brief currently promises broader byte preservation than the producer guarantees.

### F8 · Finalize must exclude stale evidence before assembly, not only manifest ordering

Prune brief criterion 5 allows a stray non-sitemap evidence file and requires successful current-only manifest production. Removing `slugOrder`'s extras append does not guarantee this: finalize first scans evidence without generation stamps and can halt trying to assemble the stray slug. Loading stale evidence can also leak its refusals into current derived outputs even after manifest membership is filtered.

State that current membership filters evidence before the uncommitted-evidence assembly loop and before derived-output collection. Include a non-sitemap evidence file without a generation stamp as the relevant failure case. Directory reading can stay, but stale entries must not become assembly work or current refusal output.

Evidence: `finalize-network.ts`, main's initial uncommitted-evidence loop, runs before per-site outputs; `loadSite` admits directory evidence when its page exists; refusals are collected from all `site.evidenceBySlug.values()`. These were inspected in the opening map. The draft design explicitly owns this consumer but proposes only removing extras, leaving the required behavior under-specified.

### F9 · Name the pruning authorities and the pending-page eligibility rule

“Validate sitemap, manifest” does not identify which manifest. Prep emits `_content-manifest.yaml`; the existing weave manifest is optional on first build; update ledger state supplies pending ideas. Name the exact inputs and allowed absence so an implementer does not reject the first build or trust a stale selected-unit manifest as membership authority.

Also resolve “where pending update-page slugs live.” The source already uses `planned_slug ?? idea.slug` for a pending new page and records rejections before writing. Define the keep-set from valid current sitemap membership plus eligible pending **new-page** ideas, excluding rejected ideas, rather than retaining any stale refresh/internal-link source merely because its outcome is pending. State whether rejection resolution occurs before pruning. Otherwise stale content can remain kept indefinitely through an obsolete pending reference.

Evidence: `prepare-briefs.ts:373-424` distinguishes the optional weave inventory, sitemap, pending ideas and new-page resolution/rejections; `:395` resolves the effective slug. Draft design, Leaf architecture, leaves both pending-state lookup and repair-file association open. Repair association is already direct: `verify-network.ts:1865` writes `briefs/repairs/<bucket.slug>.json`.

### F10 · Contact profile uniqueness and existing-network compatibility need a precise contract

The taken pick and brief What require distinct field **sets**, but criterion 4 permits equal name sets whenever required flags differ. Decide which signature must differ and use it consistently in catalog validation and network allocation. If the taken field-set decision stands, criterion 4 must not weaken it to name-plus-required uniqueness.

The design also leaves migration “expected none” without resolving shared-tool behavior. Frozen 1.12.1 build compatibility does not cover `_shared/scripts/check-site-design.ts`, which always invokes the current shared validator. An existing package can validly contain the old triple while its recorded profile is callback or compact. Enforcing the recorded profile with the new shared checker would reject that formerly valid package despite its old renderer pin. Catalog/draw changes also need an explicit rule for read-only peers with previously repeated profiles.

Name the boundary at which the new contract applies and the behavior for existing pinned packages and recorded peers. Add the corresponding compatibility/refusal case. This is a compatibility decision, not an arbitrary new fallback or an invitation to migrate old sites silently.

Evidence: `_shared/scripts/check-site-design.ts:51` invokes the current `validateSitePackage`; `site-design.ts:475-489` previously required the triple independently of profile; satellite-vocabulary.ts has callback/compact profiles that omit members of that triple. `_shared/scripts/site-draws.ts:186-215` reads peer allocations. Draft contact design explicitly leaves migration open while promising no old-bundle changes.

### F11 · Preserve the existing outer build error contract

Contact criterion 2 says a mismatch fails the build “with SITE_PACKAGE_CONTACT_FORM.” The direct checker reports that rule, but the renderer wraps package violations in `SITE_PACKAGE_INVALID`, placing the specific rule in the detail. Require the existing outer build failure with a field-specific SITE_PACKAGE_CONTACT_FORM detail, unless changing the renderer error contract is deliberately in scope.

Evidence: `dev-render-satellite/scripts/site-package-render.ts:508-513` invokes the validator and calls `pkgHalt(siteId, "SITE_PACKAGE_INVALID", ...violationsToDetail(invalid))`. The field-profile change does not require changing that outer error code.

## Final shape

D1 needs its already answerable source questions closed. D2 retains B's all-hidden dissent and has an unresolved proof/metadata contract. D3's explicit instruction-only scope is acceptable once methodology and done-criteria wording are corrected. D4 is accepted. D5 needs preservation and filtering contracts corrected. D6 needs uniqueness and compatibility decisions completed. Six product leaves remain a sound split; unconditional no-blocked-by depends on resolving F6 without missing required proof machinery.
