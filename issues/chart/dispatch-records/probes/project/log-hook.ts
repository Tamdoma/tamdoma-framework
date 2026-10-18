const event = process.argv[2] ?? 'unknown';
const raw = await Bun.stdin.text();
const input = JSON.parse(raw) as Record<string, unknown>;
const keep = ['hook_event_name','session_id','transcript_path','tool_name','tool_use_id','agent_id','agent_type','agent_transcript_path','command_name','command_args','command_source','expansion_type','stop_hook_active','permission_mode'];
const row: Record<string, unknown> = { event, at: new Date().toISOString() };
for (const k of keep) if (k in input) row[k] = input[k];
if ('background_tasks' in input) row.background_tasks = input.background_tasks;
if (typeof input.last_assistant_message === 'string') row.last_assistant_message = (input.last_assistant_message as string).slice(0, 200);
if (typeof input.prompt === 'string') row.prompt = (input.prompt as string).slice(0, 200);
if (input.tool_response !== undefined) row.tool_response = JSON.stringify(input.tool_response).slice(0, 400);
if (typeof input.transcript_path === 'string') {
  const dir = (input.transcript_path as string).replace(/\.jsonl$/, '') + '/subagents';
  const metas: Record<string, unknown> = {};
  const fs = await import('node:fs');
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.meta.json')) {
    const m = JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8')) as Record<string, unknown>;
    metas[f.replace(/^agent-|\.meta\.json$/g, '')] = { finished: m.finished, parent: m.parentAgentId ?? null };
  }
  row.metas = metas;
}
const log = process.env.PROBE_LOG as string;
(await import('node:fs')).appendFileSync(log, JSON.stringify(row) + '\n');
if (event === 'UserPromptExpansion' && process.env.PROBE_BLOCK === '1') {
  console.log(JSON.stringify({ decision: 'block', reason: 'probe: typed skill refused, dispatch through the Skill tool' }));
}
