# Leaf review: emdash-cms epic drafts

You are slot B. Review each draft as the implementer who will run it. Research and reading only. Don't run wrangler, don't call Cloudflare, don't write outside `slots/`, and don't read `.env*`.

## Read
- Drafts: `issues/chart/emdash-cms/slots/leaf-drafts/` (EPIC.md, one folder per issue, each with ISSUE.md, OPERATIONS.md and leaf folders holding brief.md, design.md, state.yaml).
- Binding sources: `issues/chart/emdash-cms/CHART.md` and `forks/*.md` (`## Taken` is binding, `## Probes` lines prove operations and "Rule for Lx" lines bind leaves).
- Leaf shapes: `/home/ivan/.claude/skills/chart-issues/assets/shapes.md` ("Leaf files", "Preflight and validation") and `standing-design.md`.
- Framework code the leaves change, under `.claude/`.

## Known and not to flag
- L4's paid-plan check (`GET /accounts/{id}/subscriptions`) is unproven until the operator adds Billing Read to the build token. The whole epic is held on it.
- emdash-build decisions D1-D4 (agent passkey setup claim, no Settings > Email step, throwaway Editor moved to client-acceptance, wrangler pin 4.143.1) await operator OK.

## Check each leaf
1. Every done-criterion can be done and proven inside the leaf's ownership and blocked-by.
2. Every external operation named in a brief or design has a matching OPERATIONS.md row that cites a real fork Probe line. Flag any cited line that doesn't prove the operation as named (method, path, flags, identity).
3. Every Taken decision and Rule for Lx that applies is in the design verbatim, or explicitly excluded with a reason.
4. Cross-leaf promises have an owner whose brief accepts them. Check especially what L6-L13 call from L4 `emdash-deploy-profile` and L5 `emdash-access-gate` (names, signatures, fields) against what L4 and L5 export. blocked-by holds only real prerequisites.
5. Named files, functions and interfaces exist in the framework code, or the leaf creates them.
6. No criterion or owned surface touches `issues/`. Credentials sections name every env value the leaf needs.

## Output
Write `slots/leaf-review-B.md`, under 150 lines. Only disagreements, each with: leaf, file and line or criterion number, what is wrong, evidence (file:line or fork Probe line), the fix you propose. Say "no disagreement" for a leaf you accept. Then print `leafreviewfinished`.
