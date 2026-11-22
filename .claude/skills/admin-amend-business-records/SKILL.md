---
name: admin-amend-business-records
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Planning stub for red runs. Replaced by the full skill in the product commit.
model: claude-opus-5-5
effort: medium
tools: Read, Edit, Glob, Grep, Bash
output-type: log
workspace: admin
context: fork
allowed-tools: [Read, Edit, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: amends
      type: array
      description: "stub"
---

# admin-amend-business-records

Planning stub.
