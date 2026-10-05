# Slot C: K3 protected text (blind round)

Read 2026-10-05 at main `852bf22ef`. Paths are under `.claude/` unless they start with `forks/` or `slots/`. `S/` is `.claude/skills/`, `T/` is `.claude/hooks/tests/`.

Method. A script listed 211 code files that name a framework markdown path and call a file read. Four readers opened all 211 and reported each dependency with file:line. I re-opened about 40 of the cited places and all matched. Counts below are from that pass and are approximate to within a few rows.

## 1. Inventory

### Counts
- N1 Code files under `.claude/`: 1,272. Mention `.md`: 402. Candidates: 211.
- N2 Candidates that really read framework markdown: 97. Path-only or indirect: 14. Not readers: 100.
- N3 Dependency rows in those files: about 210.
- N4 Readers the candidate script missed: at least 20. Examples: three Python verifiers in `S/test-audit-backlink-portfolio/scripts/` (`kit-smoke-check.py`, `verify-toxicity-and-spam-signals-kits.py`, `verify-validation-fixtures.py`), `S/design-create-components/scripts/verify-stem-sampling.ts:60-92`, `hooks/infrastructure/subroutine-registry.ts:168-187`, `T/pack-registry.test.ts:543-550`. So a grep inventory alone undercounts.
- N5 Rows that do not fail when their text is removed or reworded: about 30 (items 4 and 5).

### Patterns

| Code | Pattern | Rows (about) | One example |
|---|---|---|---|
| P1 | Exact string in prose | 60 | `T/page-assembly-fidelity-carrier.test.ts:61` |
| P2 | Regex over prose | 12 | `hooks/infrastructure/browser-default-chain.ts:33` (`**Entrypoint (both runtimes):**`) |
| P3 | Heading or section slice | 10 | `hooks/infrastructure/pack-registry.ts:313` (`## Canonical Operations`, needs a following `## `) |
| P4 | Table parser | 8 | `S/design-create-components/scripts/verify-ecommerce-coverage.ts:116-126` |
| P5 | Frontmatter keys | 55 | `hooks/infrastructure/skill-registry.ts:105-125` |
| P6 | Hash or byte pin | 5 | `workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:75-78` |
| P7 | Explicit marker (HTML comment, inject line, `# version:` line, fenced block) | 12 | `S/_shared/scripts/context-build.ts:316-336` (10 inject lines, `--page 1..10`) |
| P8 | Must-be-absent token | 15 | `workflow/scripts/contracts-verify.ts:562-587` |
| P9 | File path or file exists | 12 | `S/write-satellite-publish-cadence/scripts/verify-shape.ts:13-41` (19 required files) |
| P10 | Size, count, or executed doc | 12 | `T/slot-render-fit.test.ts:52`, `S/dev-build-emdash/test/route-fidelity.test.ts:223` |
| P11 | Indirect: parses model output whose template is in a skill | 12 | `hooks/validation/validate-section-contract.ts:48-49` reads `## Sections`, template at `S/arch-create-wireframe/kit/wireframe-template.md:11` |
| P12 | Meaning depends on nearby words | 3 | `hooks/infrastructure/default-browser-policy.ts:30-31` (negation words), `workspaces/seo/satellite-network/test/satellite-ledger-instructions.test.ts:27` (same-line exemption), `hooks/scripts/scan-skill-shape.ts:155,607` (lane sentence next to a verb) |
| P13 | Error string that names a doc heading | 3 | `S/dev-build-astro/scripts/verify-sitemap.js:71` |

### Script or reading
- F1 A script finds: P1, P2 and P7 when the literal sits in the code as written (extract string and regex literals from the reader, test each against the target file). P5 as a whole (compare the frontmatter block). P6 (recompute the hash). P8 and P9 (run the scan, diff the file list).
- F2 Only reading finds:
  - Literals built at run time. `S/write-satellite-content/test/batch-sentinel-instruction.test.ts:18` joins the sentinel from parts. `S/dev-cf-pages-deploy/test/deploy-core.test.ts:341-343` takes its strings from an imported `HALT_CODES` array.
  - Table shape rules. `verify-local-business-coverage.ts:141` compares one cell with `===`.
  - Tests that copy the skills tree to a temp folder and read it through a registry, so no markdown path is near the assert (`T/handoff-resolver.test.ts`, `T/hook-state.test.ts:966-979`).
  - P10, P11 and P12. No string links the reader to the text.
  - Whether a row fails loudly. That depends on what the caller does with an empty result.
