---
name: probe-nest
description: Probe forked skill for a hook check. Launches one background child that launches its own background grandchild.
context: fork
---
1. Use the Agent tool with run_in_background set to true to launch one general-purpose subagent with this prompt: "Use the Agent tool with run_in_background set to true to launch one general-purpose subagent with the prompt 'Use the Bash tool three separate times to run `sleep 4 && ls /usr/bin | wc -l`, then reply GRAND-DONE.' Then end your turn and wait without polling. When its result arrives, reply CHILD-DONE."
2. End your turn and wait. Do not poll.
3. When the child's result arrives, finish with the reply NEST-DONE.
