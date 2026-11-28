# Map brief: office-page-choice (#882)

You are a consultant to the chart door (slot A). Write your own independent territory map. Do not read any other seat's map in this folder.

## Task

Map the work needed so an operator can choose which services get office pages (service-in-office pages, `city/<city>/<service>`) on a local multi-office walk, and every phase that enumerates those pages honors the choice, so a local IA fits a page cap without dropping services.

Cover, proportional to the work:
1. Every surface that creates, reads or checks the per-office service page set (keyword research page list, competition read planning, IA page plan check, wireframe, SEO planning, writer, build, any other consumer you find). Cite file and function.
2. The material forks: where the choice lives (business records, phrases.yaml, a per-run setting, an IA-phase step), its form (explicit list vs cap by grouped volume vs other), when it is made (before keyword research vs at the IA checkpoint after volumes are known), and how artifacts already written upstream (phrases.yaml, competition report.yaml reads) stay consistent.
3. Pitfalls over the work's lifetime: what each option could break or invite later (stale reads, a second copy of the fact, checks that drift, a one-office walk, `always_page`/`never_page` interaction, #703's opposite direction).
4. Whether existing mechanisms can be reused or removed rather than adding new ones.
5. Proofs: the smallest deterministic test at the real boundary that would show it works (fixtures and recorded output, no live outside hosts).

## Permitted context

- Intake (verbatim report and operator words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/office-page-choice/INTAKE.md
- Session signposts (locks, A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/office-page-choice/forks/signposts.md (sections `## Taken` and `## Needs`)
- Live surfaces to start from (repo root /home/ivan/Work/infra/tamdoma/framework, main):
  - .claude/skills/arch-research-keywords/ (scripts/keyword-research.ts, data/settings.yaml, SKILL.md)
  - .claude/skills/arch-extract-competition-data/ (scripts/competition-reads.ts)
  - .claude/skills/arch-create-ia/ (scripts/ia-plan.ts, SKILL.md)
  - .claude/skills/admin-add-business-records/scripts/business-facts.ts
  - .claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts
  - .claude/skills/test-audit-technical-seo/
- Related report: Tamdoma/tamdoma-framework#703 (operator-added pages fail check-page-plan); search issues/chart/ and issues/open/ for charts or leaves touching the same files (for example issues/chart/local-page-plan/).

Locks: signposts 3a (fix the earliest point that makes the bad state impossible and delete what it makes redundant; add only what removal cannot prevent), 4a (fix once at the shared layer that owns the invariant), 6a (deterministic test at the real boundary over fixtures and recorded output), 8a in item 1 (new walks only, no migration code). Operator words: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it."

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the scripts above are the subject). Name sections, never line ranges, when citing process text. You choose your own evidence.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/office-page-choice/slots/map-<your slot letter>.md (slot B writes map-B.md, slot C writes map-C.md). Sections: Surfaces (file:function, what it does with the per-office page set), Forks (each with options, what each breaks or invites later, your pick and reason), Pitfalls (each with what removes it), Reuse or removal, Proofs, Questions the intake does not ask. Cite file and function or file:line for every code claim.

Then run: hc send t1xr "done <your slot letter>: <return path>"
