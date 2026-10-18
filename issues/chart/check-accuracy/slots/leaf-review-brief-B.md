# Slot B leaf review: check-accuracy

Read as the implementer of each leaf. Drafts live in `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/ca/`: `EPIC.md`, and per leaf `<leaf>/ISSUE.md`, `brief.md`, `design.md`, `readiness.yaml`. The leaves are coverage-roles, meta-summary-table, template-faq-headings, schema-guide-types, font-variables, noindex-dist-root, mockup-dependency-kinds, motion-probe-scroll, component-loader, gate-anchors-labels, media-identity, fidelity-wrapper-root, extracted-entries and body-links. Only extracted-entries is blocked, by component-loader, gate-anchors-labels and coverage-roles. Each leaf's `sources` will be its own seed only.

Binding inputs: `issues/chart/check-accuracy/CHART.md`, `slots/forks-merged.md`, your `slots/forks-rebuttal-B.md`, and the four fork files under `forks/`. The standing design is `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

Check each leaf for:
1. A done-criterion that cannot be met inside the leaf's owned surfaces and dependencies, or that names a test file, assertion or test count.
2. A binding decision from the fork files, the merge or your rebuttal (R1-R3) with no home or a wrong home.
3. A real good case whose provenance does not hold (open the cited recording's `meta.json`, `evidence.json` or README), or a synthetic case not labelled synthetic.
4. A consumer of a changed state that the design misses.
5. A criterion that would need proof machinery absent on main.

Return only disagreements, each with the leaf, the draft file and line, the evidence (path:line), and the exact change wanted. Say "agree" for a leaf with none. Do not edit the drafts or any repo file. Do not read `.env*` files or `.spec/orchestrator`, and pass `--exclude='.env*'` to any recursive grep.

Write the result to `issues/chart/check-accuracy/slots/leaf-review-B.md`.
