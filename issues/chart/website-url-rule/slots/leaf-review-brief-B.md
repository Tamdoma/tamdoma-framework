# Leaf review brief: website-url-rule issue (slot B)

You are slot B. Review the two draft leaves as the implementer who must build each one: /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/leaf-drafts/ (ISSUE.md; url-rule/ and build-routes/, each with brief.md, design.md, readiness.yaml, state.yaml). Return disagreements only, each with evidence (file and function, or a command you ran). Look for:

- a done-criterion you could not meet inside the leaf's ownership
- a binding decision misstated or missing
- a consumer of changed state the design misses
- a proof that does not reach a key part a criterion rests on
- a criterion naming a test file, assertion or test count, or citing a merge_checks command (`bun run framework:verify`)
- anything that conflicts with the fork Taken sections (../forks/rule-shape.md, ../forks/build-routes.md, the W1 and Q2 lines of ../forks/blocks.md) or the signposts (../forks/signposts.md)

Write "none" if you find nothing. Do not reargue the picks.

Check these points by name, each with a verdict and evidence:

1. Correction BR-1 (build-routes design.md, "Correction at leaf drafting"): an inventory-only IA keeps URL-descent `has_child_pages`, and a tree IA uses tree nesting only. This changes build-routes Taken Q3 ("an input with no tree rows gets false ... no URL-descent fallback"). Is the stated reason true (client-voice-spine recordings consumed `true` for the inventory hub, and no framework skill writes a Page Inventory IA)? Is the correction the smallest valid fix, or is there a better one?
2. Recordings left as they are: the url-rule design (schema-spine producers load `site-architecture-guide.md`) and the build-routes design (schema-spine producers load `schema-recommendations-template.md`, which their README trigger names; the schema-spine worker loads `page-assembly.md`; the context-delivery recordings). Is each "unaffected" reading sound under standing-design's recorded-output rule, or must a recording be redone?
3. Recordings redone: url-rule criteria 5 and 6 (new local arch-create-ia recording, keyword-intent re-record) and build-routes criterion 4 (composition-spine stage-10 re-record). Are the grants' bounds and pins right, and is any needed recording missing?
4. url-rule criterion 2 file scope and its test: can a test that walks the folders prove "no depth number or old pattern outside `kit/contracts.md`" without false hits on click-depth text (Q7 keeps click depth), satellite text, or the kept-URL example?
5. The two leaves are parallel with no `blocked-by` (url-rule design, "State the change alters"). Is any actual dependency missed?

Rules the drafts must meet: /home/ivan/.claude/skills/chart-issues/assets/shapes.md section "Leaf files" and section "Preflight and validation" (the implementer-audit paragraph); /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable. The full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

SECURITY: never read .env files or token values. Read-only in the repo. Scratch only under /tmp/claude-1000/. Run no paid or model call.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/leaf-review-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/leaf-review-B.md"
