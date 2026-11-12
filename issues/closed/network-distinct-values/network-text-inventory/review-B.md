# Review B: network-text-inventory

Date: 2026-11-11. Phase: check.review. Verdict: **fix**.

Base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`.
Reviewed head: `ace1d578cdad515c8532a320e000667f1be18943`.
The report names `6a254da0e1b83bfafa583454cb9ad005e3f35498`; its tree is identical to the reviewed head. Initial review was blind. No peer review was read, no peer was contacted, and no product file was changed.

## Verification

- Read the brief, design, plan, implementation report, changed files, reference index, skills area, verify procedure and cross-site copy rule. Followed renderer input loaders, photo schema, package form ownership and the real assembly transform.
- Existing criterion/module run: `implementation/check-satellite-content-tests-1794404871596-217479.log`, read with `akrogon log`, reports 174 pass, 0 fail. It ran after the latest changes to the tests and their product inputs. Existing typecheck and cheap logs were inspected. No planned runner, case, or configured check was skipped, filtered or disabled by the diff. The added test path is in `test:satellite-content`, and the collector is in `skills:typecheck`.
- Dependency setup used the configured install under the repository install lock. `check review-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-review-setup-1794405092310-485862.log`.
- Reran the planned full satellite suite because its claimed 812-test result had no kept full-suite log. `check review-satellite-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-review-satellite-suite-1794405116538-485858.log`. Read back with `akrogon log`: **812 pass, 0 fail, 39 files**. This fills the full-suite evidence gap, not the missing deliberate-break evidence in F7.
- Focused collector probes used temporary network files, the real `finalBodyFor`, and renderer loaders. Final corrected probe: `check review-renderer-source-probes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-review-renderer-source-probes-1794405419530-859639.log`, read back with `akrogon log`. Exit 0 means the observations completed, not that the contract defects below passed assertions. The final probe validates the photo document with `loadPhotosFile`, supplies a package and home route for the consumed-display cases, and separately confirms the unconsumed-display case with `loadSiteInputs`.
- Earlier local probe iterations are kept in `check-review-collector-probes-1794405203910-600527.log` and `check-review-source-probes-1794405344764-772750.log`. The first lacked renderer validation for the photo placement and the display consumption setup. Findings use the final corrected run above. Every probe removed its fixture root in `finally`; the temporary probe script was deleted after review.
- `grants: []`: no covered, paid, model, or external live operation was launched. The check files are local setup, suites, typechecks and probes. No unexplained paid activity or count overrun was found. No abandoned capture requires recovery.

## Fixes

### F1. Real photos.json documents contribute no alt text

Location: `.claude/skills/_shared/libraries/network-text/index.ts:934-940`.

Realistic source: the photo step's `06-images/photos.json`, defined by `dev-render-satellite/schemas/photos.schema.json` and consumed by `site-dist.ts:764` (`loadPhotosFile`). The document stores `entries`, not `files`.

Trace: a document accepted by the renderer loader contains one non-decorative `hero-image` entry with alt `A team studies every local record`. The collector returns zero photo entries and no group against that exact body heading on another writable site. It reads `doc.files ?? []`. The new integration fixture also writes the wrong `{files: ...}` shape and its alt case is masked by the display/package collisions.

Consequence today: valid photo text never participates in content verify's cross-family comparison. This violates the brief's registered-source requirement and design R6/C5. Read the renderer's real document shape. Alt entries must also use the declared `prose` role and four-word rule, rather than the current `label` role. Add a boundary reproduction where the valid photo entry is the only peer match.

### F2. Draft body files replace the final text the renderer actually reads

Location: `network-text/index.ts:669-675`.

Realistic source: normal content writing and paragraph repair retain `bodies/<slug>.body.md`; `subroutines/targeted/repair-paragraphs.md` explicitly writes that draft, then runs assembly. `assemble-page.ts:275` injects the body link and `:716` writes the final `pages/<slug>.md`. The renderer's `site-dist.ts:collectSources` reads those final page files, never the draft directory.

Trace: the probe calls the real `finalBodyFor` on `For local records choose [[BODY_LINK_HOST]] today.`. It produces `For local records choose [Client Co](https://client.example/) today.`. With identical final pages on two sites and a retained draft on just one site, the collector compares `body link host` against `client co` and returns no repeat.

Consequence today: the comparison misses an actual rendered repeat and can report draft-only repeats or draft sentinel text instead. It regresses the old final-page reader. Compare final page bodies as required by the brief's “text ... sites show” outcome and design R6/C5. A retained draft must not override the renderer's source.

### F3. Role length rules are not applied consistently

Locations: `network-text/index.ts:620-625`, `:849-853`, `:868`, `:894-895`, `:999-1020`, `:1084`.

Realistic sources: designer-authored short links/buttons and attributes, home display lines accepted by `parseHomeDisplay`, and writer-authored raw HTML/table cells. A two-word package link is normal existing content, for example `Call us` in `dev-render-satellite/test/package-desktop-nav.test.ts:280`.

Trace from the corrected probe:

- A package link `Call us` joins a group against another site's body heading, even though the operator's handoff decision explicitly excludes designer link/button words below four words.
- Two consumed home display lines `Local notes` form a repeat group despite their `prose` role.
- Raw HTML `<div><p>Keep records.</p></div>` is marked exempt, so it does not collide with the same plain body sentence. R6 assigns raw HTML paragraph text the body-sentence rule, which has no minimum.
- A table cell `well-kept local records` normalizes to four words but is excluded because `withinFloor` counts the original whitespace-separated words. R2 counts words on `norm`.

Consequence today: valid short interface prose receives content repairs, while required body/table repeats are missed. This violates design B4, the handoff 1b decision, R2/R6, and criterion 2's complete-text result. Apply eligibility from the declared role and normalized text, preserve the separate chrome pair rule, and declare cells as `prose`. Current tests never exercise these independent boundaries.

### F4. One valid claim binding exempts an entire display field

Location: `network-text/index.ts:884-895`.

Realistic source: a display writer combines ordinary copy with a dossier-backed rating, which `home-display.ts` and `assertFieldClaimCoverage` permit. That validator checks number provenance, not equality of the full field with a binding's claim.

Trace: headline `Choose our calm local service, rated 4.9` has a valid binding whose `claim` is only `rated 4.9`. The collector sets the entire headline `exempt: true`; its exact match against another site's body heading produces no group. This case has a package and home route, so the renderer consumes the field.

Consequence today: unrelated authored copy disappears from comparison whenever the field carries a valid factual fragment. Design C8/R8 and plan D7 require the field itself to equal its accepted claim. Keep the existing validation, but do not treat successful number coverage as a whole-field exemption.

### F5. Generic package text collection duplicates fields and loses plan ownership

Location: `network-text/index.ts:997-1020`.

Realistic source: ordinary package headings, links and profile-bound form labels, consumed by the package renderer. The profile `name` slot comes from `CONTACT_FIELD_PROFILES` and the existing `checkContactForm` contract.

Trace: `<h2>Please send a message</h2>` yields both a `heading:h2` entry and a second writer-owned `text` entry for the same authored text. `<label for="full-name">Name</label><input id="full-name" name="name">` yields a plan-owned `element:label` and then a writer-owned `text` entry. The final `root.structuredText` pass rereads descendants already classified by the earlier element passes. Field values such as `heading:h2` also do not distinguish separate elements in a file.

Consequence today: the shared inventory returns duplicate authored entries and writer carriers for plan-owned label text, breaking its one-entry and owner contracts before downstream callers use it. This hits design R1/B2, R7/B9, and the source-field interface. Collect each authored unit once with its actual role, owner and distinct locator. Generic literal extraction must retain earlier element ownership instead of rereading the entire subtree as new copy.

### F6. The early result does not name compared source families or identify the build's closing pass

Location: `.claude/skills/write-satellite-content/scripts/verify-network.ts:2938-2939`.

Criterion: brief criterion 9 and design R11/B1 explicitly require the early result to name the sources compared and say the closing comparison belongs to the build.

Trace: `compared_sources` contains only an integer. `closing_comparison` contains entry/site/group counts from this same early run, with no reference to the build. The criterion-9 test checks only that those key names occur, so it passes this wrong result.

Consequence today: an operator cannot tell which source families participated, and the early summary does not communicate the required closing-pass boundary. Report the actual compared families and the build's responsibility. Prove the information conveyed, without imposing prose wording checks.

### F7. Criterion 8's required deliberate-break result has no kept evidence

Source: design standing-design proof requirement for criterion 8; `plan.md` criterion 8 / Verification; `implementation/report.md` Proofs.

The report claims adding `subtitle?: string` to `HomeDisplayField` produced exit 2, and says the red run is recorded in the plan. The plan instead records the unchanged green typecheck and names the mutation for implementation. The leaf's kept logs contain green typechecks/cheap runs, but no failing typecheck from the declared mutation. Readiness's scratch-type proofs explicitly predate and exclude the implemented module.

Consequence: the specific acceptance outcome “an undeclared nested renderer-input field makes the repository typecheck fail” lacks its required implementation proof. This is a material verification gap, not a claim that the guard is broken. Record a kept `akrogon run-check` result for the real nested-field break under `bun run skills:typecheck`, restore the input, and record the corresponding green run. The existing runner supports this proof; no new machinery or live permission is needed.

### F8. Unconsumed home display files can make writable content fail

Location: `network-text/index.ts:876-895`.

Realistic source: the content lane writes `home-display.json` before a design package exists, and package-less/older sites can retain that sidecar. `SiteInputs.homeDisplay` explicitly permits null for those sites. `site-dist.ts:305-309` reads a display only when the site has a package and a home route.

Trace: with a valid sitemap and chrome, the real `loadSiteInputs` returns `homeDisplay: null` for the package-less site. The collector nevertheless reads its sidecar headline `A calm place for local records`, groups it against another site's body heading, and makes that body a content carrier.

Consequence today: content verify repairs copy for a match with text the peer's renderer never shows. This contradicts the brief's renderer-consumed-source requirement, design C5, and the plan's recorded loader decision. Use the renderer's consumption condition before including the display source, as well as for its required-source decision.

## Test-Change trailers

Actual trailers in `ffa7d3117b17b3c6384ed9091a095fc77e7688d3..HEAD`, matched against `akrogon/src/test-files.ts`:

- `9700cfdc32`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts ... source: leaf plan U2`. New criterion cases need no old-expectation source. The two changed missing-peer outcomes are authorized by brief criterion 6/design B8; fixture-state changes follow design C9/R9. No peer-write guard was weakened.
- `97e7035694`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts ... criterion 2's site-1 body loses its 'Notes ' prefix ...`. Valid fixture correction: criterion 2 requires equal complete sentences. No existing regression assertion was removed.
- `6a254da0e1`: `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts ... design R10/D6 ...`. Added manifests/bodies meet the required-peer contract. The additional chrome finding follows R3/R4's writer-versus-plan comparison. The SHA correction makes the refresh idea meet its actual schema. These changes have concrete sources and current green runs.
- `ace1d578cd`: `Test-Change: .claude/skills/_shared/libraries/network-text/network-text.test.ts ... new module unit tests ... table separator fixture, entry-count order ...`. This file is new relative to the target. The table separator correction makes actual Markdown table input; no pre-existing regression expectation was relaxed.

The report's tests-first SHA differs from the actual log (`9700cfdc32`); chronology still shows criterion tests committed before product code. No proof-command correction or changed runner semantics was found. The suite is green but does not catch F1-F6/F8. The photo case uses a non-renderer document shape, the floor test's name exceeds its assertions, and criterion 9 checks labels instead of its stated output outcome.

## Docs, nits and operator actions

The verify procedure and repair subroutines are the relevant behavior docs and were reviewed. The widened comparison and new repair-code instructions match the intended behavior, but the implementation defects above prevent the claimed complete surface. No `AREA.md` changed, so no changed-area path listing applies. No lesson line was removed or reviewed as input. No Nits or operator actions are held.

## 2026-11-11 check.repair

Start head: `ace1d578cdad515c8532a320e000667f1be18943`. Read both initial reviews, the brief/design/plan/report and lifecycle references again. Repair B F1-F6/F8 and A F2. A F1 is the same normalized eligibility defect as B F3 and shares that fix. A's Nits are outside these repairs and remain deferred, with doc authorship left to A. No operator action, live proof or paid operation is required.

### Handed to A

- B F7: criterion 8 lacks the recorded nested-input deliberate-break run. Existing `bun run skills:typecheck` supports the case. This is missing proof capture, which check.repair explicitly hands to A.
- B F3 / A F1: correct existing verify fixtures whose shared default meta description is `Description for page-01` (or another hyphenated slug). Its norm is `description for page 01`, four words, so the locked normalized rule correctly adds meta findings. The old three-raw-word assumption now makes 50 existing tests red, including criteria 3/4 and copy-cycle/withdrawn-link cases. This is an existing fixture/expectation correction reserved to A. Preserve the regression assertions and isolate unrelated scenarios with suitable meta fixtures. Do not weaken the normalized rule. Rerun the complete planned verify file and satellite suite afterward.
- B F1: correct the existing criterion-3 photo fixture/helper, which still writes `{files: ...}` with a non-renderer placement and a two-word alt. The new B reproduction independently proves valid renderer alt input, but correcting the pre-existing proof fixture belongs to A. Use the renderer schema and the locked four-word prose rule, preserving the content/design/photo ownership assertions.

### Product repairs and reproduction evidence

Each finding has its own reproduction-test commit and product-fix commit. Every test-changing commit includes its source in a Test-Change trailer. Only one reproduction test per behavior Fix was added. All cited logs were read back with `akrogon log`.

- **B F1**: test `1edea00560`, fix `6978edc927`. Read renderer-validated photo entries and declare alts as prose. Test setup isolation: 2a7a8abb5d.
  - `check repair-b-f1-red-isolated: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f1-red-isolated-1794406367416-1880294.log`
  - `check repair-b-f1-green-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f1-green-final-1794406367946-1880863.log`
- **B F2**: test `766414bf26`, fix `1b6ab9543c`. Removed retained draft override. The actual published page remains the comparison source.
  - `check repair-b-f2-red-final: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f2-red-final-1794405785394-1273185.log`
  - `check repair-b-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f2-green-1794405786023-1274044.log`
- **B F3 / A F1**: test `96084b9d27`, fix `92df3c6aea`. One normalized prose eligibility filter, correct cell roles, and no raw-HTML sentence minimum. Existing test-fixture corrections remain with A.
  - `check repair-b-f3-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f3-red-1794405820927-1309539.log`
  - `check repair-b-f3-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f3-green-1794405837426-1325973.log`
- **B F4**: test `575691078c`, fix `0c2c0543cc`. A display exemption requires successful claim validation plus whole-field normalized equality to its own claim.
  - `check repair-b-f4-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f4-red-1794405867660-1357145.log`
  - `check repair-b-f4-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f4-green-1794405868292-1357996.log`
- **B F5**: test `79e368074d`, fix `df6a47c82d`. One package text traversal with element locators and preserved profile-label ownership. Attributes remain independent fields, inline emphasis stays inside its prose unit, and repeated file references are collected once.
  - `check repair-b-f5-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f5-red-1794406081336-1590839.log`
  - `check repair-b-f5-green-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f5-green-final-1794406134239-1643074.log`
- **B F6**: test `100926e6a2`, fix `6dc2c39885`. Actual collected source paths are reported dynamically; closing_comparison identifies build.
  - `check repair-b-f6-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f6-red-1794406166703-1674935.log`
  - `check repair-b-f6-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f6-green-1794406167313-1675664.log`
- **B F8**: test `993323de4b`, fix `b36855f19b`. Display collection follows the renderer consumption condition. Test setup isolation: a10183981f.
  - `check repair-b-f8-red-isolated: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f8-red-isolated-1794406240528-1753495.log`
  - `check repair-b-f8-green-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-b-f8-green-final-1794406241078-1754091.log`
- **A F2**: test `21df73a714`, fix `1957ac6079`. Iterate typed LinkPlan.pages records and retain page.slug instead of the array index.
  - `check repair-a-f2-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-a-f2-red-1794406275806-1789489.log`
  - `check repair-a-f2-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-a-f2-green-1794406276199-1790023.log`

F1's final reproduction uses distinct short meta values and was rerun against the collector at the original rejected head `ace1d578cdad515c8532a320e000667f1be18943` before the repaired collector was restored in `finally`. F8's final isolated reproduction was red with the pre-fix existence-only collection condition and green with the renderer-consumption condition restored. The assertions did not change. Earlier F2 probe setup used a footer link before being corrected to a body link, and the first F5 repair run exposed the parser root's null tag; the final cited runs supersede those intermediate runs. No incomplete capture or abandoned fixture remains.

### Planned proofs and current acceptance status

Repair head: `2a7a8abb5d86f765d3be158cf0f7ba8391894ec3`. The planned original module tests and criterion outcomes were rerun on the repaired code, in addition to the reproductions B wrote.

- Planned full module file: 13 pass, 0 fail.
  `check repair-module-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-module-tests-1794406297209-1810778.log`
- Planned unmodified skills:typecheck: green. This is not the missing C8 deliberate-break proof.
  `check repair-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-typecheck-1794406300338-1810804.log`
- Planned full verify-network.test.ts command: 118 pass, 51 fail before the B F1 reproduction fixture was isolated.
  `check repair-verify-criteria: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-verify-criteria-1794406299722-1810794.log`
- Final planned test:satellite-content: 770 pass, 50 fail, 820 tests across 39 files. All eight new reproduction tests pass in this run; the 50 failures are in pre-existing verify cases.
  `check repair-satellite-suite: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-satellite-suite-1794406445344-1949998.log`

The corrected normalized meta rule makes the old common fixture value `Description for page-01` four words. Extra meta findings also prevent tests intended to open the copy-judgment or withdrawn-link halt path from reaching that path. Representative output explicitly shows `meta_description_repeat` on the otherwise plan-only criterion-4 pages. The failure is caused by this leaf's corrected rule and its old fixtures, so no unrelated-base retry, known-red cover or filing applies. A owns those fixture/expectation corrections under the handoff rule. B has not weakened the rule or the old assertions to turn this suite green.

In the final suite, the existing named C1, C2, C5, C6, C7, C9 and C10 cases pass. C3/C4 remain red from the fixture meta collisions. Product repair acceptance therefore remains open until A's fixture corrections make the planned proofs pass. The original wrong photo proof fixture also needs the correction listed above. No broader check result is claimed. No merge_checks or akrogon verify was run in this check.fix handoff, as the skill requires.

The plan gained one Implementation notes line tying the renderer-consumption condition to the existing brief/design requirement. Design was not changed. Source edits are limited to the collector and its verify output, plus reproduction tests. No writer instruction, unrelated cleanup, fallback, new dependency, or live operation was added. The worktree is committed and temporary fixtures were cleaned by the existing afterEach hooks. No reusable Nit is held by B and no operator action remains.

## 2026-11-11 check.review after check.fix round 1

Verdict: **fix**. Original reviewed base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Prior reviewed head: `ace1d578cdad515c8532a320e000667f1be18943`. B repair handoff head: `2a7a8abb5d86f765d3be158cf0f7ba8391894ec3`. Current reviewed head: `025caec0825d00ec4981f99d1a57352d10e8d252`.

Reviewed the repair range from the prior reviewed head, including B's product repairs and A's two final commits. A did not refresh/rebase the branch, so there is no refreshed range to range-diff and no incoming main commits are reviewed. Product code and tests were not changed during this review.

### Earlier findings

- B F1/F2/F3/F4/F5/F6/F8 and A F1/F2: original defects repaired. The old F5 duplicate/ownership defect is fixed, but its replacement traversal introduces F9 below.
- B F7: closed. Read `implementation/check-c8-typecheck-break-1794406932027-2660650.log` with `akrogon log`: the real module declaration fails TS2741 for missing nested `subtitle`. Read the restored green `implementation/check-c8-typecheck-green-1794406940674-2673223.log`. Current input contains no temporary subtitle field.
- A's fixture handoff: closed. `79a6b6c776` makes common meta fixtures site-specific and corrects the real photo document/placement. Its four-word heading makes the photo alt eligible under R2/R6. All existing assertions and ownership cases remain. `025caec082` only braces the forEach callback to satisfy Biome without changing output.
- All eight B reproduction tests and all original criterion cases pass in the final current-head suite below. No earlier Fix remains open on its original mechanism.

### Verification and scope

A's kept `check-repair-a-satellite-suite-1794406972865-2685849.log` reports 820 pass, 0 fail, but preceded the final callback change. B reran the planned suite on the current head to fill that evidence gap, without changing commands, runner semantics, cases, helpers or expectations:

- `check recheck-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-setup-1794407337935-3221006.log` (configured frozen install under its repository lock).
- `check recheck-satellite-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-satellite-suite-1794407359775-3221002.log` — **820 pass, 0 fail, 39 files**, read back with `akrogon log`.
- Read A's latest configured cheap log `implementation/check-cheap-1794407221006-3056134.log`, which completes after the callback fix. Earlier cheap logs contain lint failures; the final run has no terminating lint error. This recheck encountered no new red configured check and claims no new verify receipt.
- Followed the affected verify documentation and the designer's package contract. No documented behavior, AREA.md file or index pointer changes in this repair range. No lesson deletion or transfer is present. No proof-command correction, branch refresh or new live grant was introduced.
- `grants: []`: all new work was local setup, deterministic tests and a temporary package probe. No covered operation, paid call or external mutation was launched. Every run emitted its check receipt. Fixtures and probe script were removed, and the worktree stayed clean.

### F9. The F5 package traversal splits complete prose at inline wrappers

Introduced by repair `df6a47c82d`, at `.claude/skills/_shared/libraries/network-text/index.ts:988-1007`.

Realistic source: designer-authored literal HTML in a normal declared package template. The designer contract permits arbitrary authored containers and inline links/wrappers, and the existing `homepage-chain/site-packages/site-2` package is a concrete accepted source. The probe copies that actual complete package, uses its real `detailed` contact profile, and inserts this literal inside its declared `templates/about.html`:

```html
<div class="bg-surface-base text-role-body">We read <strong>every local</strong> record <a href="/contact">before recommending</a> anyone.</div>
```

Both the original package and the modified package pass `validateSitePackage` with zero violations. This supplies a valid designer package through the same declared-file collection path, rather than an invalid fragment standing in for a real source.

Trace: `packageText` sees the descendant link but does not recognize `div` as a unit, then recurses through its children. Its entries become `We read`, `every local`, `record`, `before recommending`, and `anyone.`. All are below the prose floor. Another site's body contains the full displayed sentence `We read every local record before recommending anyone.`; `repeatGroups` returns no matching group, so `networkTextFindings` cannot emit that body's required repeat finding. The existing complete-block `packageSentences` reader returns the full sentence for the same accepted literal, confirming the regression from the old whole-block projection.

Consequence today: a valid designer template can repeat a writable site's body sentence without being detected. It violates the brief's shared cross-source inventory, design R6's per-sentence package unit, and R2's application of the floor to that unit. This is introduced by the F5 repair, not an unrelated new review scope.

Repair the traversal so inline text remains contiguous inside any accepted prose container while preserving the original F5 one-entry/owner guarantees. Search other container paths for the same fragmentation mechanism. Add the one reproduction required by check.repair and show it red before the fix and green after. Do not weaken the four-word rule or reintroduce generic duplicate entries.

Evidence, read back with `akrogon log`:

`check recheck-package-inline-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-package-inline-final-1794407503565-3537391.log`

Exit 0 records successful observation, not a passing behavior assertion. It records zero package violations, the complete old sentence, the five new fragments, no matching group, and cleanup. Earlier probe attempts omitted or guessed the contact profile and are superseded by this final accepted-package run.

### Repair Test-Change trailers

Reviewed every new trailer in the repair range against `src/test-files.ts`. The earlier initial-diff trailer judgment still stands. Exact new trailers follow. New reproduction tests cite their real source findings. B's two later isolation commits adjust only their new reproduction setups, without assertion changes. A's fixture corrections are justified by the handed-off normalized-length and renderer-schema findings, rather than by a desire to make unrelated failures disappear. No regression assertion was deleted or relaxed.

- `1edea00560`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F1: photos.schema.json and site-dist loadPhotosFile consume entries, so a valid photo alt must arm the matching body heading.
- `766414bf26`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F2: paragraph repairs retain draft bodies while injectClientLink and assembly publish final pages, which the renderer consumes.
- `96084b9d27`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F3 and A F1: design R2/R6 and handoff 1b require normalized prose floors, short raw HTML sentences, and short designer links staying out of comparison.
- `575691078c`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F4: home-display accepts dossier-backed rating fragments in authored headlines, while design C8/R8 exempts only a field equal to its accepted claim.
- `79e368074d`: Test-Change: .claude/skills/_shared/libraries/network-text/network-text.test.ts B F5: package headings and CONTACT_FIELD_PROFILES form labels require distinct authored locators and one owner under design R1/R7.
- `100926e6a2`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F6: criterion 9/design R11 require actual compared sources and the build closing-pass reference, checked as literal source paths and fixed build identifier.
- `993323de4b`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F8: site-dist loadSiteInputs ignores home-display.json without a package, so that sidecar cannot arm a content repeat under design C5.
- `a10183981f`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F8 reproduction uses distinct meta descriptions because F3 correctly counts the fixture slug page-01 as two normalized words. The display assertion is unchanged.
- `21df73a714`: Test-Change: .claude/skills/_shared/libraries/network-text/network-text.test.ts A F2: LinkPlan.pages is an array of per-slug records, and the shared TextEntry.page contract requires the record slug.
- `2a7a8abb5d`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts B F1 reproduction uses distinct short meta fields after F3 made the old page-01 default a four-word normalized value. Existing assertions remain unchanged.
- `79a6b6c776`: Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts default meta gains a site suffix plus photo fixture shape/placement/heading length; one out-of-scope literal writeJson unchanged. source: check.review handoff items (B F3 / A F1 meta collisions; B F1 photo fixture) — no assertion weakened, no scenario re-scoped, ownership assertions preserved.

No Nits or operator actions are held by B. F9 is the sole blocking finding for this recheck.

## 2026-11-11 check.repair for F9

Start/rejected head: `025caec0825d00ec4981f99d1a57352d10e8d252`. Re-read the skill/references, brief, design, plan, implementation report and latest recheck. F9 is the only open Fix; earlier findings and A's proof/fixture handoff stay closed. No locked decision, test-expectation correction, new live operation, operator action or missing runner is involved.

### Root cause, search and repair

The F5 repair removed duplicate reads by recognizing a fixed set of containers that could own a complete text unit. Its test covered inline emphasis inside a recognized paragraph only. An unlisted container with an inline link instead recursed to individual nodes, so a complete sentence became fragments and the prose floor suppressed them. This was a defect in the replacement reader, not in the length rule.

Searched `packageText`, `collectText`, `textSelector` and `structuredText` in the collector and existing site-design reader. `collectText` is private to packageText, whose one caller handles every declared package file. Body projection already retains inline text and uses its native block projection for raw HTML. The separate existing design reader uses full structuredText and is excluded from this leaf; it has no matching per-tag fragmentation branch. The container-dependent recursion in this one collector was the repeated mechanism across div, section and article, so the fix is shared there rather than adding those tags to the old allowed-unit list.

- Test commit: `bc8777152` (one new reproduction test, with the required source-bearing Test-Change trailer).
- Product fix: `f629b4bf8d7c2c5e0185242f6f395147373df3b6`.
- The reader now keeps contiguous phrasing nodes together between HTML block boundaries and separately owned headings/form labels/logo text. It passes each run through the existing native structuredText projection and sentence splitter. Pure groups of standalone links/buttons retain their own fields and length rules. Attribute fields remain independent, profile labels remain plan-owned, and no second generic read duplicates extracted text.
- The reproduction copies the actual homepage-chain package and validates it under its real detailed contact profile. It covers prose in div, section and article with strong/span/code wrappers and a link, verifies one complete entry and a content carrier on the matching body, and verifies that two short standalone links do not become a spurious four-word prose unit. The existing F5 ownership test is unchanged and green.

No new helper file, dependency, fallback or writer instruction was added. The reproduction's temporary trees are disposed by the existing afterEach hook. No live or paid operation was launched (`grants: []`). No remaining Fix is handed to A.

### F9 verification

All cited outputs were read back with `akrogon log`. The reproduction was red on the rejected code before its product edit and green after it. Current planned proof commands are unchanged and their tests/inputs are current.

- Configured dependency setup under the repository install lock.
  `check repair-f9-setup: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-setup-1794407990881-4132055.log`
- One intended reproduction failure: complete div sentence has no repeat group.
  `check repair-f9-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-red-1794407991411-4132333.log`
- The reproduction passes all three validated container variants and short-control negative checks.
  `check repair-f9-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-green-1794408070556-19305.log`
- Planned complete module file: 14 pass, 0 fail, including the unchanged F5 ownership checks.
  `check repair-f9-module-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-module-tests-1794408089686-39053.log`
- Targeted lint: no errors; advisory warnings/information only.
  `check repair-f9-lint: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-lint-1794408102387-52224.log`
- Planned complete verify-network.test.ts proof: 169 pass, 0 fail. This is the independent planned content-boundary proof B did not write for this repair.
  `check repair-f9-criteria: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-criteria-1794408179466-126281.log`
- Planned skills:typecheck: green.
  `check repair-f9-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-typecheck-1794408179548-126252.log`
- Planned test:satellite-content: 821 pass, 0 fail, 39 files.
  `check repair-f9-suite: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-repair-f9-suite-1794408197308-126275.log`

`akrogon verify` on committed head `f629b4bf8d7c2c5e0185242f6f395147373df3b6` returned `verify leaf f629b4bf8d7c2c5e0185242f6f395147373df3b6: green`. Its configured cheap command is kept in `/home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-cheap-1794408237385-183139.log` and was read back. This runs checks only; no merge_checks command was run.

F9 is resolved. No test expectation, existing assertion or fixture was changed. No input validation or prose floor was bypassed. No new reusable Nit is held, no operator action remains, and nothing is handed to A. The proof logs and committed code are ready for the merge seat.

## 2026-11-11 merge attempt 8202b8c3-24ef-499c-88b9-52ad580e2044

Solo turn. Prior reviewed/repair head: `f629b4bf8d7c2c5e0185242f6f395147373df3b6`. Old base before rebase: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Read the merge skill and lifecycle references, brief/design, plan, implementation report and reviews again. Worktree starts clean. Remote/default: origin/main. No covered live or paid operation is needed.

Rebase completed onto `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`. Prior reviewed head: `f629b4bf8d7c2c5e0185242f6f395147373df3b6`. Old base: `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. Resolved head: `56d4e026a4649641a3e3cd1db0e1201d30a48532`.

Resolved the EOF test-suite conflict by retaining both complete suites and all assertions. Resolved package.json by retaining upstream's provider-ranking test entry and appending the leaf's network-text test and typecheck entries. No existing expectation was corrected. `git range-diff ffa7d3117b17b3c6384ed9091a095fc77e7688d3..f629b4bf8d7c2c5e0185242f6f395147373df3b6 df3d5a85a9a0cbcab3b750835dc19cdb0232e950..56d4e026a4649641a3e3cd1db0e1201d30a48532` confirms only retained upstream context and the combined package script differ in the replay. Kept output: `implementation/check-merge-range-diff-1794408518466-523378.log`. Rebase completion: `implementation/check-merge-rebase-continue-2-1794408456905-457019.log`.

Installed retired-lessons helper returned `none`; no removal commit needed. Evidence: `implementation/check-merge-retired-lessons-1794408518221-523100.log`. Worktree clean and `git diff --check origin/main...HEAD` passed. Proceeding to merge verification on resolved head.

### Merge verification red, handed to A

`akrogon verify --attempt 8202b8c3-24ef-499c-88b9-52ad580e2044` exited 1. Rebase target: `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`. Tested head: `56d4e026a4649641a3e3cd1db0e1201d30a48532`. Run: `87565323-c241-49ad-91cf-48908df06473`. Setup passed. Kept verdict: `verify verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-verify-1794409000249-694690.log`, read through `akrogon log`.

**F10: existing one-client-link end-to-end fixture now violates the widened meta comparison.** Failing unit `test:satellite-network-plan` invokes `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/`. Test `one-client-link e2e: six-site network, mixed placements, real verify and audit` failed at `one-client-link-e2e.test.ts:50` (expected runner exit 0, received 1). The runner at `one-client-link-e2e-runner.ts:597` writes `meta_description: 'fixture meta description for ' + brief.slug` on every site. Actual output: `E2E_FAIL: verify-network verdict fail` with `meta_description_repeat: "fixture meta description for home" also on site-2, site-3, site-4, site-5, site-6`, and corresponding findings on the other writable sites. This has a direct cause in the leaf's intended new meta comparison. It is not an unrelated base red and needs no unchanged-head retry. The existing fixture correction belongs to A. Reproduce through run-check using the single `one-client-link-e2e.test.ts` file, keep its verify/audit assertions, and supply distinct authored meta descriptions rather than weakening the comparison or its expectations. Preserve any other newly exposed authored-copy assertions.

The same merge run also failed `test:remote-image`, whose exact script is `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js`. Its output includes `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443`, `[FAIL] no network attempts during build: GET /; GET /`, and `remote-image: 1 assertion(s) failed`. The leaf does not change that image test or renderer component. No base-red agreement or passing retry is claimed. This remains red for the next merge verification; no adjacent image code or assertion was changed here. A may reproduce the narrow image script through run-check, rather than the configured merge suite, if needed to judge it.

The full `test:satellite-content` unit passed: 851 tests across 41 files, 0 fail, including the retained upstream provider-ranking/page-brief suites and all inventory criteria and F9 regression checks. This does not cover the failing end-to-end unit. No merge gate or push was attempted. No paid test was launched. Worktree remains clean at the resolved head. Taking `check.fix` because F10 requires an existing fixture correction that B cannot make at merge.

## 2026-11-11 check.review after merge-red repair

Verdict: **ready**. Review base/rejected head: `56d4e026a4649641a3e3cd1db0e1201d30a48532`. Reviewed head: `e6b57d7d159f9f02b16ecbd93ea6e8278ecefd79`. Common integration base remains `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`. Read current skill/references, brief/design/plan, report and prior B handoff. No branch refresh was reported or performed, so the repair range is the single new commit, with no new conflict resolution or main commit to review.

F10 is closed. The sole code change appends `site.site_id` to the end-to-end runner's authored meta description. Normalization preserves the distinct site numbers, each description still clears the prose floor, and all existing verify, render, link-audit and negative-link assertions remain unchanged. The source is the rejected merge's actual six-site end-to-end output, recorded above. Earlier findings F1-F9 stay closed because their code and proofs are unchanged by this fixture-only repair. No new defect was found in the repair.

New `Test-Change` trailer, judged against that source:

- `e6b57d7d159f9f02b16ecbd93ea6e8278ecefd79`: `Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts meta gains site suffix. source: merge verification F10 — the leaf's intended meta comparison exposed identical fixture meta; no assertion weakened.` Accepted. Prior trailers and rebase resolutions retain the earlier review judgments.

### Current verification and merge-red disposition

The rejected merge invocation was `akrogon verify --attempt 8202b8c3-24ef-499c-88b9-52ad580e2044`; its recorded command was `bun run framework:verify`, exit 1, target/base `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`, head `56d4e026a4649641a3e3cd1db0e1201d30a48532`, log `implementation/check-verify-1794409000249-694690.log`. Its causal F10 output and the image output are recorded in the merge handoff above. This is a fixture correction, not a product repair or proof-command correction. The narrower existing file exercises the actual failing end-to-end unit without skipping any of its assertions or changing runner semantics.

A's current rerun was `bun test --isolate .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`, using the repaired tree now committed as `e6b57d7d159f9f02b16ecbd93ea6e8278ecefd79` on the same integration base. It passed 1 test with 23 assertions, 0 fail, after the latest helper edit. Read back `implementation/check-repair-f10-e2e-1794409150385-1401925.log`. No further change to the helper or test followed that run. The report's F10 command/result is supported by that log and the repair diff.

The report's claim that `test:remote-image` was a registered known-red is **not accepted**. Receipt `917d3b89-4dd2-407f-b7c5-9bbc309e908b` on the rejected head had scope `leaf` and ran only `bun run framework:verify:cheap`; it establishes no image result or base comparison. B resolved the missing image evidence directly on the reviewed head with `akrogon run-check --name recheck-remote-image -- bun run test:remote-image`, which invokes the same `node .claude/skills/dev-build-astro/test/remote-image/proxy-control.js && node .claude/skills/dev-build-astro/test/remote-image/run.js` script as the rejected merge. Result: exit 0. The deliberate proxy-control fetch was rejected as expected, the ordinary build reported `[PASS] no network attempts during build`, and the script reported `remote-image: all assertions passed`. The rejected ordinary build's extra `GET /; GET /` failure is **inconsistent**, not accepted as known-red. No image code or expectation changed. B's completed direct proof closes this verification gap; the incorrect report label supplies no verification credit. Full rebased merge verification remains required by the merge seat.

Evidence read through `akrogon log`:

- `check recheck-f10-install: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-f10-install-1794409333259-1785716.log` — configured frozen install under the install lock before B's dependency-using proof.
- `check recheck-f10-diff: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-f10-diff-1794409342984-1798827.log` — repair diff passes whitespace checks.
- `check recheck-f10-receipt-scope: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-f10-receipt-scope-1794409356398-1817338.log` — rejected merge receipt and both later leaf receipts, including current green receipt `4c05b5c9-ba45-4f57-9222-114b0c22294a` on `e6b57d7d159f9f02b16ecbd93ea6e8278ecefd79`.
- `check recheck-remote-image: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-recheck-remote-image-1794409347326-1798753.log` — completed image retry on current head.
- Current configured cheap-check log: `implementation/check-cheap-1794409226488-1564443.log`, green. No required check is being covered by a known-red judgment.

An initial receipt-extraction helper used stdin that run-check did not forward and produced an empty completed log (`check-recheck-f10-receipts-1794409343255-1799224.log`); the explicit `python -c` extraction above supersedes it. All launched runs completed and printed final check lines. No abandoned capture or resource remains. Only local fixture proofs ran; no covered live or paid operation was launched, and `grants: []` remains unchanged.

Opened the current content-verify procedure to check the authored meta rule. No documented product behavior changed in this repair, no AREA.md changed, and no lesson removal was reviewed. No tests, planned proof command or runner configuration were disabled. No reusable Nit or operator action is held by B. Worktree is clean. Requesting merge with verdict ready.

## 2026-11-11 merge attempt c77faacc-91d8-4b60-8e29-279a22a9fde8

Applied top `382228c6cffdcf12e3a329ffcf324b10698d2f01`, worktree clean. Command's recorded integration target and current merge-base with origin/main: `5450d748cfe3fbec73a768dee6b44ec45ea937fb`. Prior reviewed head: `e6b57d7d159f9f02b16ecbd93ea6e8278ecefd79`, prior base `df3d5a85a9a0cbcab3b750835dc19cdb0232e950`. Read current merge skill/references, brief/design/plan/report/reviews and config. No fetch, rebase or code change performed by B on this applied attempt.

Wake-red run `4f60e994-0266-4998-b4d6-acf5243f2a84` ran `bun run framework:verify` on the applied top, exit 1, log `implementation/check-verify-1794410743039-3376450.log`, read through `akrogon log`. Only failing unit: `test:homepage-design`, test `check-design-instructions > published generic, list and chrome bindings pass the real save check`. Output: `Expected: 0`, `Received: null`, `design-instructions.test.ts:143`, `this test timed out after 5000ms`, with runner reporting a dangling process killed. Homepage suite: 219 pass, 1 fail. The image control's intentional rejected CONNECT is expected: the ordinary image build and proxy-control both passed. Full inventory/content suite: 851 pass, 0 fail; network-plan suite (including repaired F10): 239 pass, 0 fail.

The timeout's test stages the existing homepage-chain seed and package and invokes the unchanged check-site-design save check for home/comparison/chrome. The leaf diff changes no save-check, instruction fixture, image code or test deadline. The collector is consumed by content verify, not this save-check path. No plausible cause in the leaf diff was found. Taking the required single retry of `akrogon verify --attempt c77faacc-91d8-4b60-8e29-279a22a9fde8` on the unchanged applied top, rather than modifying the deadline or an expectation. No paid or covered live operation is needed.

Unchanged-head retry completed green: `akrogon verify --attempt c77faacc-91d8-4b60-8e29-279a22a9fde8`, run `ab688814-70b2-4143-b642-852bbb2132da`, `verify merge 382228c6cffdcf12e3a329ffcf324b10698d2f01: green`. Kept result: `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/network-distinct-values/network-text-inventory/implementation/check-verify-1794411148357-4048674.log`, read through `akrogon log`. The timed-out test passed in 839.30 ms. Homepage-design: 220 pass, 0 fail; satellite-content: 851 pass, 0 fail; image script passed. The original timeout is `inconsistent`; no known-red cover, expectation edit or deadline change was needed. No advisory failure is held as a Nit. Both completion-owner leaf briefs have been gathered. Proceeding to merged --check on the unchanged applied top.

`akrogon phase network-text-inventory merged --slot B --check --attempt c77faacc-91d8-4b60-8e29-279a22a9fde8` returned `ok`. Tested head remains `382228c6cffdcf12e3a329ffcf324b10698d2f01`. No trailer repair was required. Requesting command-owned fast-forward push and leaf move.
