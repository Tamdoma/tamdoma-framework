# Review A: finding-remedy-records

Base: `5450d748cfe3` · Reviewed head: `5f58ce19dc` · Slot: A · Verdict: **fix**

Evidence read: `akrogon verify` receipt green on the tree (`ab497501eb`, tree-identical to reviewed head); `implementation/check-cheap-1794409784378-2470200.log` exit 0; `test:satellite-content` 837/837 per report (re-produced locally for verify-network.test.ts and finding-records.test.ts); base-vs-head `ITEM_KIND` map compared by extraction — all 53 kinds identical.

## Fixes

### F1 — `repair-page-procedure.md` carries a per-code list the criterion removes

The shared file's `## Item resolutions` section (10 bullets, ~40 named codes) is a per-code remedy list. Criterion 4: "The context a repair writer is given … holds the shared procedure text once and **no per-code remedy list**." The plan's own C4 mapping reads "no `Item resolutions`." A batch repair context now still presents every page code's instruction — the exact "list every code of its kind" the brief's Why deletes. It is also a second, diverging copy of the remedy fact the records own: three doc pins were retargeted onto it (`cross-site-copy-rule.test.ts` ×2, `dilutor-page-groups-docs.test.ts`), making the file the resolutions' owner while `FINDING_RECORDS` is the one the brief reads. Realistic source: any page repair dispatch — the writer is given the full list again; any future code addition must update both the record and this list or they drift. Hits criterion 4 plus the single-source purpose of the leaf. Repair: the section leaves the file (mechanics sections stay); the retargeted pins move to the records or to a delivery assertion.

### F2 — remedy texts are paraphrases, not the moved bullets the design locks

Design "The remedy texts are today's per-code bullets, moved. A bullet is rewritten only where it restates a value or names a document section that no longer exists." `FINDING_RECORDS` condenses every remedy to one sentence, dropping qualifiers wholesale. Concrete losses: `dilutor_choice_stale` drops "follow the unit's legacy rule when the idea has no `slugs`" — the legacy-slugs branch loses its only instruction; `chrome_copy_invalid`'s remedy replaces nine failure-mode bullets with one generic sentence, deleting "pick the closest valid route or drop it" / "must not invent a page" (route-in-`nav_routes`-not-in-sitemap mode), the below-1.12.0 `nav_routes` drop, and the `strapline` absent-unless-supported rule; `claim_bindings_missing` drops "dossier number" context; `evidence_slug_mismatch` drops nothing material but others do. Realistic source: the next real repair dispatch hitting one of those modes gets a weaker or wrong instruction where the deleted doc was specific. Hits design's literal-interface line and criterion 2's "the remedy of every finding" (the remedy is the moved bullet). Repair: move each code's share of its shared bullet verbatim, splitting only at code boundaries.

### F3 — `spec_path` frontmatter never names `remedies` in any of the five repair docs

Design: "the frontmatter line that describes `spec_path` names the remedies." Verified live: all five docs' `spec_path` descriptions are unchanged from base — `repair-{paragraphs,links,review}.md` say "the prep brief plus a refreshed update block", `repair-chrome.md` "site_id, editorial_identity, and section_roots with display titles", `repair-display.md` "site_id, editorial_identity, supplied_facts, proper_noun_allowlist and provider_context". No doc's frontmatter names `remedies`. Consequence: the doc surface claiming to describe the brief's fields omits the leaf's new field; a writer consulting frontmatter learns nothing of `remedies`. Hits the design's owned-surface line. Docs fix.

### F4 — two of six criterion-8 consumers never ran on this leaf

Plan W6 names six consumer proofs. The report shows four (fixture-network, renderer-expectations, render-satellite, satellite-content + cheap/typecheck). `test:recording-replay` and `bun test --isolate ./.claude/hooks/tests/fixture-weave-recorder.test.ts ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` have no recorded run — `akrogon verify` covers `checks: cheap` only, which excludes both. Criterion 8 requires the fixture's consumers to pass at the leaf's final commit, and `recording-meta.json` changed (503-line rewrite — a direct input of recorder/replay code). Hits criterion 8 / report-evidence materiality. Repair: run both through `akrogon run-check` at head and cite logs.

## Nits

### N1 — `ITEM_KIND` duplicates `FINDING_RECORDS` keys instead of deriving them

Design's literal record is `{ kind, remedy }` keyed by the code union with `ITEM_KIND` readers served from it. The leaf ships two parallel 53-entry maps (`FINDING_RECORDS` for remedies, `ITEM_KIND` for kinds) held together only by a key-parity test; `FindingRecord` drops `kind`. A future mistyped kind value compiles (type is `string`) and silently strands dispatch (`KIND_ORDER.find` → `undefined`, JSON drops `kind`). Deferred because today all values agree (verified) and tests pin key parity; a compile-enforced single map (e.g., kind inside `FindingRecord`, `ITEM_KIND` derived) would make the drift class impossible. Promotion evidence: any divergent kind slipping through review.

### N2 — `unknown check code: ` names nothing when the message carries no `UPPER:` prefix

`verify-network.ts` `addCheck` and the display loop throw `unknown check code: ` + `upper`; when a thrower's message has no uppercase prefix, `upper` is `''` and the error names the empty string instead of the offending message. Criterion 1 asks the stop to name the code. Deferred: every current thrower emits `CODE: detail` form, so no reachable path hits the blank-name today. Promotion: any new check error message without the prefix.

### N3 — `addCheck` hard-throws on unrecorded codes instead of the planned `UNMAPPABLE_FINDING` emit

Plan D5 said verify keeps the verbatim emit; the leaf throws, halting the whole run before other units' repair briefs write. Both satisfy "stops with an error naming that code"; the throw is earlier and noisier than planned. Deferred: same observable stop class for a case that must not dispatch anyway; promotion: an operator report that one new check error strangled a full run's other repairs.

## Confirmed

- C1: closed `EmittedCode` union; deleted-record tsc proof in `finding-records.test.ts` names the code; assemble strict-decode probe throws `WILD_NEW_CODE`; no catch-all.
- C2/C3: five unit shapes carry remedies (copied/synthesized/choice/chrome/display); schema accepts and is closed on entries; `validatePageBrief` runs on page and choice briefs post-attach.
- C5: base-vs-head `ITEM_KIND` extraction identical for all 53 codes; `KIND_ORDER` and display forced-kind untouched.
- C6: `claim_bindings_missing`/`generation_missing` have authored records; remedies reach briefs via `remediesFor` (generic coverage; no per-code pin — folded into F2's repair).
- C7/C8 partial: paid run green (2 sessions, USD 0.53, bound consumed correctly; run-1 pre-session failure correctly uncounted); 07-build re-rendered and consumers rerun except the two named in F4.
- `page_unreadable` stays verbatim-UNMAPPABLE; rebase conflict resolution kept both describes and restored the close braces (verified green).
- No `AREA.md` in diff; doc pointers (`subroutines/shared/repair-page-procedure.md`, `chrome.schema.json`, `cross-site-copy-rule.md`, `display-copy-rule.md`) verified to exist.
- Grant count lines consistent: 1/1 invocations, 2/3 sessions; artifacts `recording-meta.json` shows `source_revision 980bc52b98` (pre-reword tree — identical content).
