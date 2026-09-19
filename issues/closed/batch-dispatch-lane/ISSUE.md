# Issue: batch-dispatch-lane
- [batch-log-contract](batch-log-contract/brief.md): generators build lane-valid log names and refuse to publish on any failure; batch logs carry the standard frontmatter; an acknowledged read suppresses a pending entry that could never clear
- [batch-read-inputs](batch-read-inputs/brief.md): every batch item names its concrete read files for creation, review and repair; the generator validates them before publishing
- [batch-startup-permissions](batch-startup-permissions/brief.md): the three batch worker skills declare Bash so their startup line runs when invoked directly
