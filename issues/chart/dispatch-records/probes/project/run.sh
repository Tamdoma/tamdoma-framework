#!/bin/bash
cd /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj
run() { name=$1; shift; export PROBE_LOG=/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/$name.log; : > $PROBE_LOG; timeout 180 claude -p "$@" --setting-sources project --model claude-haiku-5-5 --output-format json > /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/$name.out 2> /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/$name.err; echo "$name exit=$?" >> /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/runs.txt; }
: > /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/runs.txt
run p1-typed "/probe-skill hello"
PROBE_BLOCK=1 run p2-typed-block "/probe-skill hello"
run p3-subagent "Use the Agent tool once to launch a general-purpose subagent with the prompt 'Reply OK and nothing else.' Then reply DONE." --allowedTools Agent
run p4-denied-skill "Call the Skill tool with skill probe-skill and args x. If the call is refused, reply REFUSED." --permission-mode dontAsk
