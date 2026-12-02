# Brief: test-isolation leaf review

Read as the implementer of this leaf: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f35e4ea9-2886-45d3-8e68-e38d40ccf1ae/scratchpad/drafts/test-isolation/ISSUE.md, /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/f35e4ea9-2886-45d3-8e68-e38d40ccf1ae/scratchpad/drafts/test-isolation/test-run-isolation/brief.md, design.md, readiness.yaml and state.yaml. The decisions behind it are in /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/forks/test-isolation.md `## Findings` and `## Taken`.

Report only disagreements with evidence (a file, a probe or a quoted line):

- a criterion that cannot be met inside the owned surfaces;
- a criterion that names a test file, an assertion or a test count, or claims repo health;
- a binding decision with no home in the design;
- a fact in the design that is wrong against the live code;
- a missing consumer of a changed state;
- a cover or site list entry that is missing or wrong.

Do not re-open a pick. Probes run in the background in a scratch folder outside the checkout, with no visible window.

Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-isolation/slots/leaf-review-<your slot letter>.md ("no disagreements" is valid), then run:

hc send t1xr "done <your slot letter>: <absolute return path>"
