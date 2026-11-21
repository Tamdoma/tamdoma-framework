# Brief: kit-contracts

## What

Add `contracts: kit/contracts.md` under `kit:` in `.claude/skills/dev-build-astro/SKILL.md` front matter, as Buffalo Exterminators (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show <commit> -- <path>`) did for #746. `_shared/scripts/context-build.ts` already renders `## Contracts` when `kit.contracts` is set, and the batch children `dev-extract-batch` and `dev-assemble-batch` (`parent: dev-build-astro`) use the parent front matter.

Observable outcome: every dev-build-astro route render and every dev-extract-batch and dev-assemble-batch worker render carries the kit's `## Contracts` section.

## Why

#746: dev-build-astro declares no `kit.contracts`, so batch workers never receive `kit/contracts.md` and invent their own data-file shapes.

## Done-criteria

1. #746 Expected behavior ("Batch workers get the parent's `kit/contracts.md`"): a rendered dev-extract-batch worker and a rendered dev-assemble-batch worker each carry the `## Contracts` section with the kit file's text, and with the key removed the section is absent. Proof: one case in the inject-context render suite, `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts`.
2. Every dev-build-astro route render and the listed batch-worker renders still fit the page budget with the contracts section added. Proof: `bun test --isolate ./.claude/hooks/tests/context-paging-walk.test.ts`. Real batch headroom for larger groups stays with the existing `batch-lane.ts fit` at prep and create (B R1); this criterion makes no claim about every batch size.
