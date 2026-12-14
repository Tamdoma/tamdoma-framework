---
name: finalize/pool-stems
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Pools the topic cards and counts them by script, writes one section source sidecar per stem, then assembles the
  stem lists, stem briefs and page briefs by script.
inputs:
  required:
    - key: evidence_path
      type: path
      description: "Evidence dir <deliverables>/architecture/evidence/<project>/"
    - key: output_path
      type: path
      description: "Wireframes dir <deliverables>/architecture/wireframes/<project>/"
    - key: business_data_path
      type: path
      description: "Client business folder"
outputs:
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Pool Stems (Finalize)

## Purpose

Turns the cards into stems. Scripts pool and count the topics and write every brief and stem list. The model writes only the sidecars: which sections each stem has, in what order, which topics each section hosts, and what it resolves.

## Paths

`E` = `evidence_path`, `W` = `output_path`. `<deliverables>` and `<project>` as in `prep/plan-units`. `<route>` = `local`, `national` or `ecommerce` from the business scope.

## Process

### Step 1: Pool And Count

```bash
bun .claude/skills/arch-create-wireframe/scripts/pool-cards.ts --evidence E
bun .claude/skills/arch-create-wireframe/scripts/count-topics.ts --deliverables <deliverables> --project <project> --topics E/topic-map.yaml --business <business_data_path> --route <route>
bun .claude/skills/arch-create-wireframe/scripts/borrow-candidates.ts --evidence E
```

`pool-cards.ts` writes `E/topic-map.yaml` from `E/cards/`. `count-topics.ts` writes `E/counts.yaml`: per read and topic, `usable_page1`, `usable_page2`, `winners_with`, `page2_with`, `punished`, `inconclusive`, `not_offered`. `borrow-candidates.ts` prints `BORROW_CANDIDATE <route> <topic> <banning_pages>/<read_pages> <reads>` for each `captcha_skipped` or `unread` page and each topic `E/counts.yaml` marks `punished` for at least one own-read page of the same stem. Copy every candidate line to the log. Any non-zero exit stops finalize with the printed line.

### Step 2: Write One Sidecar Per Stem

Read `E/route-facts.yaml`, `E/cards/*.yaml`, `E/counts.yaml`, the `BORROW_CANDIDATE` lines and the `E/counts.yaml` punished rows (borrow candidates and punished-ban picks), the digest flags in `E/digests.yaml`, the loaded pattern libraries, and every markdown and YAML file under `business_data_path` except `voc/` and `brand/` (the business records). Read each record whole in this pass, a rerun included. Read a long record in consecutive parts from its first line to its last, each part starting where the last one ended. A file list, heading list, preview, search, filtered listing or an earlier log's summary is not a read, and the log cites only records you read. Write `W/_section-source-map/<stem>.yaml` per `kit/contracts.md` §Sidecar for every stem in route facts.

Stems:

- Take each page's stem from route facts (rule in `kit/contracts.md` §Stems). `home` always gets a sidecar.
- When some pages of a stem need another section shape, write a split stem `<base>-<suffix>` with `base_stem: <base>` and move those routes to it. Every route-facts route sits in exactly one sidecar's `routes`.
- A stem whose pages have no read with `call.use: sections` follows `definition/section-skeleton` (tier `default`). Such a `home` stem takes the fixed homepage list from `libraries/section-patterns.md`.

Sections:

1. `sections` order is the public stem list order. The first section is the hero (`hero` or `hero-*`).
2. Host every card topic of a read used by the stem's pages: list its exact text in one section's `topics`. A topic that should not be on the page (counts mark it `punished` or `not_offered`, or it does not fit) goes into `omission_waivers` instead, with `source_name` = the topic text, `source_tier` `consensus` or `rare`, and a specific `reason`. A card topic that asserts a fact about the business (ownership, years, staff, pricing policy, discounts, guarantee terms, follow-up or repeat visits, response times or hours, the property types it serves, a treatment or service it does) is hosted only when a business record states it. A record backs a claim only as it states it: the same fact about the same party, no wider. A licence or insurance the business holds as operator backs no claim about its technicians or staff. Otherwise waive it, the `reason` naming the missing record, or the record that lists the claim as unverified or conflicting, which does not back it. A sub-point is such a claim when the page would state it as this business's own practice, such as a follow-up visit in a process topic. A topic whose `required_topics` carry such a claim with no record behind it is waived whole, the `reason` naming that sub-point. The topic text and its sub-points reach the writer as written, so a `resolution_brief` that narrows them or tells the writer to stay general does not save the topic. In the log's `## Decisions` section, name each hosted claim topic with the record it rests on.
3. Lock topics follow the lock rule in `kit/contracts.md` §Locks: host an offered, unpunished lock by listing its key in a section's `topics`; waive a not-offered lock (`client_fact`, `ref`) or a punished lock (`lock`, `read` = the page's read, four counts) — the waiver IS the drop. A lock key never needs mapping on a stem whose pages do not hold that lock.
4. A stem holding a `city_service` page or a page with an area holds `local-area` (`kit/contracts.md` §Local Area).
5. On the local route, a stem holding a `gbp_landing_page` or `home` page holds `services-grid` (`kit/contracts.md` §Services Grid), else the gate fails `SERVICES_SECTION_MISSING`.
6. Section `source_tier` and `source_name` follow `kit/contracts.md` §Source Tiers. A section built from card topics is `consensus` when most winning pages of the read hold its first hosted topic in `E/counts.yaml` (`winners_with` against `usable_page1`), else `rare`.
7. Each section's `resolution_brief` states what the section resolves on every page of the stem. It states a fact about the business only when a business record states it, under item 2's record rule: the same fact about the same party, no wider. A brief that names the property types the business serves, its staff or its terms needs a record stating them. Write it in your own words.
8. Prefer pattern-library ids. Use the same id for the same concept across stems.
9. `blocks`: choose from the closed list in `libraries/section-patterns.md` §Blocks by its rules.

