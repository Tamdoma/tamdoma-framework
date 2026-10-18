---
name: probe-fork
description: Probe forked skill for a hook check. Launches one background child and waits for it.
context: fork
---
1. Use the Agent tool with run_in_background set to true to launch one general-purpose subagent with this prompt: "Use the Bash tool three separate times to run `ls /usr/bin | wc -l`, then reply CHILD-DONE."
2. End your turn and wait. Do not poll.
3. When the child's result arrives, write the text FORK-DONE to the file probe-fork-done.txt in the current directory with the Write tool, then finish with the reply FORK-DONE.
