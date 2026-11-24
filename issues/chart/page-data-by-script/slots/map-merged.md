# Opening map, merged (A, B, C), 2026-11-22

Sources: map-A.md, map-B.md, map-C.md. Tags name the seats that wrote the line.

## Baseline

- Buffalo's installed tree is main 1533d719d7 (2026-11-18) without `issues/`; 33ddfafc5 is not an ancestor of main, so lag is `1533d719d7..HEAD` (B). Buffalo also carries 13 local commits (analytics scripts, route-verdicts reuse, a "Required means shown" waiver sentence) and 22 uncommitted files, some outside the seeds (`family-membership.ts`, `image-slot-assignment.ts`, `site-media-publisher.ts`) (B). A walk-diff port is per file against main (B).
- Fixed on main: #830 `renderHeldPrint` grouped (053cbb7f3a) (A low confidence, B, C); #831 `gateInputs` drops directory arguments (bfa99cc5bd) (B, C). Each gets one replay before close (B).
- Still present on main for every other seed (A spot checks, B, C per seed). Partly changed: #797 `resolveStem` reads a stamped `borrows` but still borrows (B, C); #808 pre-review sha256 stored, unused (B, C); #823 superseded writer records, page data still unchecked (C).
- Seed corrections: #804 parity is not the only browser check, first-paint opens every route and lighthouse-floor one route per family (B); #832 `meta-content-coverage.md` already fails `META_PLAN_MISMATCH` on H1, late (B); #827's cause is main's own landed `capture-review-reuse` leaf (`route-verdicts/index.cjs` `sharedOutputsHash`) and its test asserts "a shared asset reruns every route" (B, C).

## Systemic problems

- P1 Agent-typed stored copies a script can derive (A, B, C): #826, #806, #821, #823, #817, #834, #807, #832; `extract-template-family.ts` has no caller, `_approved` mirror, five manual steps in `parallel.md` "Selected-page rewrite".
- P2 Route as unit where the template family is (A, B, C): #826, #827, #828, #829, #804, #797, #805.
- P3 Several homes per fact, decisions change one (A, B, C): #819, #832, #833, #808, #807, #828.
- P4 Producer and consumer rules in two places, gates pass on nothing or fail valid work (A, B, C): #821, #824, #810, #825, #811, #813, #814, #815, #809, #812.
- P5 Checks outside the gate registry tolerated as red (B): #824, #809, #804.
- P6 Mini-blueprint as a second, prose-run path (A, B, C): #816, #820, #829, #810.
- P7 Hooks recording evidence they cannot know (A, B, C): #822, #796.
- P8 Landed fixes repeat their fault because the proof was fixtures only (B, C): #827 after #793, #815 after #771, #830/#833/#834 echo #699/#445/#522.

## Charts (A's split under autopilot; order by signpost 7a)

| # | Chart | Owns | Moot or closes with it | Needs first |
|---|---|---|---|---|
| K1 | page-data-by-script | #826, #806, #821, #823, #817, #834, #807 | #834 family units (all if custom pages move too) | none |
| K2 | review-by-template | #804, #827, #828, #829, #815 | none | K1 sharpens sampling (B T2.1), not a hard dependency |
| K3 | thin-and-geo-templates | #797, #805, #818 | none | K1 data shape |
| K4 | one-home-per-fact | #819, #832, #833, #808 | none | K1 (H1 read by the script) |
| K5 | truthful-gates | #812, #813, #814, #824, #809, #810, #825, #811 | none | K1 F1.3 decides which extraction gates survive |
| K6 | mini-blueprint-path | #816, #820 | none | none |
| K7 | hook-guards | #796, #822, #830, #831 | #830, #831 close after replay | none |
| K8 | analytics-port | #795 | none | N1 |

Placement choices by A: #807 in K1 (status pages through the same script, B F4.4a, C K1); #815 in K2 (B; it is a verify-render check); #811 in K5 (B; guide contract, not template design); #834 in K1 (it exists only for agent extraction outcomes, A, B, C).

Overlaps with open charts (B, C): browser-gate-cost (K2 reworks its landed capture-review-reuse leaf; its waiting paid site-review-rerecord leaf should be paid once after K2); place-pages, local-page-plan, writer-follows-spec (K3 reuses their page type and `stamp-page-plan.ts` `borrows`); wireframe-brief-control (K4 uses its override path, not a second one).

