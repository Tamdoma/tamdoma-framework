import json, subprocess, base64, sys
R="MDConsultingNY/new-beauty-company-aesthetics"
N="seo/satellite-network/new-beauty-st-johns-fl-2026-11"
def get(path, ref):
    out=subprocess.run(["gh","api",f"repos/{R}/contents/{path}?ref={ref}","--jq",".content"],capture_output=True,text=True)
    if out.returncode: return None
    return json.loads(base64.b64decode(out.stdout))
def commits(path):
    out=subprocess.run(["gh","api",f"repos/{R}/commits?path={path}&per_page=40","--jq",".[].sha"],capture_output=True,text=True,check=True)
    return out.stdout.split()[::-1]
flips=[(4,"home",None),(9,"home",None),(6,"microneedling-prp-recovery-timeline",None),(10,"hormone-therapy-providers-what-weigh",None),(11,"home",None),(12,"home",None),(13,"home",None),(14,"home",None),(15,"home",None),(14,"medical-weight-loss-programs",None)]
for site,slug,_ in flips:
    rp=f"{N}/site-{site}/08-review/site-review.json"; pp=f"{N}/site-{site}/06-images/photos.json"
    hist=[]
    for c in commits(rp):
        r=get(rp,c)
        if not r: continue
        for v in r.get("photos") or []:
            if v["asset_href"].startswith(f"/assets/{slug}."):
                hist.append((c,v["asset_href"],v["rule_version"],v["result"],v["entry_index"]))
    # find pass->fail with same href
    for i in range(1,len(hist)):
        a,b=hist[i-1],hist[i]
        if a[3]=="pass" and b[3]=="fail" and a[1]==b[1] and a[2]==b[2]:
            pa,pb=get(pp,a[0]),get(pp,b[0])
            def ctx(p,idx):
                e=p["entries"][idx]; return (e["page"],e["file"],e["placement"],e["target"],p["_content_hashes"][e["page"]][:12])
            ca,cb=ctx(pa,a[4]),ctx(pb,b[4])
            print(f"site-{site} {a[1]} pass@{a[0][:9]} fail@{b[0][:9]} same_context={ca==cb} {ca if ca==cb else (ca,cb)}")
            break
    else:
        print(f"site-{site} {slug}: no same-href pass->fail found in {len(hist)} versions")
