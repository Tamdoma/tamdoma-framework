# Merged notes: state-field-fixes

Sources: blind maps slots/map-{A,B,C,D,E}.md (each map answered the fork's questions with pick, rejected options, evidence, pitfalls and open questions). Head 84fd038548. Tags name the slots whose own lines support each point.

All five seeds reproduce at head (A,B,C,D,E). Scratch reproductions: #631 halt verbatim (B,C,D,E); #634 sync prints pending and exits 0 (B,C); #649 `output_path collision` and `unit-over-limit` (B,C); #652 store and lock written with `units:{}` (B,C); #673 `parseHandoffFile` null for an in-repo absolute path (B,C,D,E). The #673 seam fixture itself was fixed by `1589502e9b`; the resolver defect remains (B).

## Q1 · #631 peer anchors charged twice

- O1 delete the `peerCapacity` subtractions in `poolLeft`, `brandedLeft`, `partialLeft`; tokens are plain deficits against affected sites (A,B,C,D,E). Reason: `peerState` halts unless every peer has a recorded plan, so a peer reaching `assignSiteAnchors` has always drawn; the charge is wrong on every run with peers (D,E). Fresh plans unchanged (peer capacity 0) (A,E).
- O2 keep peer capacity only when peers have no recorded anchors (D rejects: guards an impossible state).
- Keep `peerCapacity.home === 0` in the "partial_match needs a home site" halt (C), or drop it (D optional). Differ: C keeps, D open.
- Peers overspent a type, so the affected sites cannot reach the mix: keep the hard halt with counts (E,B; B: distinguish impossible from avoidable, never redistribute a feasible mix silently) vs place nearest type and record shortfall (A's map). Differ: A vs B,E.
- Pitfalls: test `anchor fallback beyond the deficit cycles placeable types, never exact_match` pins the double charge; rewrite to assert counts and placement validity (B,C,D,E; signpost 4a). Function comment and `anchor-allocation.md` describe the old charge (A,D). Live networks replan affected sites differently: prove on a fixture, check `PLAN_DRIFT` (D). Peer `anchor_summary` totals one site link per 0.2.0 plan (E Q3).
- Overlap: `satellite-proxies/satellite-research-counts` edits `network-plan.test.ts`; rebase only (D).

## Q2 · #634 finalize rewrites recorded units, then exits 0 with them pending

- O1 delete finalize's recovery assembly (added by `479ff0b54c`); completion refuses a satellite page unit whose evidence lacks a generation stamp matching the body digest; finalize refuses before publishing when any keep-set unit is unfinished, using `unit-outcomes.ts unfinishedUnits` (A,B,C,D; D drops the refusal as redundant). Reason: one writer per recorded artifact; refreshing hashes in finalize attributes unreviewed bytes to an old attempt (B).
- O2 keep recovery; one `unit-outcomes.ts` export rehashes `artifact_revision` for units finalize assembled this run, only when `input_revision` still matches, plus nonzero exit on pending (E). Cost: finalize becomes a second recorder (A,B,C,D).
- O3 finalize only fails named, nothing else (D rejects: stops one phase late).
- Stamp check placement: `kindFor`/`domainCheck` in `unit-outcomes.ts` for `write-satellite-batch` page units (C,D) vs E: a skill-specific rule in the generic evaluator. Kinds are already per-skill (`rendered-review`, `rendered-variety`) (C).
- Compare `generation.body_sha256` to the body, not stamp presence (B,C,D P2). Reuse the existing body/generation compare in `verify-network.ts` or `loadSite`, no second hash convention (B,D).
- Exclude `dilutor_choice` units and chrome/display repairs: no evidence file (C).
- Pitfalls: a hand edit after assembly now costs a re-dispatch (A,C). Is there a repair route from content-finalize back to writing? (E Q1). Does recovery assembly already discard hand-added anchor judgments? (E Q2). Preserve `judgment-unit-close` done-log contract, merged (B). Keep off `verify-network.ts`, `SKILL.md`, `kit/quickref.md`, `context-build.ts` owned by open `satellite-spread-copy` (C).

## Q3 · #649 template-family pages cannot be batched

- Head differs from intake: page-assembly prescribes a root rest route per family (`2b7a07b744`) (B).
- O1 one unit per template family whose `path` is the route file; member census, per-URL facts, forms and bindings keyed per member outside the unit; schema facts written to a file and referenced by path (B,C,D,E). Reason: one writer per file, `validatePartition` untouched, bounded worker read set. Precedent: compositions lane `members:` (D); binding `unit_id` already member writer id (E).
- O2 member units plus shared-path allowance (rejected by A,B,C,D,E: races the route file, weakens a guard every lane relies on).
- O3 member units owning data files plus one route unit (A's map) — rejected by E: member units would have no work, member data comes from extraction.
- O4 per-member page files (rejected by D: breaks the dynamic-route rule).
- Facts transport: reference only (C) vs reference plus inline kept valid for in-flight consumer phases (E). Differ.
- Facts location: `src/data/shared/schema-facts.json`, `src/offers/<slug>/data/` for offers, already skipped by `approved-page-data.js` walk and `verify-astro-data-granularity.js` (C).
- Pitfalls: render-coverage and repair routing by member id must map to the family unit (C,D P6,E Q4); `form_keys` per route on family units (C); `schema-spine.test.ts` asserts inline facts (C); fit measures handoff bytes while worker load is the whole family, so prep batches a family alone (E); a move of the blob into an inlined spec only moves the overflow (B). Proof beyond fit: synthetic mixed site, emitted URLs, distinct bindings per member, removing a member binding rejects (B); `fit` on a synthetic 150-member manifest (D).
- Size: largest leaf, design pass, keep separate (A,D).

## Q4 · #652 crawl manifest read as a batch manifest

- O1 the signal is a dispatched unit set on the handoff (`work.items` or unit ids), one exported predicate in `unit-outcomes.ts` used by `skill-completion.ts` and both reads in `verification-gates.ts` (`unitArtifactPaths`, `problemRecordContext`) (B,C,D). Reason: fixes crawl, backlink (#230), decommission and whole-phase review collisions at once (C).
- O2 shape gate in `evaluateAttempt`: no `units` array in the manifest means not batch, return before the lock (E); A's map: parse the manifest schema at the boundary.
- O3 rename the spider input (rejected A,B,C,D,E: instance only). O4 rename the batch key everywhere (rejected A,E: breaks in-flight handoffs).
- Do not key on SKILL.md `batch:` frontmatter (breaks `test-uo-worker`) (C).
- Delete the `parallel.md` warning sentence "Add no `manifest_path`..." once the trap is gone (D,E).
- Pitfalls: confirm every batch-lane `create` handoff carries `work.items`, including singleton, rewrite and repair rounds, and a killed run still records units unresolved (B,D P3). Stores already in client folders stay (read-only limit) (D,E). Prove non-batch completion neither creates nor reads evaluator state, including beside an existing store (B).

## Q5 · #673 absolute handoff paths drop silently

- O1 an absolute path under the real repo root (directory-boundary match) resolves to itself and then passes the existing realpath containment; slash-rooted convention paths `/seo/...`, `/.spec/...` unchanged (A,B,C,D,E). B: canonicalize to the repo-relative convention. C: also contain against `rootSpecDir()` for `TAMDOMA_TEST_SPEC_ROOT`; nearest existing ancestor when the file does not exist yet; normalize `handoff_path` in `claimSlotDispatch`.
- O2 `parseHandoffFile` throws on unresolvable paths (rejected D: about 17 callers treat null as no handoff; B: keep null-on-missing).
- O3 delegate to `resolveRepoPathField` (rejected E: resolves `/seo/...` as filesystem-absolute when `seo/` does not exist yet).
- O4 restrict persisted records to repo-relative at admission and close the report without a runtime leaf (B alternative).
- Do not touch `resolveRulePath` in `rule-path.ts`; its test pins the POSIX `/tmp` join (C).
- Lesson: learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md; the leaf delivering the stop retires the LESSONS.md line (A). No "notices absolute path" check (E, signpost 3a).
- Tests: three spellings, sibling-root prefix (`/repo` vs `/repo2`), symlink escape, spec-root override (B).

## Split

Five leaves, one issue (A,B,C,D,E). No blocked-by (A,B,D,E); C proposes #634 blocked by #652 for the shared `unit-outcomes.ts` file. Session rule: file overlap never orders work. Merge sequencing only (D,E).

## External operations

None: all proofs are fixtures and existing tests (A,B,C,D,E).
