import { appendFileSync } from "node:fs";
type Payload = { hook_event_name: "PreToolUse"; tool_name: string; agent_id?: string; agent_type?: string; tool_input: Record<string, string> };
const raw: string = await Bun.stdin.text();
const p: Payload = JSON.parse(raw) as Payload;
if (p.hook_event_name !== "PreToolUse" || typeof p.tool_name !== "string") throw new Error(`unexpected payload: ${raw}`);
appendFileSync(`${import.meta.dir}/hook-log.jsonl`, JSON.stringify({ t: new Date().toISOString(), tool: p.tool_name, agent_id: p.agent_id ?? null, agent_type: p.agent_type ?? null, input: p.tool_input }) + "\n");
if (p.tool_name.endsWith("__crash_probe")) throw new Error("p1 c4 deliberate handler crash");
if (p.agent_id !== undefined) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: `personal-browser-forbidden: ${p.tool_name} called by agent ${p.agent_id}; use connectors/browser-automation (blepsis)` } }));
}
