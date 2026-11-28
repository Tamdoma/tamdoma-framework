# Leaf review brief: satellite-fit-checks

A drafted four standalone issues, one leaf each, for framework (main 5351fc6f3f). Drafts (not yet in issues/open):

- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f908bfb7-4476-4473-948d-0c224c33bf51/scratchpad/leaves/contact-forms-take-a-message/ (#866)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f908bfb7-4476-4473-948d-0c224c33bf51/scratchpad/leaves/link-states-stay-readable/ (#867)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f908bfb7-4476-4473-948d-0c224c33bf51/scratchpad/leaves/photo-rule-judges-anatomy/ (#869)
- /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f908bfb7-4476-4473-948d-0c224c33bf51/scratchpad/leaves/homepage-art-fits-subject/ (#870)

Each holds ISSUE.md and <leaf>/brief.md, design.md, readiness.yaml, state.yaml. Designs copy the fork Taken sections verbatim (the forks under /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-fit-checks/forks/, including their final-shape corrections) and the standing design at /home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md.

Task: read each leaf as its implementer and name only concrete defects:
1. A done-criterion that cannot be met within the leaf's owned surfaces, or rests on machinery missing on main.
2. A criterion naming a test file, assertion or test count, a count or keyword standing in for a model's choice, or a repo-health claim outside the leaf.
3. A binding decision (Taken text) with no home in brief or architecture, or a design line contradicting it.
4. A consumer (file and function) of a changed state the architecture misses, or code called reusable without its preconditions checked.
5. A paid or external operation with no grant or no recorded proof, or a proof's limits that a criterion silently relies on.
6. A wrong path, function name or fact (cite what you read).

Do not re-argue picks; dissents are recorded. Say "none" for a leaf with no defect.

Reading rule: read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

Return: write /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-fit-checks/slots/leaf-review-<your slot letter>.md, then run `hc send t1xr "done <your slot letter>: <your return path>"`.