- F3 Share: about half the rows are script-findable. The rows that are not are the dangerous ones.

## 2. Building the list per skill

Options:
- O1 Script only. Misses F2.
- O2 Agent only. Slow, and a reader misses literals a script finds for free.
- O3 Both, then a scripted proof per row.

Recommended: O3.
- B1 Script pass. Harvest literals per F1. Add fixed rule rows for every skill: frontmatter block, inject lines, fenced code blocks, `<!-- ... -->` markers, files under `kit/templates/` and `kit/prompt-templates/`.
- B2 Agent pass. A non-rewriter agent reads the readers of that skill for F2. It is the same agent and the same pass as the K4 scan, two or three skills ahead.
- B3 Proof pass, by script. For each row: remove the span in a scratch copy, run the row's reader command, record the result. A failure proves the row is real and loud. No failure marks the row silent, and it goes to item 4 or 5. This is the same red-green idea K4 already uses.

What a row holds:
- skill file
- locator kind and value: literal, regex, section under a heading, block after a marker, frontmatter, whole file, path, or count
- expected value at the base commit: occurrence count, or sha256 of the span
- reader file:line and the command that runs it
- pattern code and reason
- failure mode from B3: loud, silent or vacuous
- line number as a hint only, never as the identity

One register for the chart, one section per skill (`slots/map-merged.md:80-91`).

Pitfalls:
- G1 The script lists a literal that occurs in the file by chance (`vendors`, `purposes` at `S/dev-build-astro/test/offer-privacy/run-fixtures.ts:32-41`). Cost: a word stays that could have changed. It is safe, so accept it.
- G2 The agent misses a reader. Removed by item 3 E4, which does not depend on the list.
- G3 The list goes stale between scan and rewrite. Removed by resolving every locator again at the base commit before the rewrite starts.

## 3. Enforcing it

Options:
- O1 Compare line ranges. Fails as soon as a line moves.
- O2 Resolve each locator at base and at head and compare the result.
- O3 Run the readers.

Recommended: O2 and O3 together. Neither uses line numbers.
- E1 Literal and regex rows: the match count in the file at head equals the count at base. Equal, not "at least one", because `T/strategy-output-relocation.test.ts:268-269` needs exactly 9 rows and `S/write-satellite-publish-cadence/scripts/verify-prompts.ts:50-62` needs exactly one mention.
- E2 Span rows: the script extracts the span by its structure and compares sha256 at base and head. Structures: the frontmatter block, the table after a marker comment, the section under a heading up to the next heading of the same level, the ordered list of fenced blocks, the list of inject lines, the whole file.
- E3 Path rows: `git diff --name-status` shows no rename or delete of a listed file.
- E4 Reader snapshot. One script dumps what the readers parse: the skill registry, subroutine registry, catalog rows and all findings from `scan-skill-shape`, the slug set from `render-ready-core.ts:56-77`, the required IDs from the two coverage verifiers, the ops from `pack-registry.ts:313`, the default-browser-policy findings, and each built context's section headings. It runs at base and at head. The two dumps must be equal, apart from sizes and hashes. This catches silent rows and P12 rows that a literal count cannot see.
- E5 The full test suite at head, compared by full output and not by exit code. `scan-skill-shape.ts:142-153` and `contracts-verify.ts:1073-1076` print report-only findings with exit 0.

One rule removes the largest class: the whole frontmatter block is byte-stable in rewrite commits. That covers all 55 P5 rows with one hash. It fits scope lock 3a (parsed text is byte-stable) and extends the `description:` lock.

Pitfalls:
- H1 The rewrite moves a protected sentence to another file. E1 fails, which is correct. A move is a fix commit with the reader updated.
- H2 Context rules (P12). The words stay but a line break separates them. Removed by E4.
- H3 A new sentence trips a reader. `S/test-verify/scripts/verify-spec-contracts.ts:154-162` counts every backticked `artifact-...` word as a declared kind. `T/skill-effort-pins.test.ts:71-88` takes the first line starting `model:` anywhere in the file. Both are loud, so E5 catches them.

## 4. Silent readers

Found, in rewritten skill markdown or its output:

