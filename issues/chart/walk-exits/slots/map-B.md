# Opening map, slot B (2026-12-03)

Read: INTAKE.md (all nine reports), forks/signposts.md (Question, Taken), reference-index satellite hits, LESSONS.md headings and satellite hits. Current framework source was inspected for every report. Not read: map-A.md, map-C.md. Paths below are relative to `.claude/` unless they start with another root. `WSC` = `skills/write-satellite-content`, `LIB` = `skills/_shared/libraries`.

## 1. Loops

**L1 (reinforcing) · Fix the seen case, pin it, the neighbour returns.** Each fix covers one position of a wider rule and a test pins that position. Evidence: #1008 (`LIB/ranked-window.ts:87-90` covers one planned page, pinned by `ranked-window.test.ts:45`), #1007 (the floor at `WSC/scripts/verify-network.ts:1497-1525` emits only cross-site codes), #1009 (rule text names "an object that could not exist", `LIB/satellite-review-records.ts:40`), #1003 (#573 and #624 fixed other swap gaps). Cut: state the rule for the whole set (every planned page, every repeat scope, every wrong state) in the one place that owns it. Removes #1007, #1008, #1009.

**L2 (reinforcing) · A halt whose remedy recreates the halt.** A gate judges a stored record, and its remedy names the step that wrote the record. Evidence: #1003 (`verify-network.ts:2822-2829` halts `WITHDRAWN_DILUTOR_LINK` with remedy "run predeploy-dilutor-swap.ts", which opens the same idea, which a null choice rejects again at `:1216`), #1010 (`hooks/scripts/recheck-completion.ts:334` re-reads the frozen `suspended_stop.background_tasks`, and `workflow/scripts/advance-phase.ts:981-989` lists the deferral with no supersede test), #1005 (`skills/arch-discover-providers/scripts/build-providers.ts:646-648` turns any unreadable path into exit 3, which SKILL.md step 2 routes to full research). Cut: judge from current durable state and give every terminal state one exit that already exists. Removes #1003, #1005, #1010. This is the most valuable cut: these three stop walks, and two of them ended in hand-edited state files.

**L3 (reinforcing) · A free upstream choice meets a fixed downstream rule.** The chooser does not see the rule, the writer gets both, reviewers flag it on every site, and the stored upstream file restores the defect on the next rewrite. Evidence: #1004 (`WSC/subroutines/phases/prep.md:38` requires free `section_intents` for every page kind, and `WSC/subroutines/targeted/page-kind-thank_you.md:22` forbids the default choice), #1006 (`skills/arch-define-entity/scripts/generate-persona.ts:455` draws by blacklist and seed only, and 6 of 20 `research_method` texts name prices, fees, complaints or agreements). Cut: remove the free choice where the page rule already fixes the content, and make pool text true for every network. Removes #1004, #1006.

