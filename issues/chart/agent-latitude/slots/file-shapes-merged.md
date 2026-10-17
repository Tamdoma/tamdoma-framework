# File shapes, merged notes (A, B, C), 2026-10-16

Sources: [A](file-shapes-A.md), [B](file-shapes-B.md), [C](file-shapes-C.md), all blind, at main 1f2201dea; A's Explore map of the pilot segment (Haiku, 2026-10-16). Tags name the slots whose notes hold the line. "Door" lines are A's checks made while merging.

## Agreed
### Q1 How a script reader checks a shared file
- One contract per machine-read file, owned by the writer's skill: the existing JSON Schema plus a parser that returns a typed value or throws a named error with the file path and the validation detail. Every script reader loads through it instead of `readJson<T>` or `JSON.parse(...) as T`; the writer runs the same parse before writing (A,B,C; C also rejects "writer validates, readers trust" because `finalize-network.ts` rewrites `dilutors.json` later).
- No reads declaration, no pairing check and no import scanner for a migrated file: "deleted, not satisfied" (C), "do not require a `reads:` entry merely to prove a call already exists" (B), importers found by search (A). Generating declarations from code is rejected (A,C; B "a scanner that proves imports by spelling").
- One link-plan schema: the two copies differ (A,C; B asks which differences are intentional before deduplicating).
- "Expected items, found none" is not a schema rule. The reader that needs items says so at its call site and fails when none come: A compares with the upstream count, B reconciles identities (planned pages against emitted units, "two copies of one slug must not cover two different pages"), C a `requireNonEmpty` query flag. A missing file or field can never become an empty no-op (A,B,C).
- The silent tolerances in the pilot go: `verify-network.ts:322-342` catches a missing or unreadable sitemap and skips root label checks (A,B); `finalize-network.ts:383` skips a site with zero evidence, `:387-388` treat a missing plan as null (A).
- A cast type shared across skills is not a check: `ProjectDeployConfig` (`contracts.ts:80`) is type-only and every reader casts (A door; C cites it only for one-owner discipline).
- Practitioners (A,B,C): Fowler "TolerantReader" (2011-05-09, read 2026-10-16), Alexis King "Parse, don't validate" (2019-11-05, read 2026-10-16) (A), Ian Robinson "Consumer-Driven Contracts" and Pact consumer guidance (read 2026-10-16) (B,C).

### Q2 Markdown or HTML read by an agent
- Prose an agent reads gets no schema, no heading or section rules; only "exists and not blank where expected", and the reading or reviewing agent judges meaning (A,B,C).
- Machine-read parts inside markdown keep strict parsing: frontmatter (`page-frontmatter.schema.json`), the body's assembly sentinel and link targets, embedded data (A,B,C).
- Classify by who parses, not by extension: `voc/research.md` is structured records already checked by its writer (`write-research-voc/scripts/check-voc-research.ts`, exit codes separate usable from honestly empty); keep that, add nothing at its 11 agent readers (B,C).

### Q3 Which files move first
- The pilot segment's script-read files first; the rest wait for the pilot result and move one workflow at a time, only where code reads them; no repo-wide sweep and no standing completeness rule (A,B,C).
- Any `dilutors.json` shape change is coordinated with satellite-deploy-truth; the pilot does not fix #184's audit (A,B,C).

## Differ
1. First files.
   - A: sitemap, link plan, dilutors and persona together, plus the silent tolerances; files already Ajv-parsed only lose duplicate copies.
   - B: sitemap first (owner `arch-differentiate-satellite-anatomy`, its `data/sitemap.schema.json` and `validateSitemap`, already called by `network-plan.ts:52,1022`; door confirmed), then persona, link plan and dilutors, then confirm the existing content contracts (briefs, evidence, chrome, weave manifest).
   - C: link plan and dilutors, then the weave manifest (one schema compiled in three places of one skill), with sitemap and persona later in the queue, after the pilot.
2. Extra and unknown fields.
   - A: loaders accept extra fields and check only fields a reader uses.
   - C: accept every shipped `schema_version` and normalize to the current type (`link-allocator.ts:54,85` already handles 0.1.0 and 0.2.0); tolerate unknown keys the reader does not use.
   - B: do not treat every extra field as harmless; the sitemap schema is closed today, keep it so at first and decide additive extension once in the contract.
3. What readers receive. C: queries only (for example `pagesForSite(plan, site, { requireNonEmpty })`), never the raw document, so a wrong field cannot be written; fall back to parse-only if two or more readers need escape hatches. A,B: the parsed, typed document.
4. Static check. C: the type import, checked by `skills:typecheck` (a hand-kept file list, `package.json:180`; door confirmed). B: no import-spelling rule; one test reaches the loader through a library. A: none beyond the import.
5. Order with satellite-deploy-truth. C: that chart lands its audit reader fix first on the current schema; the pilot's loader later replaces it as a refactor. B: agree the contract before editing. A: asks whether the dilutors shape changes at all.
6. Pilot inventory. B: the implementing leaf lists every read and write the frozen tasks exercise and accounts for each as checked, migrated, opaque bytes or agent-read; a review artifact, not a standing scanner. A,C: silent.

## Door findings (A, Explore map spot-checked 2026-10-16)
- Agent-written, script-read: `04-content/chrome.json` is written by the agent per `write-satellite-content` `prep.md:46` and parsed by `parseChromeJson` (`verify-network.ts:684`). Script-written, agent-read: `04-content/repairs/<slug>.json` (`verify-network.ts:1201`) feeds write-satellite-batch repair. Relevant to C's missing question on agent writers.
- Declarations in the segment: only `write-satellite-batch/SKILL.md:37-40` has `reads:`, with no checker; contracts-verify `checkArtifactPair` (`contracts-verify.ts:1004-1030`) covers only the two blueprint Phase Contracts rows that name an artifact (PCC-SAT2-001, -014); `produces` is parsed and never validated (`skill-registry.ts:179-181`). So there is little paper to remove in the pilot; the change is mostly replacing casts.
- `verify-network.ts:1221` sets `pass` when there are no findings; a run with zero pages would pass (inferred from code, not run).
- `slot-plan.schema.json` is byte-identical in its source and 13 renderer copies (vendored; outside the pilot unless its shape changes).

## Missing questions
1. Agent-written files read by scripts (`chrome.json`; the prose-only `write-network-link-plan` writer): does the writer get a validate command it calls before finishing, or is the reader's load the whole contract (C)?
2. Is an absent sitemap deliberately supported in any non-pilot verify route (B)?
3. Who owns the one link-plan contract, and which differences between the two copies are intentional (B, A)?
4. Which of the 18 markdown or other files are parsed by a script today (B,C)?
5. Who confirms that a Count name is a real cross-skill load before it is queued (C)?
