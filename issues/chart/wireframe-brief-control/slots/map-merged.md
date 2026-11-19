# Merged map: wireframe-brief-control (2026-11-19, framework 1b553644e)

Sources: slots/map-A.md, map-B.md, map-C.md, map-D.md. Tags name the slots that wrote the point.

## Root causes

- RC1. Page-brief section text has three writers and no owner rule: sidecar brief (pool-stems), card brief and sub-points (topic-card), operator overrides. Assembly copies card text verbatim and the first live card's brief beats the sidecar's (`assemble-wireframes.ts` `pageSection`). (A,B,C,D)
- RC2. topic-card asks for "the first-sentence answer the page should give" with no records in view, which yields first-person business claims (U4); pool-stems item 6 says the same. (A,B,C,D)
- RC3. pool-stems receives `business_data_path` but its Step 2 reads no business record, and has no rule tying claim topics to records. (C,D,A)
- RC4. Buffalo claims sit mostly in sub-points and brief text, below whole-topic host/waive (`E/cards/...cockroach-exterminator.yaml`, `W/_section-source-map/service-location.yaml` hand waiver lost "licensing and insurance" with the claim). (B,D)
- RC5. `not_offered` never fires for a method inside an offered service (Buffalo 0 of 495 rows, "Bed bug heat treatment"). (B,C,D)
- RC6. Model judgment over prose already misjudged once: the 2026-11-18 QA run kept "15+ years" as backed while `business/info.md` lists years as unverified. (B)
- RC7. A finalize rerun rewrites every sidecar, so a sidecar fix is lost at the next re-pool; only `overrides.yaml` survives. (B)

## F1 (#713) Section brief on a page brief

