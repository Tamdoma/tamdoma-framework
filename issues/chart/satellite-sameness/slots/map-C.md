# Territory map, slot C: satellite-sameness (#462 #463 #464 #465 #468 #469)

Checked against framework HEAD `1e5d75957` on main, 2026-10-28. Evidence tiers: T1 = code read or grep on HEAD by this map. T2 = consumer observation in INTAKE (releases 7427df845 / 8e87f3ad) whose mechanism T1 confirms. No repo file was changed for this map. Slot B files were not read.

## 1. Per-issue verdicts

### F1 #462, shared QA draws: exists on HEAD (T1)

The consumer local fix is not upstream. `excluded_qa_slugs` has zero matches in the tree and no related commit exists.

Mechanism. `generate-sitemap.ts` `GenerateInput` carries only `excluded_record_ids`. `buildPages` reads qa-questions, qa-topics and qa-geo-scopes whole for every local_qa site and draws from the full pools. `site-draws.ts` `previewSiteDraws` and `peerDrawState` accumulate exclusions only from pages with a `record_id`, which QA pages do not have. `previewSiteDraws` is the single draw owner for both network-plan writes and the `build-pools.ts --check` parity gate, so one fix point covers plan and preflight.

Pool sizing is the second half. `build-pools.ts` `expectedFiles` keeps the max need per path, and `page_records` is the only pool summed across sites. QA pools are sized to the largest single site. `search-pools-citations.md` step 4 sizes pools from build halt output, which never asks for the network sum. The network-plan test fixture `writeSizedPools` also sizes QA pools with `Math.max`, so the tests encode the defect.

### F2 #468, stale 04-content after re-plan: exists on HEAD, worse than reported (T1)

`prepare-briefs.ts` never prunes bodies, pages, evidence or briefs for slugs that left the sitemap. `finalize-network.ts` builds its evidence and brief maps from `readdirSync`, and `selectedPageSlugs` explicitly appends non-sitemap extras into the weave manifest. `check-review-edit.ts` scans body and page directories, so deleting stale files mid-review reads as `page_missing`.

Finding beyond intake: the renderer drives routes from the sitemap, but any `pages/*.md` file outside the sitemap hard-halts the build with `CONTENT_ORPHANED`. Stale pages do not possibly ride into the build. They block it. A stale file whose frontmatter `url_path` equals a new page's path can also collide in the renderer's path map.

Coupling to F1: the #462 fix makes re-plans draw different QA slugs per site, which is exactly the stale-file trigger. The reported network dropped 177 pages this way. Shipping #462 without #468 guarantees more #468 incidents in consumers.

### F3 #463, hidden anchor target: exists on HEAD (T1)

`satellite-site-capture.ts` `firstHeadingId` takes the first `<h2 id>` match from raw dist HTML. `page-measure.mjs` `captureAnchor` then measures that pre-picked target honestly with `checkVisibility`, so a `display:none` heading yields `target_visible false`. The review rubric fails that as `page_content`, and `verify-rendered-review.ts` halts `PAGE_CONTENT_REPAIR_REQUIRED` on any `page_content` finding. There is no waiver or acceptance path in the schema or the gate.

Anchor is the only capture state whose DOM target is picked offline. Menu, scrolled, header and phone-header states all resolve targets in the browser with visibility filters. The measured JSON also cannot distinguish a hidden-by-design target from a missing element, since both emit the same shape.

### F4 #464, process-talk copy: exists on HEAD, two-sided (T1)

Writer side. `kit/quickref.md` Writing brief has no rule against self-reference, describing the page's inputs, or narrating method. Its gap fallback ("write it as what the author did") steers writers toward process talk when facts run out. `editorial_identity.research_method` is spliced into every page kind's inputs, but only the about kind requires printing it. On the other kinds nothing forbids using it as copy material, which plausibly produces the "We compare official pages" pattern.

Checker side. `cross-site-copy-rule.md` bans the same headings across sites, and its heading exemption covers only the verbatim sentence floor, not the framing clause. The gap is that neither the rule file nor the verify judge scope names process framing. The judge scope in `phases/verify.md` covers only cross-site collisions, so a self-referential sentence on one site is out of scope by construction. The judge evidence already includes headings and heading sequences. The prompt just never uses them for this.

