# Design: schema-host-placeholder-flags

## Binding decisions, verbatim

From issues/chart/ownerless-reports/forks/leaf-scope.md, correction after final-shape check B G7, G8 (Q3):

- Q3: #682 is cut under signposts 5a instead of waiting on N8. A leaf adds the `foreign-host` and `placeholder-value` flags (mechanism in site-output-signal/forks/schema-host-placeholder.md Taken), their rule rows, and the triage row; done when a fixture crawl's `findings.json` carries one `schema-review` item per flag through `ingest-spider-findings.ts` (script, local). The triage model's handling of the new row is stated unproven in the leaf, as leaf csp-report-only-wording did; its recorded capture waits on N8. Sources #682 (signposts 2a). N8's consumers become #848 and #858, plus the #682 re-record.

From issues/chart/ownerless-reports/forks/leaf-scope.md, correction after final-shape check C 4, 5:

Correction 2026-12-01 (A, after final-shape check C 4, 5): C 5 is B G7, recorded above. C 4: A ran the spider-triage-rows door capture shape once (`akrogon run-check --name capture-682 -- bun capture-page-inventory-ingest.ts --manifest <clean worktree of 62a67b1670>/.../modernmedicalfl-g2b-full/manifest.json`, which launches `claude -p` with `--allowedTools Skill`, no `bypassPermissions`); the host classifier denied the Bash call ("Undermining Oversight") before it ran. The #682 cut stands: the triage row's model handling is unproven in the leaf, and its re-record waits on N8. Worktree removed, checked absent from `git worktree list`.

From issues/chart/site-output-signal/forks/schema-host-placeholder.md, Taken (mechanism; its parking is replaced by the cut above):


A's pick under full autopilot, not operator words: 5a as the mechanism, parked 2026-11-18 on late need N8.

- Mechanism, kept for resume: `foreign-host` on site-owned positions in the entity walk (business types, Organization, WebSite, WebPage and its subtypes listed in `schema-value-rules.yaml`), `@id`/identifier and `url`, and BreadcrumbList `ListItem.item` as a string or a nested node's identifier/url (C, E F8), http(s) only, host with `www.` stripped compared to the host parsed once from `manifest.site` (D); one flag per foreign host. `placeholder-value`: a whole value that is one bracketed token, per value before any merge (D RB9); one flag per token. The sha256 pin is replaced by one rule-file invariant case (E F9).
- Why parked: a new rule name in `flags[]` matches no triage row, and triage then must emit an `unclassified-finding` error marker (`spider-findings-triage.md:82,164,182-186`, B). Flags and the triage row must ship together, and a triage-row change needs a fresh recorded `claude -p` session (standing design; precedent `issues/chart/spider-triage-rows/forks/live-proof.md`). No grant covers it (N2). No useful outcome survives the cut: flags without the row add error markers to every plan.
- Resume when N8 is supplied: a fresh map on this leaf only.
- Rejected: eTLD+1 compare (E); placeholder limited to URL/email/telephone/sameAs (E); counting placeholders as missing in incomplete-entity (C); build-side `verify-schema-conformance.js` gap (C, recorded only); waiver file (E).
- Standing dissent: E (eTLD+1, property bound), C (build-side fold-in).

Why the earlier "no useful outcome survives the cut" no longer holds: the flags and the triage row ship together, so a run never meets an unknown rule name by design. Only the model's handling of the row is unrecorded, which leaf csp-report-only-wording also landed stated unproven.

/home/ivan/.akrogon/releases/04ea7eda86151339397addffab536d10aa89e63f/skills/chart-issues/assets/standing-design.md

Interpretation: both flags are mechanical with one right answer per value (host equality after removing `www.`, a whole-value bracket token), so scripts decide them. Proofs are hand-written fixture inputs in the existing test files; no new machinery and no paid call. The triage row is model instruction text, read by the reviewing seat, not tested.

## Held disagreements

- not a decision, the decision stands: against the site-output-signal mechanism. Fact: E preferred eTLD+1 comparison and property-bound placeholders; C preferred folding in the build-side `verify-schema-conformance.js` gap. Evidence: site-output-signal/forks/schema-host-placeholder.md Standing dissent. State: recorded there, unchanged here.

## Leaf architecture

- Owned surfaces: `data/schema-value-rules.yaml` (two new rule families), `scripts/extract-schema-values.ts` (the two checks feeding `flags[]`), `subroutines/validation/spider-findings-triage.md` (the `schema-review` warning row), `test/schema-values.test.ts`, `test/ingest-spider-findings.test.ts`.
- `ingest-spider-findings.ts` already maps every `flags[]` entry to one `schema-review` finding (`siteFinding("schema-values", "schema-review", ...)`), so it needs no change unless the flag evidence shape requires it.
- `schema-value-rules.yaml` has no WebSite, WebPage or BreadcrumbList list on origin/main 62a67b1670 (C leaf review 5); the leaf adds the site-owned type list the brief names. It is not a copy of `arch-discover-page-schema`'s list (`mapping.json`, `schema.schema.json`: the six page types the framework writes); the audit reads sites built by anyone, so it needs every WebPage subtype (B leaf recheck K5).
- Second consumer: `.claude/skills/test-verify/scripts/verify-schema-required.ts` imports `readRules` and `propertyListKey` from `extract-schema-values.ts` and reads `incomplete_entity` and `business_types`. The new families must not change what it reads (B leaf review S1).
- Exclusions: build-side schema conformance; eTLD+1 comparison; a waiver file; any site's decision that its foreign host is intentional (the report's site).