## Forks per chart (carried into each chart's map)

- K1: F1.1 shape (typed only / blocks only / both with no-repeat; B notes the script already writes both); F1.2 where it runs (in the build with no stored family data / script step writing `src/data` each build); F1.3 custom pages on the script or on agent extraction; F1.4 binding misfit fails at build vs also at the writer step. Pitfalls: `_approved` readers outside the build (`dev-build-emdash/scripts/build-seed.ts`, `lib/route-families.ts`, `fill-local.ts`, `render-paragraph-coverage/scripts/lib/route-pairing.ts`) (B T1.1); `finished-site-review.md` routes findings to producer `dev-extract-batch` (B T1.2); prose already claims family pages are scripted (B T1.3); recorded fixtures holding agent JSON (A, C).
- K2: reuse key on rendered capture `png_sha256` vs dependency graph (A, B, C); which family member is reviewed (B); answered-decision home: edit the rule the reviewer reads vs `sanctions.yaml` vs decisions file (A, B, C); stop rule: Repair Lane exit when only operator findings and nits remain vs round cap vs spend guard (A, B, C); #804 placement: script section-versus-binding check vs agent look per family (B). Pitfall: capture stability (A, B, C); review input changes need a paid re-record folded into browser-gate-cost's (B, C).
- K3: geo template fixed vs own stem per geo type (B, C); thin state declared per component vs composition drop under N items (A, B, C); #818 widen `propsSource` vs one authority (B, C). Pitfall: Buffalo thin rule has no length rule (B); stamped page plan shared with three open charts (B, C).
- K4: H1 home (A, B, C); record amend route vs overrides record (B, C); review lane write scope (B, C). Pitfall: amend route weakens the create-only write gate, needs an operator-approved trigger (B, C).
- K5: checks outside the registry move in or are deleted (B); #824 delete vs producer writes the id (A, B, C); #812 loud non-zero vs bind gates (B, C); #810/#825 compiler finds its own inputs (A, B, C); #809 port plus item 8 (B).
- K6: transient blueprint run by the normal machinery vs accept `direct` (A, B, C); placeholders resolved at plan time vs rejected at dispatch (B, C). Pitfall: "adds no state-machine mode" (B).
- K7: #796 approve command naming the gate, valid only after a user prompt (B, C); #822 delete TaskStop `hookEffortLevel` evidence (B, C).
- K8: port whole skill state including deletions vs scripts only (B); `dest_ga` confirmation (B; the lock says move off `gaawc`, C misreads it as `googtag`); readback that proves the event, not only the version (B).

## Removals (A, B, C)

R1 agent extraction of family pages; R2 `_approved` mirror after its readers are repointed; R3 steps 3-5 of "Selected-page rewrite"; R4 one of typed props or `blocks[]`; R5 `verify-content-specimen.js`; R6 `checkpointDecision` and the A/B/C/D menu; R7 `STATUS_COPY`; R8 TaskStop `hookEffortLevel`; R9 markdown API arm for analytics; R10 two of three H1 copies.

## Needs raised beyond the signposts

- `dest_ga` confirmation (B N4): A's reading, not a need. The #795 lock says "moves off the legacy GA4 Configuration tag (`gaawc`)" and says the reference implementation is copied, which uses `dest_ga`; charted as the lock's reading, labelled A's.
- Buffalo replay in a copy outside the repo (B N5): inside recorded authority (read only, copy into fixtures), not an operator need.
- Business-record amend trigger (B N6, C N7): a fork in K4 answered by A; a client-fact write path needs the operator only if it adds a live change.
- Stop-rule limit value (B N7): standing-design forbids a count standing in for a model choice; a limit value needs the operator's words, so K2 takes the model-decides exit and records the round cap as an operator row only if a cap is chosen.
- Paid re-record batching with browser-gate-cost (C N4): part of N2.
- N3 scope names the uncommitted files outside the five seeds (B N8): added to N3.
- Closing #830, #831 (C N5): the door closes delivered identities itself after a replay; not an operator row.
