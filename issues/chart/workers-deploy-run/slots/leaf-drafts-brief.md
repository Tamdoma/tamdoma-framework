# Leaf drafts review: workers-deploy-run

You are reviewing seven leaf contracts as the implementer who will build them. The operator approved this tree on 2026-10-16 (lifecycle route, debate no). Do not edit the drafts or any repo file. Write only your return file. Run no live call.

Drafts (scratchpad, read-only for you):
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/wdr-leaves/workers-deploy-run/
- EPIC.md and one ISSUE.md per issue folder
- L1 review-deploy-dispatch/review-deploy-route (#183, blocked-by none)
- L2 prep-registry/prep-registry-check (#177, none)
- L3 bring-up-source/bring-up-source-proof (#178, none)
- L4 bring-up-source/pinned-builds (#178, bring-up-source-proof)
- L5 zone-optional/no-zone-yet (#251, none)
- L6 prep-outputs/prep-docs (#176, #254, none)
- L7 prep-outputs/headers-single-writer (#176, #254, none)
Each leaf has brief.md, design.md (fork Taken sections copied verbatim, then Standing design and Leaf architecture), readiness.yaml and state.yaml.

Locked context: the fork files in issues/chart/workers-deploy-run/forks/ (Taken sections are binding; Findings hold the 2026-10-16 probes P1, P1b, P-headers and the dated A checks that correct binding wording). Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Repo at main 84a74f148 (verbatim binding line numbers are from 3bbc65b06; deploy-core.ts has moved since).

Check, per leaf:
1. Can you implement it without guessing? Name any missing contract, wrong path, wrong function, or wrong line you find in the repo at 84a74f148.
2. Does a done-criterion contradict a Taken line, miss a binding line that belongs to this leaf, or test something another leaf owns?
3. Is any done-criterion unprovable with the test location the design names, or does it need machinery that does not exist?
4. Is a blocked-by missing or unnecessary? Parallel leaves editing the same file are allowed.

Open points for your view:
- L3: which halt code a dirty tree or a missing `repo_subdirectory` tree should use (an existing code or a new one), and whether `installLiveBringUpStubs` (it replaces every `Bun.spawn`) leaves a workable proof path for criteria 1 to 3 without new machinery.
- L4 criterion 3 (a new local commit during the build does not change the recorded `live_commit_sha`): provable with the named tools?
- L7 criterion 5: which existing EmDash tests already assert the written header map and the malformed halt.

Return: disagreements and gaps only, each with leaf, file, the exact draft line, your evidence (repo path:line or doc URL) and the change you propose. No restatement of what is fine. Write it to:
- slot B: issues/chart/workers-deploy-run/slots/leaf-drafts-B.md
- slot C: issues/chart/workers-deploy-run/slots/leaf-drafts-C.md
