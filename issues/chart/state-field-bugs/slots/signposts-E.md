# Signposts notes, slot E

## 1. Grouping

- G1: Move #652 to orchestrator-recovery. The defect is `skill-completion.ts` treating any `inputs.manifest_path` as a batch manifest. Only the trigger is an SEO skill.
- G2: Move #673 to orchestrator-recovery. `resolveRepoPath` in `hooks/infrastructure/handoff.ts` is live hook code, not a test defect.
- G3: Move #681 to astro-build-gates. The owner is `write-policy.ts`, run by dev-build-astro setup. SEO only found the symptom.
- G4: Group #677 with #684 as one `framework:update` migration problem. Both seeds state it: update requires new artifacts (build-origin/page-map, promotion records) but never migrates state written before they existed.
- G5: Treat #683 with #646/#662 as one orphan definition across two components. Build gate and audit crawler must agree on "no inbound link from another page" or they contradict each other on one site.
- G6: Split #649 out as its own design leaf. Two contracts conflict (one dynamic route per family vs one path per batch unit, plus per-unit `schema_facts` size). No gate edit settles it.
- G7: satellite-run-defects is a basket: #631, #632, #634 share no file or mechanism. Keep the chart, expect no shared leaves.

## 2. Draft questions

- Q1 order: Mostly yes, but order by harm, not chart label. #675 (deletes 121 live redirects), #631 (live network stuck, no workaround) and #633 (`framework:verify` never passes, blocks satellite finalize) outrank much of the first group. They do not belong last.
- Q2 fix depth: Fix the rule where the seed names a wrong mechanism: copied role list (#642), double charge (#631), exact compare where `fileUrl` exists (#655), nav residency instead of link graph (#646/#662). Patch the case only where the wider form is a new feature needing design (#648, #632).
- Q3 unprovable gate: Decide per check, not per gate. Repair when truth is in an artifact it can read (dist link graph, build-record URL policy). Downgrade to non-blocking when it judges meaning from source patterns it cannot parse (#647 checks 10, 13). A blocking check known to fire on correct code, or pass broken code, should not stay blocking while awaiting repair.
- Q4 doc drift: First delete the duplicate and point at the source (#638 list, #664 list derivable from folders). Add a check in the same leaf only when a machine source exists and the check is small (#663 patterns through `decideSpecPath`, #637 env scan). Text-only when the doc is the only source (#653).
- Q5 leaf size: One leaf per shared mechanism. #646+#662 one leaf (same function, opposite failures). #647 several leaves by check family. #655 before #660 as two leaves: #655 hides #660 on 193 routes, and #660 also changes producer and parser.
- Q6 client data: Not a signposts question. It is a hard boundary. Proofs are framework fixtures from seed shapes. Client repos, if read, stay read-only.

## 3. Missed signposts questions

- M1 legacy sites: What happens when a site lacks an artifact it never had (no nav spec #646, no build-origin #677, hand-built #676, no promotion record #684)? Options: fail closed, migrate on update, recorded degraded mode. Pick: migrate when derivable from the project, else degraded mode named in the run record. Never silent pass, never block with no recovery named.
- M2 file ownership: May a framework writer overwrite a whole file that holds operator content (`_redirects` #675, `_headers` #681, `.env.example` #636)? Pick: preserve foreign entries, with a test that a hand-written rule survives a run.
- M3 proof at HEAD: Most seeds were read on consumer release copies, and several repeat once-closed defects (#452, #453, #458 inside #647, #651). Options: trust seed, grep HEAD, runnable fixture at HEAD before cutting a leaf. Pick: runnable fixture. No reproduction at HEAD, no leaf.

## 4. Cross-chart pitfalls

- P1: `batch-lane.ts` and `unit-outcomes.ts` are touched by #634, #649, #652 across three charts. One owner, sequenced.
- P2: redirect-continuity is one walk across three charts (#661, #678; #675, #676; #677). Its end-to-end walk is the acceptance test, and #661 must land before the SEO leaves can be proven in-walk.
- P3: `verify-astro-architecture.js`, `motion-check.js`, `migrate-to-baseline.js` and the kit layout are shared by #647 and #657. Serialize.
- P4: `.env.example`, the secret-env verifier and `emdash-env.template` are one edit surface for #636, #637, #639. One leaf.
- P5: schema conformance, the schema-plan parser and the planning producer span #655, #660, #682. Decide token and host rules once.
- P6: #633 sets proof cost for every leaf. Until it lands, leaves need scoped proof commands, written with `./` per #669.

## 5. Needs

- N1: PageSpeed key only for a live proof of #679 (agent cannot read `.env`). A recorded PSI response as fixture removes the need.
- N2: Screaming Frog licence only if #682/#683 are proven live. Saved crawl exports work as fixtures.
- N3: #632 only if the pick is wider sources: can the generator emit above 1536 px, and any paid generation that follows.
- N4: #648 needs no account to build. Enabling ad signals on a real site is a client consent decision, so the field default must stay denied.
- N5: Otherwise none: no live writes, deploys, ad accounts or client write access for charting. Paid recording bounds (#670, #672) sit under the standing grant A holds.
