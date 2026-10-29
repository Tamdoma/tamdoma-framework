# Checker rule fixes

## Question

Q1 (#448). How does "Label: text" prose stop reading as a URL scheme, and how is the second regex copy handled?

Q2 (#449). Where does a link-only paragraph ("[A](/a/) · [B](/b/)" stored as `links: Link[]`) get its coverage, without masking dropped prose?

Q3 (#452). Which side moves when the gate and the build rules disagree on `<p set:html={mdInline(...)}>`?

Q4 (#453). How far does the check 12 fix go: lookup only, or lookup plus tag reading and `class:list`, and is the `src/components/` prefix accepted?

Q5 (#455). Where is a prop's object shape judged when a composition binds it by ref?

Q6 (#458). How is the analytics sink kept out of the page census, and where does its path come from?

Q7. How are the six outcomes split into leaves?

### Carries

- Operator grouping, 2026-10-28 (INTAKE operator source).
- Standing design: writer and checker share one rule definition; a kept second copy says why and has an agreement test; a bug fix shows its test failing before and passing after.

## Findings

[map-merged.md](../slots/map-merged.md) E1-E7 and D1-D6; maps map-A.md, map-B.md, map-C.md; rebuttals map-rebuttal-B.md, map-rebuttal-C.md. Rebuttal corrections adopted: B's #452/#453/#458 probes were exported-function runs, not CLI runs (B F1); C's #449 evidence was an inventory probe plus code reading (C); `hooks:selftest` excludes backlink-audit-spine only (B F7); #455 is one shared `propsMisfit` used at two stages, the later stage already discarding and re-judging, so D5 is stage gating, not deduplication, and extraction needs no change (C E4, B F3). C's T1 probe: stopping the `assignContainers` overwrite makes heading refs miss link units and report them unbound, so D2 O1 also needs transitive claim expansion in binding-resolution.

## Taken

A's picks under autopilot, 2026-10-28. No standing consultant dissent; B and C final positions match each pick.

- Q1: one scheme rule `^[a-z][a-z0-9+.-]*:\S` (case-insensitive) exported from candidate-binding.js; check-extracted-entries.js imports it and deletes `EXTERNAL_SCHEME_RE` (A,B,C). href, action and media props stay always-checked; `javascript:`, `data:` and unsupported real scheme tokens (e.g. `ftp:files`) stay rejected. Reason: removes the copy that let #288's fix miss the library. Rejected: patching the library regex only (two copies remain).
- Q2: inventory untouched. check-extracted-entries.js coverage certifies a paragraph when it holds at least one markdown link, every link pair parsed from its own text has a certified link unit (label and href), and the text outside the links is separators and whitespace only (B,C; A's rule shape). Placement within synthesize or auditCoverage is the plan's. Order and multiplicity of the extracted records are not claimed (B F4). Reason: fixes the false report with no change to claim semantics. Rejected: stopping the `assignContainers` overwrite (C's T1 probe: new unbound-unit reports on heading refs unless claim expansion also changes in the shared library); a join-pass variant comparing label sequences (guesses value order).
- Q3: check 8 matches `md(` only; `fail-nested-mdinline` flips to a pass case; a `<p set:html={md(...)}>` fail case stays in the same self-test; header comment and message drop mdInline; content-rendering-helpers.md hard rule 1 names `md()` or `mdInline()` per rule 4 (A,B,C; rule 1 wording from B). Reason: `marked.parseInline` emits no `<p>`, and four docs already prescribe the form. Rejected: changing the build rules and rewriting consumer components.
- Q4: check 12 finds its map entry through `findComponentMapEntryForFile`, which also accepts a declared path with a leading `src/components/` prefix (path match first, basename only for bare declarations); the opening tag is read whole, ignoring `>` inside quotes and `{...}`; class strings in `class:list` count like `class=` (A,B,C; prefix acceptance B,C, A switched). Reason: all three modes block the reporter's components, and the prefix names the file unambiguously; refusing it silently is the current bug. Check 13 keeps passing because it shares the helper. Rejected: lookup only (two reported modes stay); a real Astro parser (cost without need); refusing the prefix (C: only acceptable as a loud map error, which is new surface).
- Q5: `propsMisfit` shape judgments (object shape, array `itemFields`, scalar `tsType`) apply only to literal bindings in `checkBinding`; ref bindings keep membership, resolution, dangling, claims and shown checks; the extraction stage, which already judges real values, is unchanged (A,B,C; itemFields twin C). Reason: a ref carries provenance, not the projected value, so the earlier stage cannot judge shape. Rejected: a per-field binding form or object projector (new contract surface); a non-counting warning (residue stays).
- Q6: `extractDataFiles` skips exactly `src/data/analytics.public.json` (project-relative, not basename) with a reason naming the analytics contract, listed in `skippedFiles`; an unmapped real page JSON still halts `PAIRING_UNMATCHED_FILE`; an agreement test reads the sink `const` from arch-create-analytics-config config-schema.yaml (B,C; A switched). Reason: deterministic census, no cross-skill runtime read; built consumer sites keep the committed path. Rejected: reading the schema at runtime (A's map); census of page-map-named files only (drops the halt for unmapped page data); `*.public.json` pattern (one user).
- Q7: four parallel leaves by checker file, one issue holding all six sources, no blocked-by (A,B,C): binding-checks (#448, #455), link-paragraph-coverage (#449), architecture-gate (#452, #453), analytics-sink-skip (#458). Reason: candidate-binding.js is touched by one leaf only, and two fewer lifecycle cycles than one leaf per issue. Rejected: six leaves (B's map, withdrawn).

### Correction after leaf review (A, 2026-10-28, from slots/leaf-review-B.md F8-F14 and leaf-review-C.md)

- Q2 pair association (B F10; record identity B F15, C): a parsed link pair certifies only when its label and href sit together in one extracted record, identified by the record prefix of each leaf's collected `path` (e.g. `items[3].links[1]`), not by `group`, which repeats across nested arrays; or in one embedded markdown pair. Crossed records stay uncovered, including across nested records (`slides[0].links[0] = {Alpha, /b/}`, `slides[1].links[0] = {Beta, /a/}`). The path exists in `synthesize`, so the rule sits there. The existing link pass is unchanged.
- Q2 separators (B F11; scope B F16): for this link-record route, text outside the links may hold only whitespace and `·` `•` `|` `/` `,` `;` `-` `–` `—`; any other symbol keeps the route from certifying. Direct and joint coverage are unchanged, so a paragraph whose full text is in a value still passes.
- Q4 `class:list` (B F12, C; true entries B F17): array entries that certify are string literals, template literals, bare identifiers resolved as `class={id}` is (frontmatter assignment for map parity, `contentAreaClasses*` for legacy), and object entries whose value is the literal `true`; object entries with any other value and `cond && x` expressions do not certify. The prefix strip lives in `findComponentMapEntryForFile`; `scan-helpers.js` is unchanged (C).
- Q5 scope restated (C): scalar `tsType` is in the literal-only gate and gets its own criterion cases.
- Q6 scope (B F14, C): the analytics rule matches only the exact path in the census tree; a same-named file elsewhere in the tree still needs a page-map entry. Runner fixtures prove status, halt code and skipped count; a direct bun test proves reason, named file and schema agreement.
- Red-first scope (B F8, C): only repaired false reports are shown red on the base; preserved negatives and already-passing forms stay green.
- Final-shape check (slots/final-check-B.md F15-F17, final-check-C.md 1-2): adopted as the record-identity, separator-scope and true-entry wording above, and the architecture-gate red-first list narrowed; each is the checking peer's own proposed shape, so no further check.