`page-kind-thank_you.md` mandates the same claim ("nothing was sent or stored") on every site, with only wording free.

Legitimate self-reference exists and any fix must carve it out: about pages (method, reason, coverage), thank-you confirmations, disclaimers, chrome copy. The rule to encode: the site describes itself only on those surfaces. Topic pages describe the topic.

### F5 #465, stale copy_repairs rows: exists on HEAD, blast radius larger than reported (T1)

`checkCopyRepairLimit` halts when a later copy item names a slug with a ledger row and a changed body hash. It never compares finding content. `recordCopyRepairs` stores only slug, free-text finding and body hash. The ledger schema has `additionalProperties: false`, so no provenance field can be added without a schema change. No detector provenance is stored, and no command anywhere clears or excuses a row. The sole sanctioned mutation path, `satellite-ledger-cli.ts`, has no subcommand touching `copy_repairs`.

The #428 fix (commit ce049ec25) was detector-only, with no ledger reconciliation, as intake suspected.

Worse than intake: the halt throws inside the gate, so findings go to a temp dir, `repairs.json` is never written, and nothing is recorded. One stale row halts the whole network verify, including unrelated real findings.

### F6 #469, fixed contact form fields: exists on HEAD, and nothing consumes the names (T1)

`site-design.ts` `CONTACT_FIELDS = ['name', 'email', 'message']`, and `checkContactForm` requires exactly one form, no action attribute, and all three names. The designer-facing rule text in two subroutine files is rendered from these constants, and an agreement test enforces the verbatim match.

The intake's open question is resolved: nothing consumes the submitted field names. The satellite contact form never delivers messages (`page-kind-contact.md` says so, and that is why action is forbidden). The Formspark and form-key machinery belongs to the separate landing-page lane. The field names are a pure design contract, so the contract itself is the fingerprint.

Two facts shape the fix. First, the check runs at design time and again inside the frozen renderer bundles at build time. The contract is embedded in renderers 1.12.0 and 1.12.1 only. Relaxing the library without a new frozen renderer means the save check passes and the build halts. Second, per-site variation machinery already exists and is dormant: `site-draws.ts` draws a unique `contact_pair` per site from 8 field profiles by 2 layouts, reserves it against peers, and records it in the sitemap and briefs. Several profiles violate today's contract. Renderer 1.12.x never reads the profile, so the sitemap already declares per-site field sets the designer cannot build.

Side note: #447 is already fixed on HEAD. It is not chart scope, but its test sits in the same `site-design.test.ts` contact-rule test any #469 fix edits.

## 2. System view: why these reached consumers

Three repeating causes cover all six.

S1. Network-level properties are only enforced per site, or sameness is mandated. QA draws and pool sizing are per-site (F1). The copy judge only sees cross-site collisions, never single-page process talk (F4). The contact contract requires the same fields on every site (F6). In each case the network is the unit that must look unrelated, but no sensor runs at network level, or the one network-level rule forces the repeat.

S2. Writer and checker rules drift in scope, even where a single source exists. `cross-site-copy-rule.md` is already declared the single source for writer, judge and repair, which is the right pattern. The defect is that the shared definition never named process framing, so all three consumers missed it together (F4). Where the pattern is fully applied it works: the contact rule text is rendered from constants with an agreement test, so designer instructions and validator cannot disagree (F6).

S3. State outlives its producer with no reconciliation owner. Ledger rows survive the detector that made them, with no provenance and no clear path (F5). Content files survive the sitemap that made them, and three downstream readers each trip over them differently (F2). The anchor target is computed offline from source and trusted in the browser, where CSS decides the truth (F3). In each case a downstream step trusts stale upstream output instead of the current source of truth.

## 3. Forks and picks