| Code | Reader | What goes quiet |
|---|---|---|
| Q1 | `S/test-content-quality/scripts/render-ready-core.ts:56-77` | Marker `**Classification rules:**` at `S/arch-create-ia/SKILL.md:302` gone, or a row reworded: empty or smaller slug set, false violations in production |
| Q2 | `S/design-create-components/scripts/verify-local-business-coverage.ts:141,151-154` | Cell reworded: required set empty, gate passes |
| Q3 | `S/_shared/scripts/check-batch-reads.ts:39-51` | No `batch.reads`: preflight exits 0 |
| Q4 | `S/_shared/scripts/context-build.ts:69-72` | Frontmatter not at byte 0: `{}`, context built without kit, libraries, routes |
| Q5 | `hooks/infrastructure/skill-registry.ts:297-306` | Bad frontmatter: skill dropped from the registry |
| Q6 | `hooks/infrastructure/subroutine-registry.ts:169-175` | No subroutine frontmatter: null, falls back to the skill manifest |
| Q7 | `hooks/scripts/scan-skill-shape.ts:359-360` | No `## Subroutines` heading: catalog checks report-only |
| Q8 | `hooks/scripts/scan-skill-shape.ts:594-595` | Verb reworded (not Run, Invoke, Delegate, Dispatch, Spawn): the lane-sentence check skips the line |
| Q9 | `hooks/validation/validate-tool-budget.ts:180-187` | Unreadable skill: default budget |
| Q10 | `workflow/scripts/lib/satellite-replay-consumer.ts:87-89` | Inject line changed: replay keeps pointing at the source tree |
| Q11 | `S/admin-satellite-network-decommission/scripts/teardown-core.ts:485-490` | `{{token}}` gone from the template: README written without that data |
| Q12 | `hooks/infrastructure/pack-registry.ts:313-316` | No `## Canonical Operations`, or it becomes the last section: empty list. Loud only through the parity test at `T/pack-registry.test.ts:543-546` |
| Q13 | `S/_shared/libraries/meta-slice/meta-mapping.js:63-68` | P11. Header columns in `S/test-audit-technical-seo/kit/planning-meta-mapping-template.md:35` reworded: zero records, and the tests build their own copy of the format |
| Q14 | `S/dev-build-astro/scripts/extract-template-family.ts:134-140` and `verify-metadata-boundary.js:62-63` | P11. Writer headings renamed: metadata not cut, contamination check passes |
| Q15 | `T/validate-handoff-schema.test.ts:2218-2224` | Prose no longer names a `_shared` script path: owner lost, key check skipped |

Options:
- O1 Fix every silent reader to fail loudly before the rewrite.
- O2 Protect the markers only.
- O3 Protect all markers now. Fix loudly, as code leaves before the rewrite, only the readers where an empty result lets a gate pass or changes production output.

Recommended: O3.
- J1 Code leaves, each with a failing test first: Q1, Q3, Q8. Q2 already has its own leaf from K4.
- J2 Protected and covered by E2 and E4, no code change in this chart: Q4 to Q7, Q9 to Q15. The frontmatter rule covers Q4, Q5, Q6 and Q9. Kit templates are byte-stable by scope lock 3a, which covers Q11, Q13 and Q14.
- J3 Why not O1: 15 code changes before any rewrite, most on paths the frontmatter rule already closes.
- J4 Why not O2: Q1, Q3 and Q8 guard live work. A marker lost in any later edit, outside this chart, disables them again with no signal.

Pitfall: a fix-loud change can break a consumer project that already lacks the marker. Removed by the failing-test-first rule and by running the leaf's check against the current tree before merge.

## 5. Prose-anchored tests that go vacuous

Real examples beyond `S/test-verify/test/spec-contracts.test.ts:40-46`:
- V1 `S/test-verify/test/spec-contracts.test.ts:103-106`. Replaces `must hard-fail` and expects no failures. Same fault as `:40-46`. The file's other 11 mutations expect failures and are loud.
- V2 `T/orchestrator-wrapper.test.ts:194-205`. Slices `S/design-create-design-system/SKILL.md` between `- key: output_path` and `- key: business_name` and asserts the slice has no `path_class`. A missing anchor gives an empty slice and a pass.
- V3 `workflow/scripts/test-satellite-network-blueprint.ts:609`. Requires `satellite-help` in a file whose frontmatter name already holds it. It cannot fail.
- V4 `T/analytics-config-contracts.test.ts:231-232` and `T/page-assembly-fidelity-carrier.test.ts:19-22`. A missing end anchor widens the slice to the end of the file.
- V5 `S/test-verify/scripts/verify-spec-contracts.ts:142`. The emitter regex matches nothing today, because `S/dev-build-astro/scripts/verify-h1-meta-content.js:27,30` writes the codes with no closing backtick. The cross-check is dead now, before any rewrite.
- V6 `S/write-satellite-publish-cadence/test/run-fixture.ts:105` calls `regenerate()` first, and `scripts/regenerate-fixture.ts:46,310-320` rewrites the canned files from the current templates. So this "pin" never fails. Four of the five tracked canned files already do not match the current template hashes. The real pin on those five templates is `workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:75-78` and `workflow/scripts/run-satellite-update-replay.ts:1545-1551`.

