# Map brief: satellite-content-lane (#876 to #880)

You are a consultant to the chart door (slot A). Write your own independent territory map. Do not read any other seat's map in this folder.

## Task

Five reports from one satellite-network-v2 content run (network safiramd-alpharetta-ga-2026-11, framework release a1fa171). The reporter read installed consumer copies, not this repo's source: check every claim against current main before relying on it.

- #876 prep writes `editorial-direction.json` `required_facts` naming places absent from the page briefs' `proper_noun_allowlist`, so the assembler rejects the sentence on most pages and no check catches it.
- #877 the content-verify session agent rewrote the script-written log (`result: DONE`, `coverage: complete`) to `PARTIAL` with a residue, so `batch-lane.ts repair` refuses with `GATE_LOG_HALTED`.
- #878 the cross-site sentence-repeat floor counts the client's bare business name in a table cell or bullet lead-in as a repeated sentence.
- #879 the write-satellite-batch injected context never states the `anchor_judgments` entry fields, so workers read scripts or guess from assembly errors.
- #880 parallel write-satellite-batch forks share the parent session's scratchpad: helpers overwritten, scratchpad cleared mid-round.

Map the work so each report's expected behavior holds on current main. Cover, proportional to the work:
1. Every surface involved, with file:function. Confirm or refute each report's suspected cause on current main, and whether a related closed fix (#559, #319, #392, #680, #561, #428, #519, #634, #434, #51, #800) already covers part of it.
2. The split: which reports share a destination or a fix, which are independent outcomes, and any real dependency between them.
3. The material forks per report, with options, what each breaks or invites later, your pick and reason. Examples to test, not to adopt: #876 derive the allowlist from required facts vs refuse unlandable facts at prep vs drop required_facts; #877 make script-owned outcome facts unwritable by the agent vs make the repair lane ignore agent edits vs remove the residue path; #878 exempt bare names vs change the sentence splitter vs exempt table cells; #879 state fields in the kit vs inject the contract's schema; #880 where per-fork scratch space comes from (harness, inject-context, batch dispatch, the worker skill) and whether a shared layer (batch dispatch, `meta-batch-slot-*`) owns it for every forked batch skill.
4. Pitfalls over the work's lifetime: what each option could break or invite later (a second copy of a fact, checks that drift, exemptions that hide real repeats, other forked batch skills keeping the bug).
5. Reuse or removal: existing mechanisms that can be reused, and code, checks, exemptions or rules a fix makes redundant and that should be deleted.
6. Proofs: the smallest deterministic test at the real boundary per outcome (fixtures and recorded output, no live outside hosts, no live model run), and anything that cannot be proven that way.

## Permitted context

- Intake (verbatim reports and operator words): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/INTAKE.md
- Session signposts (locks, A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/signposts.md (sections `## Taken` and `## Needs`)
- Live surfaces to start from (repo root /home/ivan/Work/infra/tamdoma/framework, main):
  - .claude/skills/write-satellite-content/ (SKILL.md, scripts/ such as editorial-direction.ts, check-editorial-direction.ts, page-brief.ts, prepare-briefs.ts, content-weaver-contract.ts, assemble-page.ts, verify-network.ts; subroutines/phases/, subroutines/shared/cross-site-copy-rule.md; kit/quickref.md; test/)
  - .claude/skills/write-satellite-batch/SKILL.md, .claude/skills/meta-batch-slot-*/SKILL.md
  - .claude/skills/_shared/scripts/batch-lane.ts, inject-context.ts, make-batch-slots.sh
  - the skill completion hook and its log-facts parser under .claude/hooks/
  - Claude Code's own documentation on forked skills (`context: fork`) and the session scratchpad, for #880
- Related work: search issues/chart/ and issues/open/ for charts or leaves touching the same files (for example issues/chart/satellite-batch-state/, issues/open/one-home-copies/specs-hold-no-copies/ which edits batch-lane.ts).

Locks: signposts 1a (one home per fact; one executable contract every side imports; a test exists only as a done-criterion's proof; new walks only, no migration code), 3a (fix the earliest point that makes the bad state impossible and delete what it makes redundant; add only what removal cannot prevent), 4a (fix once at the shared layer that owns the invariant), 5a (a fact a script computes lives where only the script writes it, and readers read only that; the agent's notes go elsewhere), 6a (deterministic test at the real boundary over fixtures and recorded output). Operator words: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it."

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work (the scripts above are the subject). Name sections, never line ranges, when citing process text. You choose your own evidence.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/slots/map-<your slot letter>.md (slot B writes map-B.md, slot C writes map-C.md). Sections: Surfaces (file:function, what it does, cause confirmed or refuted on main), Split, Forks (each with options, what each breaks or invites later, your pick and reason), Pitfalls (each with what removes it), Reuse or removal, Proofs, Questions the intake does not ask. Cite file and function or file:line for every code claim.

Then run: hc send t1xr "done <your slot letter>: <return path>"
