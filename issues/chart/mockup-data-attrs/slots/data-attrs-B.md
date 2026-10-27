# Q1: Attribute forms that count as references

## 1. Pick, reason and cost

**D1. Match complete, explicitly supported attribute names.** For this fix, recognize quoted `src`, `href`, `poster`, `action` and `srcset`, case-insensitively, retaining existing spacing and srcset candidate handling. Exclude `data-src`, `data-href`, `data-poster`, `data-action`, `data-srcset` and other prefixed names from those matches. Attribute values used as JS hooks must remain unchanged during import as well as dependency collection.

Keep `navigationReference` authoritative after matching: anchor/area/base hrefs, page-relation link hrefs and form actions remain navigation. Recognizing an attribute does not make its value a file dependency. Keep the existing non-local filtering, recursive traversal and missing/outside refusals.

For the existing regex approach, a positive attribute separator such as `[\t\n\f\r ]` before the supported name is narrower and clearer than a blacklist of preceding characters. Preserve the separator in the replacement prefix and apply the same rule to both scalar attributes and srcset. This fixes name suffixes without introducing a parser or changing serialization. It does not establish full HTML lexical correctness inside comments, scripts or quoted attribute values.

Cost: small matching changes, but removing accidental suffix matches also removes accidental coverage of names such as `imagesrcset` and `xlink:href`. Those forms need an explicit decision rather than being retained by substring matching. Unquoted values and additional URL attributes are outside this pick.

**D2. Apply the same boundary correction to `localAssetRefs` in `stage-publish-set.ts`.** Both its scalar and srcset expressions have the defect. This helper scans the gallery during staging and review checking, and is also used by recording scripts. Preserve its existing staging/filtering behavior. For the exact reported missing `consent-settings` in a variant, fixing the shared scanner removes the refusal. Fixing both scanners is necessary for the broader outcome that data hooks are not treated as publish dependencies.

## 2. Rejected options

- **O1. Patch only the scalar expression.** Leaves `data-srcset` falsely collected and rewritten.
- **O2. Use `\b` as the attribute boundary.** A hyphen permits a word boundary, so `data-src` still matches.
- **O3. Treat `(?<![\w-])` as complete-name matching.** It fixes the reported hyphenated hooks, but still matches suffixes after punctuation such as `custom:src` and `custom.src`. It is a partial boundary rule, not D1's contract.
- **O4. Replace the scanners with an HTML parser or consolidate their policies.** Adds parsing/serialization work or changes gallery behavior beyond the reported defect. The existing shared mapper already keeps collection and import rewriting together.
- **O5. Ignore missing references or filter by file extension.** Hides real asset failures and leaves hook rewriting possible. Existing filesystem checks should continue to reject genuine missing resources.

## 3. Evidence

All evidence below was read on **2026-10-26**. No tests, model runs or live workflows were run.

- **E1 — operator.** `INTAKE.md`, `Source: Tamdoma/tamdoma-framework#395`: the reported failing value occurs on a button's `data-action`. The reporter records a successful local workaround, but that is supplied evidence, not a run performed by this slot.
- **E2 — better-than-training.** `.claude/skills/_shared/scripts/mockup-dependencies.ts:53,56`: both HTML regexes lack a left boundary. `navigationReference` at `:22` applies element/relation policy. `references` at `:63` uses the same mapper for collection.
- **E3 — better-than-training.** `.claude/workflow/scripts/lib/mockup-import.ts:49,56`: collection and root-absolute URL rewriting both use the shared scanner. Correcting it protects hook bytes in imported snapshots too.
- **E4 — better-than-training.** `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts:40,42,43,115`: separate `localAssetRefs` scanner, same two suffix defects, selected for gallery `index.html`. It can stage an unrelated existing local file named by a hook, although it silently skips a nonexistent relative target. `check-review-evidence.ts:127` uses it again for gallery-only classification.
- **E5 — better-than-training.** Shared scanner consumers are `active-set.ts:170`, `select-mockup.ts:405`, `check-review-evidence.ts:157`, `check-refine-freshness.ts:102` and `stage-publish-set.ts:117`. They inherit the shared fix without their own matching changes.
- **E6 — better-than-training.** `integrations/lens/shared.ts:623,743,775`: upload validation iterates parsed attributes and checks complete names against explicit lists. No matching boundary fix is needed there. Its list explicitly distinguishes `srcset` and `imagesrcset`.
- **E7 — better-than-training.** `.claude/workflow/scripts/record-mockup-bundle.ts:582` and `record-mockup-video.ts:919`: recording media validators also use suffix-prone regexes, but filter values by media extension. They do not cause the reported extensionless button-hook publish refusal. The video validator explicitly includes `data-src`, and `assertVideoMarkup` at `:792` requires it for background video. These have a different contract and should not receive a blanket exclusion as incidental cleanup.

## 4. Pitfalls and what removes them

- **R1. Collection changes while import rewrites still alter hooks.** Correct the existing shared `mapMockupReferences` expressions, which already serve both paths (E2–E3).
- **R2. Gallery hooks still influence staged files or review classification.** Correct both `localAssetRefs` expressions too (E4).
- **R3. Genuine resource failures become accepted.** Preserve downstream missing/outside checks and navigation classification. Change attribute-name recognition only (E2).
- **R4. Lazy video assets lose their only dependency reference.** Blanket data-attribute exclusion exposes an existing reliance on `data-src` (E7). An explicit resource contract is needed if these assets must be collected or imported. Do not assume every data attribute is a resource, or assume excluding it cannot affect delivered media.
- **R5. “Complete names” is presented as full HTML parsing.** Bound the claim to attribute-name suffixes. A separator regex does not distinguish markup from embedded strings or comments.

## 5. Questions the fork does not ask

**Q2. Must dependency collection and import retain assets referenced only by the framework's required background-video `data-src`?** E7 establishes that this is a deliberate resource binding elsewhere. My pick excludes arbitrary data hooks, but that does not settle an explicit lazy-resource exception or another authoritative way to include those files.

**Q3. Should previously accidental resource coverage, particularly `imagesrcset` and SVG `xlink:href`, be preserved explicitly?** Exact-name matching removes it. Keep any required names explicit and classified by role rather than permitting suffix matches.
