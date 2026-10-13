$ErrorActionPreference = 'Stop'
$run = 'C:\data\crawls\proof-layout-20261013'
New-Item -ItemType Directory -Force "$run\profile","$run\crawl" | Out-Null
Copy-Item 'C:\data\crawls\proof-upload-stage\technical-audit-v1.seospiderconfig' "$run\profile\"
Remove-Item -Recurse -Force 'C:\data\crawls\proof-upload-stage'
$pid0 = (Get-ChildItem 'C:\Users\Administrator\.ScreamingFrogSEOSpider\ProjectInstanceData' -Directory -ErrorAction SilentlyContinue | Measure-Object).Count
$lb = '{"@context":"https://schema.org","@type":"LocalBusiness","@id":"https://test.local/#biz","name":"Proof Clinic","address":{"@type":"PostalAddress","streetAddress":"1 Main St","addressLocality":"Town"},"openingHours":"HOURS","aggregateRating":{"@type":"AggregateRating","ratingValue":"5","reviewCount":"40"},"bogusProperty":"x"}'
$pages = @{
 '/' = "<html><head><title>Home</title><script type=`"application/ld+json`">$($lb.Replace('HOURS','Mo-Fr 09:00-17:00'))</script><script type=`"application/ld+json`">{`"@context`":`"https://schema.org`",`"@type`":`"Product`",`"offers`":{`"@type`":`"Offer`"}}</script><script type=`"application/ld+json`">{ broken json </script></head><body><a href=`"/about?x=1&amp;y=two`">a</a> <a href=`"/caf%C3%A9/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/`">b</a> <a href=`"/rdfa`">c</a> <a href=`"/micro`">d</a> <a href=`"/caf%C3%A9`">e</a></body></html>"
 '/about' = "<html><head><title>About</title><script type=`"application/ld+json`">$($lb.Replace('HOURS','Mo-Fr 08:00-18:00'))</script></head><body>about</body></html>"
 '/caf%C3%A9/a-very-long-path-segment-that-keeps-going-and-going-to-test-file-naming-limits-in-screaming-frog-page-source-exports/' = '<html><head><title>Long</title></head><body>long</body></html>'
 '/caf%C3%A9' = '<html><head><title>Cafe</title></head><body>cafe</body></html>'
 '/rdfa' = '<html><head><title>RDFa</title></head><body vocab="https://schema.org/" typeof="Organization"><span property="name">Proof Org</span><span property="telephone">555</span></body></html>'
 '/micro' = '<html><head><title>Micro</title></head><body><div itemscope itemtype="https://schema.org/Product"><span itemprop="name">Widget</span><div itemprop="aggregateRating" itemscope itemtype="https://schema.org/AggregateRating"><span itemprop="ratingValue">4.9</span><span itemprop="reviewCount">12</span></div></div></body></html>'
}
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:18765/')
$listener.Start()
$ps = [PowerShell]::Create()
$null = $ps.AddScript({ param($l,$p) while ($l.IsListening) { try { $c = $l.GetContext() } catch { break }; $k = $c.Request.RawUrl.Split('?')[0]; if ($p.ContainsKey($k)) { $b=[Text.Encoding]::UTF8.GetBytes($p[$k]); $c.Response.ContentType='text/html; charset=utf-8'; $c.Response.StatusCode=200 } else { $b=[Text.Encoding]::UTF8.GetBytes('nf'); $c.Response.StatusCode=404 }; $c.Response.OutputStream.Write($b,0,$b.Length); $c.Response.Close() } }).AddArgument($listener).AddArgument($pages)
$h = $ps.BeginInvoke()
$t = Get-Date
& 'C:\Program Files (x86)\Screaming Frog SEO Spider\ScreamingFrogSEOSpiderCli.exe' --crawl 'http://localhost:18765/' --headless --save-crawl --config "$run\profile\technical-audit-v1.seospiderconfig" --output-folder "$run\crawl" --export-tabs 'Structured Data:All,Internal:All' --bulk-export 'Structured Data:Contains Structured Data,Web:All Page Source' --save-report 'Structured Data:Validation Errors & Warnings' *> "$run\cli.log"
"exit=$LASTEXITCODE seconds=$([int]((Get-Date)-$t).TotalSeconds)"
$listener.Stop(); $ps.Dispose()
$pid1 = (Get-ChildItem 'C:\Users\Administrator\.ScreamingFrogSEOSpider\ProjectInstanceData' -Directory -ErrorAction SilentlyContinue | Measure-Object).Count
"instance-dirs before=$pid0 after=$pid1"
"--- files"; Get-ChildItem -Recurse "$run\crawl" | ForEach-Object { $_.FullName.Substring($run.Length) }
