# spec-path-categories merged map

## Agreed facts
- Two defects: the category allowlist rejects `seo` and `audit` (and `voice`), and `.spec/shared/deliverables/...` has no lane, so the root pattern reads `shared` as the category and blocks every shared category including `design` (A,B,C). `validate-spec-path.ts:104-136,276-302,609-655`.
- The "dynamic" loader can never learn a new category: it parses only the 8 skill prefixes and force-adds the same list, duplicated in the catch (A,C).
- Skill-prefix categories are not deliverable folder names. `test-*` skills write `deliverables/seo` and `deliverables/audit` (B,C).
- `scanLiveWriteLaneReachability` is green while #231 reproduces: it checks only registry `produces`, and the real paths sit in subroutine `outputs_written` and blueprint prose. Its materializer handles only `[workspace]` and `[project]` (A,B,C). `validate-write-lane-reachability.ts:46-56,132`.
- The pretool hook binds only agent Write/Edit. Posttool shared promotion and all scripts write by `fs` (A,B,C). `shared-promotion.ts:176-197,256-291`, `index.ts:84`.
- Declared shared writers blocked today: technical SEO ingest/triage (`seo`), journey strategy promote (`audit`), backlink promotion prose (`shared`). Design brand-tokens works only at the workspace step (B,C).

## Forks
- Q1 category rule: open categories (any well-formed segment, known list kept only for did-you-mean advisory) (A,B,C recommend). Alternatives: add words (drift recurs), derive from declarations (nondeterministic, placeholders, fail-closed in client repos), manifest catalog (hand-kept list again).
- Q2 shared lane: explicit `.spec/shared/deliverables/<category>/<name>/...` pattern ordered before the root category pattern, shared infrastructure and business rules unchanged, direct writes of that shape allowed (A,B,C). Not "add shared to the list" or "allow all of .spec/shared" (B,C).
- Q3 drift check: extend the existing live reachability scan to real declared paths with one placeholder rule (B,C). A first said unnecessary under open categories; conceded, since the scan still catches shape errors such as the missing shared lane.
- Q4 loader cleanup: delete the orchestrator parse and duplicate fallback, one static suggestion list, messages say "category" not "agent" (C). A agrees.
- Q6 root category-first lanes: out of scope, keep (B,C).

## Disagreements
- D1 family scope: B applies open categories to deliverables only and keeps qa/logs/context category checks. C applies them to all structured families, because `logs/seo/...` stays blocked for the same skills (P7).
- D2 scan source: C scans literal `.spec/...` paths in blueprints and `outputs_written`. B warns against mining prose and wants paths resolved from real dispatch bindings, with unresolved bindings reported, not skipped.

## Pitfalls (merged)
- Typo categories silently create a parallel tree; the did-you-mean advisory must stay visible (A,B,C).
- Path acceptance is one gate; `validate-orchestrator-work.ts:223-242` still restricts writes (B).
- Script or posttool writes passing proves nothing about agent writes; proofs call the real hook decision (A,B,C).
- A placeholder-blind scan reports a false zero or flags everything (B,C).
- Client repos carry local list edits; the fix must ship in the framework and need nothing from clients (A,C).
