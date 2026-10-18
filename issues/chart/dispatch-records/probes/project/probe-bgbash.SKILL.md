---
name: probe-bgbash
description: Probe forked skill that waits on a background Bash task.
context: fork
---
1. Use the Bash tool with run_in_background set to true to run `sleep 12 && echo BG-DONE`.
2. End your turn and wait. Do not poll.
3. When the task's completion notification arrives, finish with the reply BASH-FORK-DONE.
