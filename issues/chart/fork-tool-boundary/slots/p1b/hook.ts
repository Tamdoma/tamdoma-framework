import { appendFileSync } from "node:fs";
type Payload = { hook_event_name: "PreToolUse"; tool_name: string; agent_id?: string; agent_type?: string };
const raw: string = await Bun.stdin.text();
const p: Payload = JSON.parse(raw) as Payload;
if (p.hook_event_name !== "PreToolUse" || typeof p.tool_name !== "string") throw new Error("unexpected payload");
appendFileSync(`${import.meta.dir}/hook-log.jsonl`, JSON.stringify({ t: new Date().toISOString(), tool: p.tool_name, agent_id: p.agent_id ?? null, agent_type: p.agent_type ?? null }) + "\n");
if (p.tool_name === "mcp__claude-in-chrome__shortcuts_list") throw new Error("p1b c4 deliberate handler crash");
if (p.agent_id !== undefined) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: `personal-browser-forbidden: ${p.tool_name} called by agent ${p.agent_id}; use connectors/browser-automation (blepsis)` } }));
}
