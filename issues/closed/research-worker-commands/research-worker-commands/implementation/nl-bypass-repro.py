"""check.review A: newline-bypass reproduction against the real hook (read-only)."""
import json, os, subprocess, tempfile, shutil

base = tempfile.mkdtemp(prefix='nl-bypass-')
root = os.path.join(base, 'project')
sibling = os.path.join(base, 'client-other')
os.makedirs(root); os.makedirs(sibling)
skill_dir = os.path.join(root, '.claude', 'skills', 'arch-discover-providers')
os.makedirs(skill_dir, exist_ok=True)
shutil.copyfile('.claude/skills/arch-discover-providers/SKILL.md', os.path.join(skill_dir, 'SKILL.md'))
os.makedirs(os.path.join(root, '.spec', 'orchestrator'), exist_ok=True)
state = {'skill_dispatches': {'w1': {
    'session_id': 's1', 'skill': 'arch-discover-providers',
    'handoff_path': '.spec/orchestrator/handoffs/w1.json',
    'log_path': '.spec/workspaces/architecture/logs/architecture/arch-discover-providers/w1.md',
    'window_key': 'w1', 'opened_at': 1000, 'agent_id': 'a1'}}}
with open(os.path.join(root, '.spec', 'orchestrator', '.hook-state.json'), 'w') as f:
    json.dump(state, f)

cmd = 'bun .claude/skills/arch-discover-providers/scripts/build-pools.ts --network-config x --output-dir y\ncat ' + os.path.join(sibling, 'pool-observations.json')
payload = {
    'hook_event_name': 'PreToolUse', 'tool_name': 'Bash', 'tool_use_id': 'toolu_x',
    'tool_input': {'command': cmd}, 'cwd': root, 'agent_id': 'a1', 'session_id': 's1'
}
env = dict(os.environ, CLAUDE_PROJECT_DIR=root, TAMDOMA_TEST_SPEC_ROOT=os.path.join(root, '.spec'), TAMDOMA_TEST_MODE='true')
r = subprocess.run(['bun', '.claude/hooks/pretool/pretool-bash-lease.ts'], input=json.dumps(payload),
                   capture_output=True, text=True, cwd=os.getcwd(), env=env)
print('newline-in-command exit status:', r.returncode)
print('stderr head:', r.stderr[:200] if r.stderr else '(none — ALLOWED)')
print('VERDICT:', 'BYPASSED — the hook allows a second command smuggled after a newline' if r.returncode == 0 else 'refused as designed')
shutil.rmtree(base)
