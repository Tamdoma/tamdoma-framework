# Brief: site-design-producer

## What

The design step writes whole-site packages. The network plan gives every site a whole-site direction plus a distinct idea per page kind, all from the industry, with no fixed style list. Each site design session loads a pinned, vendored copy of Anthropic's frontend-design skill, writes the full package defined by `site-design-contract` and runs its save check. A failing site gets one automatic repair per design cycle, then is blocked to the operator.

Consumes from site-design-contract: the validator rules in `site-design.ts` that the instructions state, the `check-site-design.ts` CLI the session runs, and the manifest version 2 fields `cycle` and `repairs_used`.

## Why

The design session today gets only industry, copy, photos and a one-line homepage direction, with no design guidance, and designs only the homepage body. The plan gives one direction per homepage only. The repair allowance reads as 2 but behaves as 1 and can be reset by a revision increment.

## Done-criteria

1. A vendored copy of the official plugin's frontend-design `SKILL.md` and `LICENSE.txt` sits under `.claude/skills/_shared/libraries/frontend-design/` with its source path, plugin version and retrieval date, and the site design and repair instructions load it. (C)
2. The network-plan check refuses a directions file in which a site lacks a whole-site direction, lacks an idea for a page kind its sitemap uses, repeats another site's direction or idea, or names the client's name, brand or domain.
3. The site design instructions state the validator's rules from the one definition `site-design-contract` owns, and an agreement test fails when either side changes alone.
4. A site whose design has used its one automatic repair is blocked to the operator on the next failure, whatever its revision number, until an operator-requested redesign starts a new design cycle.
5. Design prep sends a site to design only when it is new and unbuilt, the operator named it for redesign, or its cycle is new. A built pooled site with no package is never selected on its own, and a saved homepage-only design is never treated as a package. (B)
6. The spine registers `chain-network-design-plan` (model, fixture) with a hand-written widened directions file, labelled hand-written, and deletes `chain-per-site-homepage-design` and its recordings.