D1 #462. O1 port the consumer fix: add QA slug exclusion to the existing draw channel, sum QA pool needs in `expectedFiles` the way page_records already sums, and state the summed need in the research subroutine. Existing halt codes already cover too-small pools. O2 add a post-hoc cross-site title check. Pick O1. It prevents repeats at draw time through a proven channel. O2 adds a detector that produces findings nobody can repair, since titles come from the plan. What O1 breaks later: multi-local_qa networks need larger QA pools and more research, and re-plans change QA slugs. Both are intended, and the slug churn is why D2 must land in the same release window.

D2 #468. O1 prune at prep: `prepare-briefs.ts` deletes the four content files plus repair leftovers for slugs outside the slug set it writes briefs for, before writing new briefs. O2 make finalize ignore non-sitemap slugs. Pick O1. One removal point fixes the manifest, the review-edit scan and the renderer halt together, and it runs before any review record so no `page_missing` appears. O2 fixes only the manifest symptom. What O1 breaks later: a hand-placed file for a not-yet-planned slug gets deleted. That is not a supported flow. Pitfall: the keep-set must be exactly the slug set prep itself targets (sitemap plus any manifest or update-cycle slugs prep writes briefs for), not the sitemap alone, or prep deletes content it is about to use.

D3 #463. O1 fix at capture time: in `captureAnchor`, if the planned target is not visible, retarget to the first visible heading with an id in DOM order and measure that. `firstHeadingId` stays as the job-existence gate. O2 fix at planning time. O3 add a verify-side not-applicable path. Pick O1. The browser already knows visibility. The planner would need a CSS engine to match the reported stylesheet rule, so O2 cannot fix the actual reproduction. O3 adds waiver machinery around a wrong measurement and would wave real missing-element defects through, since the measured shape is identical. Sub-decision: if every heading is hidden, keep measuring the planned target and fail truthfully. Do not add a sentinel shape for that rare case. What O1 breaks later: the measurement hash rotates and stored captures invalidate once, which is the designed behavior. The pinned-header coverage check keeps its value on the retargeted heading.

D4 #464. O1 add one clause naming process framing to `cross-site-copy-rule.md`, carving out the about, thank_you, disclaimer and chrome surfaces, and widen the verify judge scope line to name page-describing copy as a finding kind. Because the rule file is the declared single source, writer, judge and repair inherit it together. O2 add a mechanical phrase denylist. Pick O1. The phrasing mutates per site by design, self-reference is mandatory on four surfaces, and the kit explicitly rejects banned-word lists. A denylist checks form, not function. Fixing only the writer leaves shipped bodies unflagged. Fixing only the checker burns each page's single copy repair on a pattern the writer regenerates. Both sides in one leaf. On the thank_you mandate: keep the claim, since the form really does not deliver, and exempt it in the clause. The fingerprint to remove is shared wording and structure, not a shared true fact. Proof needs one known-acceptable and one known-unacceptable case at target size for the judge, per standing design, plus a statement of what stays unproven.

D5 #465. O1 re-validate recorded findings with the current detector at limit-check time. O2 store a detector version in each row. O3 add a clear subcommand to `satellite-ledger-cli.ts`, with a phase-log append as the audit record. O4 compare finding identity before halting. O5 remove the limit. Pick O3. It is the smallest diff, needs no schema change, reuses the sole sanctioned mutation path, and covers every stale-row cause including judge-produced rows. The halt is already operator-facing and its detail names the recorded finding, so the operator has what they need to judge. O1 only covers the mechanical code and requires parsing free text. O2 does nothing for rows already recorded. O4 and O5 weaken the one guard against unbounded repair churn on unfixable collisions. What O3 breaks later: an operator could clear a legitimate row and allow a second repair. The phase-log record keeps that visible, and it is strictly better than today's hand-edit which destroys the audit record.

