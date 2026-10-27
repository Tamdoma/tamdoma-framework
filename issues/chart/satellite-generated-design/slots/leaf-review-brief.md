# Leaf review brief: satellite-generated-design

Read as the implementer who must make each criterion pass. Drafts (one folder per leaf, each with brief.md, design.md, readiness.yaml, state.yaml) plus ISSUE.md:
/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4d737fc0-e0eb-45da-b809-baebc10805ce/scratchpad/leaves/

Decisions are settled in issues/chart/satellite-generated-design/forks/*.md (Taken sections) and must not be reopened. The operator forbade paid test runs (forks/cost-proof.md).

Return disagreements only, each with the leaf, the line, what is wrong or missing, and evidence (path:line from this repo). Look for:
- a criterion that cannot pass within the leaf's ownership and blocked-by
- a cross-leaf promise with no owner, or an owner that does not accept it
- a binding decision with no home
- a consumer of changed state that is missing (file and function)
- a criterion that names a test file, assertion or test count, or a removal that breaks an existing caller not listed
- wrong facts about the current code

Do not restate agreement. Do not edit the drafts. Keep under 900 words. Write the return to the path named in the prompt.
