# Brief: predeploy-topic-stock-refresh

## What

A planned network that was never deployed gets themed topic stock and the ownership record through research, then the open predeploy replan route rebuilds its plan. The config is not edited.

- For a network whose plan is recorded and which is not live (`networkLiveStatus`), prospective research (`build-pools.ts --pages plan`) may add sourced topical records to the frozen pool and freeze `pools/topic-ownership.json`. Existing ids and order stay, additions append in source order, an existing id's value is never overwritten, other pool files stay byte-identical, and a repeat run with the same input gives the same files. Today this route is citations-only (`runRecordedBuild`, `runRecordedCheck`, `finalize/build-pools-file.md`).
- Dilutor fit and topic facts are judged again with `--pages plan` for the new pages, then the existing replan preview and walk (from the closed predeploy-replan issue) preview and rebuild the plan. Config bytes, config hash, seeds and domains do not change.
- A live network keeps today's citations-only research.
- The research and replan instructions name this route for a planned network, including the invocation the theme-owned-research-plan refusal points to.

Consumes from theme-owned-research-plan: the topic ownership subroutine, the judgments file and the not-live requirement for ownership.

## Why

Report Tamdoma/tamdoma-framework#583 expects the reported network, paused before `content-prep`, to be replanned onto the fitted draw without releasing hosting or re-running everything. A network still being built must be able to receive fixes (signpost 6a), and research on a recorded network adds no stock today.

## Done-criteria

1. Starting from a generated recorded plan of a never-deployed network, prospective research with recorded topical observations and judgments, then the replan preview and replan: config bytes, config hash, seeds and domains are unchanged; the preview matches the written plan; each site's topic pages come only from its owned set; non-topic pool files are byte-identical; existing record ids keep their order.
2. Running the same prospective research again gives byte-identical pool and ownership files, and an addition that carries a different value for an existing id leaves the existing value in place.
3. With a deployed site or an unresolved deploy attempt in the network, `--pages plan` research stays citations-only, needs no ownership record and leaves every saved plan unchanged.
4. After that replan, the existing forecast, content prep and build freshness steps redo the pages whose inputs changed and keep finished pages whose inputs did not.
5. When the merged stock still cannot fill a site's prospective draw, prospective research refuses with `POOL_DRAWS_FAILED` naming the site, page kind, need and count on hand, and every pool file and the ownership record stay byte-identical to before the run (C).