**L4 (reinforcing) · The human gate is the only detector, so consumers patch locally.** A miss costs a rerun (about 30 minutes each in #1009, three review rounds in #1007). Consumers patch the installed copy (#1002, #1008), the patch blocks `framework:update`, the installed copy ages, and reports then describe old source. Evidence: #1002 was fixed upstream on 2026-11-29 and still filed. Cut: L1 to L3 remove the misses. No new mechanism is needed for L4 itself.

**B1 (balancing) · Each report adds a check, and checks then block valid work.** Yesterday's session named it. It bounds this session: only #1007 may add a finding, and only a deterministic one.

## 2. Charts

Order follows signpost 6a.

### C1 · `deferral-supersede` (framework) · #1010
- Outcome: after a later clean dispatch completes the same units, `advance-phase.ts --from <phase>` passes with no edit to `.hook-state.json`.
- Design: apply the supersede rule that failed records already use (`advance-phase.ts:343-347`, `:470`) to `deferred_progressions` at `:981-989`. A deferral whose units a later clean completion of the same skill covers is not listed.
- Adds a few lines and removes a stuck state. It reuses an existing rule, so no new concept.

### C2 · `withdrawn-dilutor-exit` (framework) · #1003
- Outcome: a withdrawn dilutor URL with no fitting replacement leaves the plan and the page in one verify-and-repair round, and content-verify passes.
- Design: a withdrawn URL still linked with no pending swap becomes a link-removal finding in the existing links repair lane (`outbound_link_unplanned`, `WSC/scripts/finding-records.ts:55`), and its `dilutors.json` row is dropped when the null choice or empty candidate list is recorded (`verify-network.ts:1078-1081`, `:1216`). The `WITHDRAWN_DILUTOR_LINK` halt (`:2822-2829`) and its remedy line (`:2952`) then have no case left and are deleted.
- Net removal expected: one halt branch and one remedy go, one row drop is added.

### C3 · `provider-preflight-paths` (framework) · #1005
- Outcome: `build-providers.ts --check` with an unreadable `--network-config` exits 1 with a path error and never prints `MISSING`. Both scripts accept the same path form the subroutines document.
- Design: `runCheck` loads the network config before it tests for observations (`build-providers.ts:646`), so the existing config loader's halt fires first. Resolve the documented path form in one place for both scripts and correct "Run from the skill directory" (`subroutines/finalize/build-providers-file.md:10`, `build-pools-file.md:11`) to match.
- Reorders code and edits docs. Adds almost nothing.

### C4 · `rank-cover-every-page` (framework) · #1008
- Outcome: every planned rank-placement page in one order group prints the client inside its ranked list. Distinct openings are used first and a repeat is accepted when they run out.
- Design: in `assignRankedWindows`, drop the single `coverTarget` and the `fixedCovers` gate (`ranked-window.ts:76-91`). Each planned page without a fixed window takes a covering candidate with an unused opening, else any covering candidate. Unplanned pages keep the excluding rule.
- Roughly line-neutral. Removes two special-case variables and inverts two pinned tests. This matches the consumer's local edit in function, so `framework:update` can overwrite it (5a).

### C5 · `brief-truth` (framework) · #1004, #1006
- Outcome: no stored brief or direction file asks a page for a statement its page-kind rule forbids, and no About page states a method that depends on evidence the network may not hold.
- Design, #1004: `thank_you` takes no free intents. `prep.md:38` stops asking for them, `WSC/scripts/page-brief.ts:157` stops requiring them for that kind, and `page-kind-thank_you.md:20` drops the "direction steers" line. The page-kind file is the only source for that page.
- Design, #1006: rewrite the `research_method` texts in `skills/arch-define-entity/data/editorial-identities.json` so each names a way of reading sources, not a source type (prices, fee schedules, complaint records, agreements). Data only.
- Removes a free choice and a code requirement. Adds no check.

### C6 · `within-site-repeats` (framework) · #1007
- Outcome: content-verify reports a heading or opening frame carried by three or more pages of one site as a repair finding before network-human-gate.
- Design: one deterministic rule beside the cross-site emit (`verify-network.ts:1497-1525`), over the `headings` and `opening_paragraph` that copy-evidence already holds (`:1296`, `:1460`). It routes to the existing paragraphs repair lane. The website lane's `find-repeated-passages.ts` stays separate because it reads a different input shape (3a).
- Must add code: nothing compares pages of one site today, and the defect only exists after pages are written.

### C7 · `photo-use-rule` (framework) · #1009
- Outcome: the one photo rule text fails an object shown in a state, position or use the pictured action makes impossible.
- Design: widen the object clause of `PHOTO_RELEVANCE_RULE_TEXT` (`satellite-review-records.ts:40`) from "an object that could not exist" to a principle covering state, position and use. Update the verbatim copy in `skills/dev-render-satellite/subroutines/phases/photo-gate.md:56` and the rule version.
- Text change only. No new gate or judge.

No chart: #1002 (closed, see below).

## 3. Per report

- **#1002 close.** Already fixed in current source: `LIB/mockup-paragraph-coverage/scripts/lib/matcher.ts:14-17` and `:24-32` match a `label: body` sentence when both sides render separately (commit `39324d9017`, 2026-11-29, an ancestor of release `69d361802`). Fixture `kit/fixtures/edge/split-label-body` proves it. The render library imports the same matcher and normalizer (`LIB/render-paragraph-coverage/scripts/lib/paragraph-splitter.ts:1`), so there is no twin to merge. The `,` and `;` forms have no reproduction. The Stopsol local edit can be overwritten.
- **#1003 keep (C2).** A withdrawn link with no replacement is removed through the links repair lane, and the looping halt is deleted.
- **#1004 keep (C5).** `thank_you` stops taking free `section_intents`.
- **#1005 keep (C3).** Config is read before the `MISSING` verdict, and both scripts share one documented path form.
- **#1006 keep (C5).** Identity pool methods are reworded to claim no source type.
- **#1007 keep (C6).** One within-site repeat floor over existing copy evidence.
- **#1008 keep (C4).** Every planned page gets a covering window.
- **#1009 keep (C7).** The rule's object clause covers wrong state, position and use.
- **#1010 keep (C1).** A later covering completion supersedes a deferral.

## 4. Material forks

**C1**
- F1 · Supersede only, or also re-judge the frozen snapshot? (a) Supersede only. (b) Also treat shells of a stopped worker as ended in `recheck-completion.ts:334`. (b) could release a deferral while a shell still writes files. Pick (a). It fixes the reported walk and keeps the snapshot strict.
- F2 · What counts as covering? (a) Same skill and all unit ids, as failed records use. (b) Any later dispatch in the phase. (b) invites closing a phase with unwritten units. Pick (a).

**C2**
- F3 · Who drops the `dilutors.json` row? (a) The verify apply pass when it records the null choice. (b) `predeploy-dilutor-swap.ts` at withdrawal. (b) removes rows before a replacement is tried, so a fitting swap loses its row. Pick (a).
- F4 · Deployed sites too? (a) Pre-deploy and deployed alike, since the halt covers both today. (b) Pre-deploy only. (b) leaves the loop alive on live sites. Pick (a), provided the map confirms the links repair lane runs for deployed sites.
- F5 · Keep the `NO_REPLACEMENT_CHOSEN` outcome? Keep it as the idea's record. Only its consequence changes.

**C3**
- F6 · Which path form is the documented one? (a) Repo-relative paths resolved against the repo root, command run from the root. (b) Run from the skill directory with cwd-relative paths. Handoffs carry repo-relative paths, so (b) is what failed. Pick (a).
- F7 · Should a missing output directory also be a path error? No. A fresh network has no output directory yet, so that check would break first runs. The config check alone catches a wrong root.

**C4**
- F8 · When distinct covering openings run out? Taken by signpost 2a: repeat a covering window.
- F9 · Delete the checker's "excluding planned window accepts a prose link" branch (`ranked-window.ts:149`, tests at `:177` and `:186`)? (a) Keep it for stored windows. (b) Delete it. (b) fails already shipped pages on their next verify, against 5a. Pick (a).

**C5**
- F10 · Which kinds lose free intents? (a) `thank_you` only. (b) `thank_you` and `contact`. Contact has the same form-claim rule but real editorial room. Pick (a), and reopen if a contact report arrives.
- F11 · How is #1006 made true? (a) Reword the pool, data only. (b) Tag each identity with the evidence it needs and filter the draw against citations. (c) Remove the method from About pages. (b) adds a taxonomy, a detector and an ordering dependency between research and persona. (c) removes page content. (a) cannot prove each site follows its stated approach, and that residue stays with copy review. Pick (a).
- F12 · Stored direction files that still hold thank-you intents or old method text? Taken by 5a: no migration. The brief builder ignores stored thank-you intents, and `check-editorial-direction.ts:69` must accept the key present or absent.

**C6**
- F13 · Scope? (a) Headings and opening frame. (b) Headings only. The worst case in the report was an opening frame on 23 of 32 pages. Pick (a), with the opening compared on its first words.
- F14 · Threshold? (a) Three or more pages. (b) Any second page. (b) floods the repair lane on small sites. Pick (a). The first two carriers by slug keep the text and the rest are repaired, so the round converges.
- F15 · Headings a page-kind file mandates? The map must list them. If any exist they are exempt by kind, not by a word list.

**C7**
- F16 · Principle only, or also a crop of each tool at its point of use? A capped needle is small in the frame. (a) Principle only. (b) Replace the crop list "hand, foot and face" with "hand, foot, face and each tool where it meets a body or surface". Pick (b). It is one phrase and the judge cannot see the defect without it.
- F17 · Also steer generation prompts away from close-ups (C's angle)? That is a growing deny-list and removes photo variety. Pick no.
- F18 · Does the version change re-judge photos of existing networks? The record comment at `satellite-review-records.ts:43-45` says a rule change re-judges. Accept it on the next run only (5a), and measure the cost in the map.

## 5. Pitfalls

- P1 · C4 changes windows for networks already written, and verify then reports `ranked_list_window_mismatch` on shipped pages. Removed by confirming that a written page enters as `fixedWindow` (printed window read from its body, `ranked-window.ts:15`) before the leaf is cut.
- P2 · C2 lowers a page's dilutor count and a per-page link-count rule may then fire. Removed by reading how `dilutor_link_count` is derived (from the `dilutors[]` length, per `page-kind-thank_you.md:24`) and proving the fixture passes after removal.
- P3 · C6's repair rewrites headings page by page in parallel and creates new repeats. Removed by F14's keeper rule and by giving the repair brief the site's headings in use.
- P4 · C5's pool rewrite may be pinned by a plan drift lock or pool hash, which would refuse existing networks. Removed by checking `skills/arch-plan-satellite-network/scripts/network-plan.ts:1100` readers for a content pin before the leaf.
- P5 · C7 cannot be proven by text. A reworded rule that still passes the three photos repeats L1. Removed by the proof in section 6.
- P6 · C1's rule clears a deferral that marked real missing effort. Removed by F2: only a clean completion of the same units counts.
- P7 · Every leaf's test pins the one new case again (L1). Removed by stating each acceptance as the rule over the set: all planned pages, any page count at or above three, any unreadable config path.
- P8 · The three installed-copy line numbers in the reports are older than current source. Leaves must cite current lines from this map, not the reports.

## 6. External operations needing a charting proof

- E1 · Paid vision judgment under the reworded photo rule (C7). Proof: the judge fails the three rejected photos from MDConsultingNY/maintenance-bar, or equivalent recorded images. This is the signposts watchpoint and may become a late need.
- E2 · Claude Code hook payloads after `TaskStop` (C1). Proof: a recorded stop payload showing what `background_tasks` holds for a stopped worker's shell. Needed only if F1 goes to (b).
- E3 · `framework:update` over a consumer local edit (C4, #1002 close). Proof: `admin-factory-update --check` on a fixture carrying each local diff reports the release as covering it.
- E4 · None for C2, C3, C5, C6. They run bun scripts on synthetic fixtures.
