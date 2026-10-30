import os, pathlib, re, tempfile
root=pathlib.Path.cwd()
original=root/'.claude/skills/write-satellite-content/test/verify-network.test.ts'
source=original.read_text()
source=re.sub(r"from '([^']+)'",lambda m:"from '"+(str((original.parent/m[1]).resolve()) if m[1].startswith('.') else str(root/'node_modules/js-yaml') if m[1]=='js-yaml' else m[1])+"'",source)
source=source.replace("const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');",'const WORKTREE = '+repr(str(root))+';')
cases=r'''
    const rf = () => ({finding:'same opening framing',pages:[COLLIDING('site-1','page-01','site-1 field notes'),COLLIDING('site-2','page-01','site-2 field notes')]});
    async function two(repo:RepoFixture,h:string):Promise<void>{
      expect((await firstWave(repo,h,rf())).code).toBe(0);
      writeVerdict(repo,'findings',[{...rf(),reference:0}]);
      expect((await runVerifyOnce(repo,h)).code).toBe(0);
    }
    async function bound(repo:RepoFixture,h:string):Promise<void>{
      await two(repo,h);
      writeVerdict(repo,'findings',[{...rf(),reference:0}]);
      expect((await runVerifyOnce(repo,h)).stderr).toContain('VERIFY_COPY_BOUND');
    }
    function edit(repo:RepoFixture):void{
      writePage(repo,'site-1','page-01','article','site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo,'site-1','page-01');
      writeWeaveManifest(repo,'site-1',[{slug:'page-01',kind:'article',judgments:[],links:[]}]);
    }
    test('REVIEWB F1 bound includes new findings',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await two(r,h);
      edit(r);await runVerifyOnce(r,h);
      writeVerdict(r,'findings',[{finding:'rewrite created another collision',pages:[COLLIDING('site-1','page-01','site-1 changes its opening'),COLLIDING('site-2','page-01','site-2 field notes')]}]);
      const o=await runVerifyOnce(r,writeGateHandoff(r,'gate-3'));
      console.log('F1',JSON.stringify({code:o.code,stderr:o.stderr,rounds:readCopyState(r)!.rounds}));
      expect(o.stderr).toContain('VERIFY_COPY_BOUND');
    });
    test('REVIEWB F2 baseline advances every judged pass',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);
      expect((await firstWave(r,h,rf())).code).toBe(0);
      edit(r);await runVerifyOnce(r,h);writeVerdict(r,'pass',[]);
      expect((await runVerifyOnce(r,h)).code).toBe(0);
      writeVerdict(r,'findings',[{finding:'new finding after an unchanged judged pass',pages:[COLLIDING('site-1','page-01','site-1 changes its opening')]}]);
      const o=await runVerifyOnce(r,h);
      console.log('F2',JSON.stringify({code:o.code,stderr:o.stderr,rounds:readCopyState(r)!.rounds}));
      expect(o.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
    });
    test('REVIEWB F3 kept references allow rewritten directions',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);
      expect((await firstWave(r,h,rf())).code).toBe(0);
      const f=rf();writeVerdict(r,'findings',[{...f,reference:0,pages:f.pages.map(p=>({...p,direction:'rewritten target for '+p.site_id}))}]);
      const o=await runVerifyOnce(r,h);console.log('F3',JSON.stringify(o));expect(o.code).toBe(0);
    });
    test('REVIEWB F4 consumed acceptance voids after later edit',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await bound(r,h);
      const d=writeDecisions(r,[{reference:'f0',choice:'accept',reason:'approved current copy'}]);
      expect((await runVerifyOnce(r,h,d)).code).toBe(0);
      edit(r);await runVerifyOnce(r,h);writeVerdict(r,'findings',[{...rf(),reference:0}]);
      const o=await runVerifyOnce(r,h);console.log('F4',JSON.stringify({code:o.code,stderr:o.stderr,repairs:readRepairs(r).repairs}));expect(o.code).toBe(1);
    });
    test('REVIEWB F5 repair again replay is a no-op',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await bound(r,h);
      const d=writeDecisions(r,[{reference:'f0',choice:'repair_again'}]);
      expect((await runVerifyOnce(r,h,d)).code).toBe(0);
      const o=await runVerifyOnce(r,h,d);console.log('F5',JSON.stringify(o));expect(o.code).toBe(0);
    });
    test('REVIEWB F6 repair again allows one additional wave only',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await bound(r,h);
      const d=writeDecisions(r,[{reference:'f0',choice:'repair_again'}]);
      expect((await runVerifyOnce(r,h,d)).code).toBe(0);
      writeVerdict(r,'findings',[{...rf(),reference:0}]);
      const o=await runVerifyOnce(r,h);console.log('F6',JSON.stringify({code:o.code,stderr:o.stderr,rounds:readCopyState(r)!.rounds,repairs:readRepairs(r).repairs.map(x=>x.unit_id)}));expect(o.code).toBe(1);
    });
    test('REVIEWB F7 nested invalid state names discard recovery',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);
      expect((await firstWave(r,h,rf())).code).toBe(0);
      writeCopyState(r,{...readCopyState(r)!,awaiting:[{}]});writeVerdict(r,'pass',[]);
      const o=await runVerifyOnce(r,h);console.log('F7',JSON.stringify(o));
      expect(o.stderr).toContain('VERIFY_COPY_STATE_INVALID');expect(o.stderr).toContain('discard state');
    });
    test('REVIEWB F8 accepted reference cannot accept a later finding',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await seedResidual(r,h);
      const d=writeDecisions(r,[{reference:'f0',choice:'accept',reason:'approved peer residual'}]);
      expect((await runVerifyOnce(r,h,d)).code).toBe(0);
      edit(r);await runVerifyOnce(r,h);
      const later={finding:'different collision on rewritten affected page',pages:[COLLIDING('site-1','page-01','site-1 changes its opening')]};
      writeVerdict(r,'findings',[later]);expect((await runVerifyOnce(r,h)).code).toBe(0);
      writeVerdict(r,'findings',[{...later,reference:0}]);
      const o=await runVerifyOnce(r,h);console.log('F8',JSON.stringify({code:o.code,stderr:o.stderr,repairs:readRepairs(r).repairs}));expect(o.code).toBe(1);
    });
    test('REVIEWB F9 accept binds residual pages only',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await seedResidual(r,h);
      const d=writeDecisions(r,[{reference:'f0',choice:'accept',reason:'approved peer residual'}]);
      edit(r);await runVerifyOnce(r,h,d);
      writeVerdict(r,'findings',[{finding:'peer colliding framing',reference:0,pages:[COLLIDING('peer-9','page-01','peer notes')]}]);
      const o=await runVerifyOnce(r,h,d);console.log('F9',JSON.stringify(o));expect(o.code).toBe(0);
    });
    test('REVIEWB F3b bound-stopped findings need no direction',async()=>{
      const r=makeRepo();copyRepo(r);const h=writeGateHandoff(r);await two(r,h);
      const f=rf();writeVerdict(r,'findings',[{...f,reference:0,pages:f.pages.map(({direction,...p})=>p)}]);
      const o=await runVerifyOnce(r,h);console.log('F3b',JSON.stringify(o));expect(o.stderr).toContain('VERIFY_COPY_BOUND');
    });
'''
needle="    test('criterion 1: the round count survives"
assert needle in source
source=source.replace(needle,cases+'\n'+needle,1)
folder=pathlib.Path(tempfile.mkdtemp(prefix='review-b-copy-',dir=os.environ.get('TMPDIR')))
file=folder/'review.test.ts'
file.write_text(source)
import shutil, subprocess
try:
    result=subprocess.run(['bun','test',str(file),'-t','REVIEWB'],cwd=root)
finally:
    shutil.rmtree(folder)
raise SystemExit(result.returncode)