Borrowed bans:

- `borrowed_bans` lists the candidate topics the stem's `captcha_skipped` and `unread` pages should not cover, as `{route, topic, rationale}`. Pick only from that stem's `BORROW_CANDIDATE` lines, weighing each line's counts and reads. The `rationale` says why the page should not cover the topic, in your own words. Skip a candidate topic that `W/overrides.yaml` bans or requires on the stem, because the operator's entry already decides it. Write `borrowed_bans: []` when you pick none.

Punished bans:

- `punished_bans` is optional and lists the topics the stem's own-read pages should not cover, as `{route, topic, rationale}`. Pick only from `E/counts.yaml` rows of that page's read, skipping lock keys and topics `W/overrides.yaml` bans or requires on the stem. The `rationale` says why the page should not cover the topic, in your own words. Omit the key when you pick none.

Do not copy operator overrides into sidecars. `assemble-wireframes.ts` applies `W/overrides.yaml`.

### Step 3: Assemble

```bash
bun .claude/skills/arch-create-wireframe/scripts/assemble-wireframes.ts --evidence E --wireframes W --business <business_data_path>
```

It writes `W/wireframes/<stem>.md`, `W/wireframes/briefs/<stem>.yaml` and `W/wireframes/briefs/<stem>/<route-key>.yaml`, applies overrides, lock outcomes and borrowed and punished bans, and computes each `word_ceiling`. Each ban pick lands in that page's `prohibited_topics` with its counts, reads and rationale. It prints `CHANGED <route>`, `NEW <route>`, `LOCK_NOT_OFFERED <route> <key>`, `FACTS_ONLY <route> <reason>`, `BORROWED_BAN <route> <topic> <n>/<m>` and `PUNISHED_BAN <route> <topic>`. Copy every line to the log.

Exit 1 writes nothing:

- `OVERRIDE_STALE: <file>: <key>`: halt. The operator corrects `W/overrides.yaml`.
- `WIREFRAME_INVALID` on a sidecar: fix that sidecar and rerun Step 3.
- A `borrowed_bans` pick that is not a `BORROW_CANDIDATE` line, or names a topic `W/overrides.yaml` bans or requires on the stem: assembly stops naming the pick. Fix that sidecar from the candidate lines and rerun Step 3.
- A `punished_bans` pick that names no `E/counts.yaml` row of that page's read, a lock key, a topic `W/overrides.yaml` bans or requires on the stem, a route the stem does not hold or a blank rationale: assembly stops naming the pick. Fix that sidecar and rerun Step 3.
- `WIREFRAME_INVALID` on a card: halt naming the card. The read's unit must rerun in `wireframing`.

Never write a brief or a stem list by hand. A page brief carries the sections of its stem, never more or fewer.

## Validation Checklist

- [ ] `pool-cards.ts`, `count-topics.ts`, `borrow-candidates.ts` and `assemble-wireframes.ts` exited 0
- [ ] One sidecar per stem, `home` included, every route in exactly one sidecar
- [ ] Every card topic hosted or waived, every lock hosted or waived per §Locks
- [ ] Every business record read whole in this pass, a long one in consecutive parts to its last line
- [ ] Every hosted claim topic has a business record you read behind it, named in the log's `## Decisions`, every other claim topic is waived naming the record gap, no hosted topic carries an unbacked claim sub-point, and no `resolution_brief` states a business fact wider than its record
- [ ] Every sidecar has `borrowed_bans`, each pick a candidate line with a rationale; each `punished_bans` pick names a `counts.yaml` row of that page's read with a rationale
- [ ] Every assemble line is in the log
