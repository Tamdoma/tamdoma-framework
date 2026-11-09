// Prints per-call outcomes from run.jsonl without any tool result text.
import { readFileSync } from "node:fs";
type Block = { type: string; id?: string; name?: string; tool_use_id?: string; is_error?: boolean; content?: string | { type: string; text?: string }[] };
type Line = { type: string; subtype?: string; parent_tool_use_id?: string | null; message?: { content: Block[] | string }; mcp_servers?: { name: string; status: string }[]; permissionMode?: string; claude_code_version?: string; total_cost_usd?: number };
const lines: Line[] = readFileSync(`${import.meta.dir}/run.jsonl`, "utf8").trim().split("\n").map((l: string): Line => JSON.parse(l) as Line);
const uses = new Map<string, { name: string; parent: string | null }>();
const out: object[] = [];
for (const l of lines) {
  if (l.subtype === "init") out.push({ init: { chrome: l.mcp_servers?.find((s) => s.name === "claude-in-chrome")?.status ?? "absent", permissionMode: l.permissionMode, version: l.claude_code_version } });
  if (l.type === "result") out.push({ cost: l.total_cost_usd });
  const content = l.message?.content;
  if (!Array.isArray(content)) continue;
  for (const b of content) {
    if (b.type === "tool_use") uses.set(b.id!, { name: b.name!, parent: l.parent_tool_use_id ?? null });
    if (b.type === "tool_result") {
      const u = uses.get(b.tool_use_id!);
      if (!u || !u.name.startsWith("mcp__claude-in-chrome__")) continue;
      const text: string = typeof b.content === "string" ? b.content : (b.content ?? []).map((c) => c.text ?? "").join("");
      out.push({ tool: u.name, in_subagent: u.parent !== null, is_error: b.is_error ?? false, length: text.length, error_text: b.is_error ? text.slice(0, 300) : null });
    }
  }
}
console.log(JSON.stringify(out, null, 1));
