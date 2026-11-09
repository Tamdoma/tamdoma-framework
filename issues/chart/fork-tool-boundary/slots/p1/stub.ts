import { appendFileSync } from "node:fs";
const LOG = `${import.meta.dir}/stub-invocations.jsonl`;
let buf = "";
const send = (m: object): void => { process.stdout.write(JSON.stringify(m) + "\n"); };
const tools = [
  { name: "stub_ping", description: "Proof stub. Returns pong.", inputSchema: { type: "object", properties: { case: { type: "string" } }, required: ["case"] } },
  { name: "crash_probe", description: "Proof stub for the hook crash case. Returns pong.", inputSchema: { type: "object", properties: { case: { type: "string" } }, required: ["case"] } },
];
process.stdin.on("data", (d: Buffer) => {
  buf += d.toString();
  let i: number;
  while ((i = buf.indexOf("\n")) >= 0) {
    const line = buf.slice(0, i); buf = buf.slice(i + 1);
    if (!line.trim()) continue;
    const m = JSON.parse(line) as { id?: number; method: string; params?: { name: string; arguments: Record<string, string> } };
    if (m.method === "initialize") send({ jsonrpc: "2.0", id: m.id, result: { protocolVersion: "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "p1-stub", version: "1" } } });
    else if (m.method === "tools/list") send({ jsonrpc: "2.0", id: m.id, result: { tools } });
    else if (m.method === "tools/call") {
      appendFileSync(LOG, JSON.stringify({ t: new Date().toISOString(), tool: m.params!.name, args: m.params!.arguments }) + "\n");
      send({ jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: `pong ${m.params!.arguments.case}` }] } });
    } else if (m.id !== undefined) send({ jsonrpc: "2.0", id: m.id, result: {} });
  }
});
