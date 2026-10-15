# Leaf drafts review: form-uploads

You are reviewing six leaf contracts as the implementer who will build them. The operator approved this tree on 2026-10-15 (lifecycle route, debate no). Do not edit the drafts or any repo file. Write only your return file.

Drafts (scratchpad, read-only for you):
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/form-uploads-drafts/form-uploads/
- EPIC.md, botpoison-csp/ISSUE.md, drawing-uploads/ISSUE.md
- L1 botpoison-csp/botpoison-csp-origins (blocked-by none)
- L2 drawing-uploads/upload-kit (none)
- L3 drawing-uploads/upload-form-declaration (upload-kit)
- L4 drawing-uploads/upload-deploy-record (upload-kit, upload-form-declaration)
- L5 drawing-uploads/upload-deploy-config (upload-deploy-record)
- L6 drawing-uploads/upload-scope-guards (upload-deploy-record)
Each leaf has brief.md, design.md (fork Taken sections copied verbatim, then Standing design and Leaf architecture), readiness.yaml and state.yaml.

Locked context: the fork files in issues/chart/form-uploads/forks/ (Taken sections are binding, Findings hold the 2026-10-15 proofs). Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.

Check, per leaf:
1. Can you implement it without guessing? Name any missing contract, wrong path, wrong function, or wrong line you find in the repo at 28d1f011c.
2. Does a done-criterion contradict a Taken line, miss a binding line that belongs to this leaf, or test something another leaf owns?
3. Is any done-criterion unprovable with the test location the design names, or does it need machinery that does not exist?
4. Is a blocked-by missing or unnecessary?

One open question for your view: L3 done-criterion 1 is held for the operator. forms-provision is a model instruction, so proving it picks the attachment field needs a real run through `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (claude -p sessions, Formspark reads on retained fixture DflCxYxDi). The alternative is doc-contract proof only, as the closed source-fields leaf did. Say which you would choose and why, and whether adding two case rows to that runner extends machinery.

Return: disagreements and gaps only, each with leaf, file, the exact draft line, your evidence (repo path:line or doc URL) and the change you propose. No restatement of what is fine. Write it to:
- slot B: issues/chart/form-uploads/slots/leaf-drafts-B.md
- slot C: issues/chart/form-uploads/slots/leaf-drafts-C.md
