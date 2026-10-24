from pathlib import Path
import tempfile,re,os
root=Path.cwd()
out=Path(tempfile.mkdtemp(prefix='dilutor-review-',dir=os.environ['TMPDIR']))
for name in ['verify-network','predeploy-dilutor-swap']:
 p=root/'.claude/skills/write-satellite-content/test'/f'{name}.test.ts'
 s=p.read_text()
 s=re.sub(r"from '([^']+)'",lambda m:"from '"+str((p.parent/m[1]).resolve())+"'" if m[1].startswith('.') else ("from '"+str(root/'node_modules/js-yaml/index.js')+"'" if m[1]=='js-yaml' else m[0]),s)
 s=s.replace("path.resolve(import.meta.dir, '..', '..', '..', '..')",repr(str(root)))
 if name=='verify-network':
  addition="""
    const ledgerAfter = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8'));
    ledgerAfter.update_cycles[0].sites[0].ideas.push(pendingIdea({kind:'dilutor_refresh', idea_id:'idea-d2', replace_url:NEW_A, candidate_urls:[NEW_B]}));
    writeJson(path.join(repo.control, 'ledger.json'), ledgerAfter);
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d2', {
      cycle_id:'cycle-1', idea_id:'idea-d2', candidate_urls:[NEW_B],
      judged_sources:[{slug:'page-01', body_sha256:pageHash(repo,'site-1','page-01')}],
      dilutor_url:NEW_B, session_id:'session-2', tool_use_id:'toolu-2'
    });
    const secondVerify=await runVerify(repo,handoff);
    expect(secondVerify.code,secondVerify.stderr).toBe(0);
    const secondUnit=readRepairs(repo).repairs.find(e=>e.unit_id==='site-1/page-01')!;
    const secondBody=finalBody.replace(NEW_A,NEW_B);
    writeFile(path.join(contentDir(repo,'site-1'),'bodies','page-01.body.md'),secondBody);
    writeEvidence(repo,'site-1','page-01',{
      bodyHash:sha256(secondBody), judgmentsHash:sha256(secondBody), judgments:judgmentsFor(secondBody),
      ideaIds:['idea-d1','idea-d2'],cycleId:'cycle-1'
    });
    const secondAsm=await runScript(repo,ASSEMBLE,[repairSpecAbs(repo,secondUnit),path.join(contentDir(repo,'site-1'),'bodies','page-01.body.md')]);
    expect(secondAsm.code,'second swap assembly: '+secondAsm.stdout+secondAsm.stderr).toBe(0);
"""
  pos=s.rfind('  });\n});')
  s=s[:pos]+addition+s[pos:]
 else:
  marker="    const result = await runOpener(repo, OLD_URL);"
  addition="""
    const seeded = readLedger(repo) as any;
    seeded.phase_log=[{site_id:'site-3',phase:'09-deploy',status:'completed',started_at:'2026-10-01T00:00:00Z',completed_at:'2026-10-01T00:00:00Z',input_hash:'a'.repeat(64),output_hash:'b'.repeat(64),deliverables:[],error:null}];
    seeded.update_cycles=[{cycle_id:'cadence-live',opened_at:'2026-10-01T00:00:00Z',gate_intent:null,sites:[{site_id:'site-3',state:'open',suggestions_sha256:'a'.repeat(64),baseline_revision:'a'.repeat(64),baseline_dist_tree_hash:'b'.repeat(64),ideas:[{idea:{kind:'dilutor_refresh',idea_id:'cadence-existing',replace_url:OTHER_URL,candidate_urls:[NEW_C]},outcome:{status:'pending'},planned_slug:null}]}]}];
    writeJson(path.join(repo.control,'ledger.json'),seeded);
"""
  s=s.replace(marker,addition+marker,1)
  start=s.index('    const ledger = readLedger(repo);',s.index(addition))
  end=s.index("  });",start)
  s=s[:start]+"""    const appended=lastCycle(repo).sites.find(s=>s.site_id==='site-1')!;
    expect(appended.ideas.length,JSON.stringify(lastCycle(repo))).toBe(1);
"""+s[end:]
 (out/f'{name}.test.ts').write_text(s)
import subprocess
statuses=[]
try:
 for name,pattern in [('predeploy-dilutor-swap','criterion 1'),('verify-network','dilutor swap')]:
  result=subprocess.run(['bun','test',str(out/f'{name}.test.ts'),'-t',pattern])
  statuses.append(result.returncode)
  print(name,'exit',result.returncode,flush=True)
finally:
 import shutil
 shutil.rmtree(out)
raise SystemExit(max(statuses))