- O1 sidecar brief always; card briefs stay evidence for pool-stems, never copied to page briefs; sub-points still per read. (A,B) Reason: removes precedence, lands every sidecar edit, closes the card-brief path of U4, U3 moot, no shape change. Cost: per-read brief nuance lost; a stem pooling many pests gets a generic brief.
- O2 sidecar brief governs plus every live card brief in its own optional field (`topic_briefs` on `SectionEntry`, C; on the topic's first `required_topics` entry, D). (C,D) Reason: one owner per field, U3 lands, keeps per-pest detail on a shared stem (Buffalo `service-location` sidecar serves 11 pests, C). Cost: `SectionEntry` shape, contracts, carry type, writer-side wording; conflicting card text still reaches the writer, removed by waiving the topic (D).
- O3 concatenate into one string. (rejected by A,B,C,D)
- Differ: A,B vs C,D. Cross-chart fact (D Q8, `kit/contracts.md` §Geo Pages): geo siblings borrow the parent read's card, so card briefs give no difference among place-page siblings; they give per-pest difference on shared stems.

## F2 (#713) Where an operator brief change lives; may targeted edit overrides

- Sidecar only, overrides stay operator-only. (A,C,D) Reason: operator topics are the writer's one record exception (#722 T2); a model writing overrides gains `operator` trust.
- New `overrides.yaml` `resolution_briefs`, written by targeted, briefs only. (B) Reason: survives re-pool (RC7); a brief is never a record under T2. Cost: overrides stop being hand-only; needs #714's key check, so blocked-by #714.
- Differ: B vs A,C,D.

## F3 (#712) Who decides "asserts a business fact" and "a record backs it"

- pool-stems model reads the business records and hosts a claim topic only when a record backs it, else waives with a reason naming the missing record; topic-card writes a business-fact subject as its own topic, never a sub-point or brief sentence of another. (C,D,A)
- A adds: hosted claim topic cites its record (sidecar `claim_records: [{topic, ref}]`), assembly writes its source as `{kind: client_fact, ref}`, the existing `resolve` checks the ref; card `claim: true` plus assembly `CLAIM_UNBACKED` refusal. (A)
- B: card key `business_facts: [{text, fact}]`, `fact` one of the `facts/trust.yaml` keys or `other`; assembly emits an item only when its trust key is non-empty, else prints `FACT_NO_RECORD`; required key, old cards refused. (B) Reason: deterministic record check at sub-point granularity (RC4, RC6). Cost: a true prose-recorded fact (`info.md` "Locally Owned and Managed") is never hosted until a typed key exists.
- Rejected by all: script word list; writer-only (lock says the writer never receives it).
- D on citation: none, the writer's record check lives in writer-follows-spec; cost stated: a hosted claim's backing is reviewable only by reading records against briefs. (D)
- Practitioner point (C Q1, D Q1, A): a record that lists the claim as unverified or conflicting is no backing. Scope: pool reads the same business categories per scope prep already uses (C Q2, D Q1).

## F4 (#712) Meaning of waived or prohibited

- Waive in sidecar `omission_waivers` (`consensus | rare`, reason names the missing record); prohibit only through existing operator overrides; no new reason enum. (B,C,D,A)
- Filter card sub-points against the page's banned set in assembly. (C,D) B lists as seed-only (Q5). A: not needed once claims are their own topics.

## F5 (#714) Buildable as written

- No blocking finding. (A,B,C,D) Two readings of Done-when "a section the stem lacks still halts": points 1-2 and Not in scope make a library id the stem lacks pass, so the testable case is a non-library id the stem's sidecars lack (`about-us.required_topics.pest-facts`). (C,D) Prep half of "all three callers" needs sidecars present (a rerun). (B,D) The brief's `test/override-validator.test.ts` does not exist; override cases live in `hooks/tests/ia-spine.test.ts` stage 6 (`wf-c11`). (D,B)

## F6 U1-U5

- U1 recorded only. (A,B,C,D)
- U2 per-topic tier from its own counts row: recorded only (A,B; no consumer branches on the tier, #710 R4); land in #713 leaf (C,D).
- U3: moot under F1 O1 (A,B); lands with F1 O2 (C,D).
- U4 lands in #712 leaf, both topic-card step 5 and pool-stems item 6. (A,B,C,D)
- U5 zero-winner topics: recorded only or seeded, evidence strength not claims (A,B); pool judgment in #712 leaf (C,D).

## Other questions raised

- `heading_directive` also comes from the first live card; no report names it: recorded only. (A,D)
- `targeted` route does not run `wireframe-merge` or register the gate on `targeted` (`verification-gates.json`). (C Q5)
- Consensus rule wording shared by pool item 5 and any U2 code. (C Q4, D Q3)

## Pitfalls

- P1 paid re-record: #712 changes topic-card and pool-stems instructions, so stage 6 cases re-record via `hooks/tests/fixtures/ia-spine/scripts/capture-wireframes.ts` (signposts 4a); this host's classifier denied paid captures tonight, so the #712 leaf likely waits. (A,B,C,D)
- P2 writer-side wording: any change to write-content unit or contract text is a model-facing input change for writer recordings. (A on F1; B Q2)
- P3 over-waiving drops neutral subjects; review the waived list too. (D R3)
- P4 place-pages #709/#710 edit the same `pageSection`: rebase work, not blocked-by. (A,B,C,D)
- P5 sidecar fixes lost on re-pool (RC7). (B)

## Proof

- #714 script only: `wf-c11` hand sets at three callers, red-first. (A,B,C,D)
- #713 script only under F1 O1 (no writer wording change); hand set with 2 live card topics, sidecar edit reaches every page brief; recorded briefs regenerate by running assembly. (A,B; C,D same with `topic_briefs`)
- #712 hand script cases plus one real stage 6 re-record under the leaf grant; reviewing seat reads cards, sidecars and briefs for unbacked claims and lost neutral subjects. (A,B,C,D)

## Leaves proposed

- #714 leaf, no blocked-by. (A,B,C,D)
- #713 leaf; blocked-by #714 only under B's F2. (A,C,D none)
- #712 leaf; blocked-by #713 (A,B), proof-only edge (D), none (C).

## A's proposed picks (for the rebuttal; recorded as A's after it)

- F1: O1 (A,B). Reason: one writer of each page-brief field and the leaf stays script-only, so it hands off tonight. Per-pest detail stays in sub-points; place-page siblings gain nothing from card briefs (§Geo Pages). O2's extra field needs writer wording, a paid writer re-record (P2), and still delivers stale card text.
- F2: sidecar only (A,C,D). RC7 recorded: a finalize rerun is a full regeneration and already discards every sidecar edit; `required_topics` overrides survive it.
- F3: pool-stems decides with records, topic-card splits claim subjects (C,D,A), plus a citation: a hosted claim topic is listed in the sidecar as `claim_records: [{topic, ref}]` with ref `<path under business>[#key]`; assembly gives it source `{kind: client_fact, ref}` and halts when a listed topic is not hosted in that sidecar; the existing `resolve` checks the ref. No card `claim` flag and no `CLAIM_UNBACKED` (dropping A's own extras). B's typed list rejected: it never hosts a true prose-recorded fact and adds a required card key with an `other` bucket.
- F4: waive or operator prohibit, no new enum, no sub-point filter (B, A).
- F5: build as written; A's reading of Done-when is the non-library case (C,D), labelled A's.
- F6: U1, U2, U5 recorded only (A,B); U3 moot; U4 in #712 leaf.
- Leaves: #714, #713, #712, no blocked-by edges (C; D's proof edge does not hold because recorded briefs regenerate by script after #713 lands).