D6 #469. O1 drop name checking, keep one-form and no-action checks. O2 enforce the already-drawn per-site `contact_pair` profile in `checkContactForm`. O3 require any email-like field. Pick O2, with O1 as the fallback if validator access to the drawn profile proves expensive during planning. O1 is the smallest removal and breaks nothing downstream, but nothing then forces variation, so the operator's actual complaint can recur by designer habit. O2 makes the existing dormant draw real: the network already reserves a unique profile per site, so enforcing it closes the loop with a sensor at the right level and gives a checkable done-criterion (a form not matching its site's profile fails). O3 keeps a shared email field on every form and fails the complaint. Either pick requires editing the library and both subroutine files together or the agreement test fails, plus a new frozen renderer version or relaxed templates halt at build. What O2 breaks later: the profile vocabulary becomes a contract, so adding profiles is a vocabulary change with renderer-freeze cost. Sites above 16 in a network already exhaust the pair pool today, so that ceiling is not new.

## 4. Pitfalls

P1. Fixing #462 before #468 reaches consumers increases stale-file incidents. Removed by landing D2 in the same release window as D1. Implementation is independent, release order is not.

P2. The #464 repair wave on existing networks halts on F5 before it starts, because pages already consumed their one copy repair and false #428 rows remain. Removed by shipping D5 first in operator sequence and clearing stale rows before running the process-talk repair round. Implementation is independent.

P3. A #469 library change without a renderer freeze passes design checks and halts builds. Removed by keeping library, subroutine texts, tests and renderer freeze in one leaf.

P4. Judge-only or writer-only #464 fixes recreate the defect on the unfixed side. Removed by the single-source clause in D4 covering both in one leaf.

P5. Pruning in D2 against the sitemap alone could delete update-cycle or manifest-planned content. Removed by deriving the keep-set from the same slug source prep writes briefs from, and testing that path.

P6. Test fixtures encode two defects: `writeSizedPools` sizes QA pools per site, and the contact-rule test encodes the fixed field set. Both change with their fixes. These are expectation updates with a named reason, not vanity changes.

## 5. Proposed leaf split

No leaf's code consumes another leaf's output. All six can be implemented in parallel. The only ordering is operator and release sequencing in P1 and P2, which the chart should state as release notes, not as leaf dependencies.

L1. Disjoint QA draws (#462, D1). Outcome: two local_qa sites draw no shared question, topic or geo page, and a pool below the network sum halts at preflight with need and have. Proof: site-draws preview test with two local_qa sites at real pool size passing, and a too-small pool getting the refusal.

L2. Prune stale content at prep (#468, D2). Outcome: after a re-plan drops slugs and prep reruns, no file for a dropped slug remains, and the weave manifest lists only current pages. Proof: prepare-briefs test rerunning against a shrunk sitemap, plus the finalize manifest test.

L3. Anchor capture retarget (#463, D3). Outcome: a page whose first h2 is display:none measures `target_visible true` on the next visible heading, and a visible planned target is unchanged. Proof: page-measure test with a hidden first heading, failing before and passing after.

L4. Clear copy_repairs rows (#465, D5). Outcome: an operator can clear named rows through the ledger CLI with a phase-log record, and verify then proceeds. Proof: CLI test clearing a row, plus a verify fixture where a cleared stale row no longer halts.

L5. Process-talk rule and judge scope (#464, D4). Outcome: the shared rule names process framing with its four exempt surfaces, and the judge flags a known-unacceptable body while passing a known-acceptable one. Proof: recorded judge cases at target size per standing design, with unproven scope stated. Model-facing inputs change here (rule text and judge prompt), so fresh judge runs re-record under the recorded-output rule.

L6. Contact form variation (#469, D6). Outcome: sites in one network build contact forms matching their drawn profiles, and a mismatched form fails the save check. Includes the renderer version bump and freeze. Proof: homepage-design and render-satellite tests, renderer expectations re-recorded by the freeze.

Every leaf proves under the existing `framework:verify` umbrella (cheap plus core stages in package.json). No leaf needs new test machinery. L1 and L2 touch adjacent draw and content code but no shared file that forces sequencing. L4 touches the ledger CLI, L5 the rule file, judge prompt and verdict routing detail, so they do not collide in `verify-network.ts` beyond L5's own routing text.

Bottom line: all six defects are real on HEAD. Chart six parallel leaves as above, state P1 and P2 as release sequencing, and the only open operator-level choice is D6 (enforce the drawn contact profile, picked, versus simply deleting the name check).