Options:
- O1 Protect the sentence.
- O2 Change the test so it fails when its anchor is missing.
- O3 Both, in order.

Recommended: O3.
- W1 Now: each anchor is a register row (E1 for literals, E2 for slices). Rewrite commits cannot touch tests (K4), so this is the only guard during the rewrite.
- W2 Then: one code leaf adds an anchor assert before each mutation or slice (`expect(text).toContain(anchor)`, both slice ends found). Proof per K4: the new test fails on text with the anchor removed.
- W3 V3, V5 and V6 are wrong today. They go to that leaf as their own rows, not to the rewrite.

Pitfall: O1 alone freezes a sentence for good, for a test that only wants to show wording is free. `spec-contracts.test.ts:40-46` exists to prove the sentence may be reworded. After W2 the row is dropped and the sentence can be rewritten.

## 6. Missed

- M1 Two tests fail because the rewrite succeeds. `T/slot-render-fit.test.ts:52` needs the real write-batch context to cross the slot limit. `T/batch-size-fit.test.ts:192,332-336` needs each batch to span 2 pages and the repair to split 3 then 2. A shorter write-batch can flip both. Rewrite commits cannot change tests. So a code leaf before the rewrite must move these tests to a fixed-size fixture.
- M2 Counts. 93 skills (`T/skill-effort-pins.test.ts:141`). 88 subroutine entries (`T/parallel-execution-mandate.test.ts:495`). 6 bash blocks in `S/dev-build-emdash/subroutines/convert.md` (`route-fidelity.test.ts:223`). 10 inject lines per worker. Merging, splitting or renaming files is not a rewrite edit.
- M3 Executed docs. `route-fidelity.test.ts:222-249` and `T/context7-connector.test.ts:99-126` run the bash blocks from the markdown. Fenced code is byte-stable (E2).
- M4 Line length. No injected line may pass 27,871 characters (`S/_shared/scripts/context-pages.ts:7`, `T/context-paging-walk.test.ts:334`). Do not join lines to save characters.
- M5 Generated files. `S/meta-batch-slot-1..10/SKILL.md` must equal the output of `S/_shared/scripts/make-batch-slots.sh` (`T/skill-effort-pins.test.ts:202-235`). Rewrite the generator's source in a code leaf, or leave the files out of scope.
- M6 Description length. `S/write-satellite-publish-cadence/scripts/verify-shape.ts:83-84` needs 40 to 80 words. The `description:` lock already covers it.
- M7 Dead pointers today. `S/dev-build-astro/scripts/lib/architecture/css-checks.js:158,364` names two headings that do not exist in `S/dev-build-astro/libraries/tailwind-integration.md` (grep finds neither). It is a stale-fact row for K4.
- M8 Must-be-absent checks (P8) pass after any shortening. They need no protection. E5 catches a reintroduced token.

## Result

- R1 Inventory: about 210 dependency rows in 97 reader files, 13 patterns, and at least 20 more readers that the grep missed. About half are script-findable.
- R2 List: script harvest plus the K4 scan agent, then a remove-and-run proof per row that sorts loud from silent.
- R3 Enforcement: locators resolved at base and head (count or hash), frontmatter and fenced code byte-stable as whole blocks, plus a reader snapshot diff. No line numbers.
- R4 Three small code leaves must land before the rewrite: fix Q1, Q3 and Q8 to fail loudly, add anchor asserts to the vacuous tests, and move the two size tests in M1 off the real write-batch text. M1 is the one that blocks: without it a correct rewrite of write-batch turns the suite red and the rewrite commit is not allowed to fix it.
