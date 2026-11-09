import { appendFileSync } from "node:fs";
type Payload = { hook_event_name: "PreToolUse"; tool_name: string; agent_id?: string };
const p: Payload = JSON.parse(await Bun.stdin.text()) as Payload;
appendFileSync(`${import.meta.dir}/hook-log.jsonl`, JSON.stringify({ t: new Date().toISOString(), tool: p.tool_name, agent_id: p.agent_id ?? null }) + "\n");
throw new Error("p1c c4 deliberate handler crash");
