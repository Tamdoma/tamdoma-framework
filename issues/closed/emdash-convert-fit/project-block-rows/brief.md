# Brief: project-block-rows

## What
A site can add its own section block types for EmDash without editing framework files, and conversion refuses up front when one role has two different designs.
- A project-owned rows file `block-map.project.json` beside the site's composition maps, in the kit `BlockMapRow` shape, adds rows to the 13 kit rows. One loader merges them, and build-seed and add-offer both use it.
- Refused before any write, naming both sources: a project role equal to a kit role, a block type that collides with another after `toSchemaSlug`, duplicate project roles, an invalid row, a project row with a null `blockType`.
- Two different components under one role that would share one registry entry are a fit finding naming the role and both components, listed with the other findings in the fit check from leaf convert-fit-check. This includes two different hero components.
- The convert route doc tells the agent to stop on that finding and show it to the operator, who chooses: build the second design as its own site block, or use one design for both. Hero offers only "use one design".
- On "build it", the convert route doc gives the steps: add a project role and row, switch the sections that use the second design to the new role in the site's own composition files with `content_source` set to the original key, reuse the component when it already accepts the props the adapter makes from that row, otherwise adjust it under the component-build contract, then run the whole conversion again from the start.

## Why
Tamdoma/tamdoma-framework#233: a site needing a block type beyond the 13 kit roles had to edit the framework-owned `block-map.json`, which clashes on every framework update. Tamdoma/tamdoma-framework#186: when two components shared one role, conversion kept the first silently (`build-seed.ts:553`, hero at `:545-548`), so the second design was lost without notice.

## Done-criteria
1. A site with a project row for a new role and a section using that role converts: build-seed's schema, seed and generated registry hold the new block type, and the registry maps it to the section's component. Rendering then uses the existing registry lookup and is not proven separately. (C) Shown failing on the base revision first (the base stops with `ROLE_UNMAPPED`).
2. add-offer schema and routes modes on a hub whose offer composition uses a project role find the project row. Shown failing on the base revision first (`add-offer.ts:250` reads the kit map only).
3. A project row reusing a kit role, a project block type colliding after `toSchemaSlug`, duplicate project roles, an invalid row and a null `blockType` are each refused before any write, naming the project file and the colliding source.
4. Two sections with the same role and different components that would share one registry entry are a fit finding naming the role and both components, before any write. Two different hero components are the same finding for `hero`. Shown failing on the base revision first (the base keeps the first and converts). A role drawn by one component on pages and another inside a grouped offer collection is not a finding. (C)
5. A site with no project rows file converts exactly as today.
6. A section switched to a project role with `content_source` set to its original key still gets its original content in the seed.
7. The convert and add-offer route docs describe the project rows file, its refusals, the operator choice on the finding and the "build it" steps.
