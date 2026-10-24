# Brief: ecommerce-team-intake

## What

The ecommerce website blueprint asks for the team record at info-gathering: `.claude/workspaces/website/blueprints/ecommerce-website.md` lists `team/overview.md` in its Phase 0 business tree, as the local-business and national-brand blueprints already do, and asks for it in Phase 1 required information. Its Phase 1 exit validation criteria are unchanged, as in the other two blueprints. (A,B,C)

## Why

`write-content` halts all of prep with `MISSING_BUSINESS_DATA: team` for eight in-scope page types when `team/overview.md` is absent, but the ecommerce blueprint never asks for it, so every ecommerce run reaches prep without it (#333).

## Done-criteria

1. The ecommerce blueprint's Phase 0 business tree and Phase 1 required information name `team/overview.md` at the path `write-content` reads.
2. A check reads the team record path from `write-content`'s own instructions and fails when the Phase 0 business tree of a website blueprint that runs `write-content` does not list it; it passes on ecommerce, local-business and national-brand after the change and turns red when the ecommerce tree line is removed. (A,B,C)
