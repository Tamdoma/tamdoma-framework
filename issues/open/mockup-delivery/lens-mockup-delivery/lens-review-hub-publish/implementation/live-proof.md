# live proof lens-review-hub-publish — 2026-10-08T02:13:58.280Z
grant: readiness.yaml grants[0]; project Lens Upload Verification only; keys held in-process, never printed
contract hub start URL: https://mockups.tamdoma.ai/lens-upload-verification/

## 1. preflight lists
GET /mockups -> 200 {"files":[]}
GET /review-links -> 200 {"reviewLinks":[]}
GET /domains -> 200 {"domains":[]}

## 2. ensure-domain
Registered partner mockup host "mockups.tamdoma.ai" (mode exact) on project 012e1556-e25e-45c8-8630-233b30214988.
{
  "ok": true,
  "action": "ensure-domain",
  "created": true,
  "projectId": "012e1556-e25e-45c8-8630-233b30214988",
  "domainId": "b3732dbf-c7a8-497a-87e0-f7b68929a150",
  "host": "mockups.tamdoma.ai",
  "mode": "exact",
  "artifact": "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish/.temp/integrations/lens/012e1556-e25e-45c8-8630-233b30214988/ensure-domain.latest.json"
}
recorded created domainId=b3732dbf-c7a8-497a-87e0-f7b68929a150

## 3. publish 1 — two-design set (index.html hub + a.html + b.html)
{
  "ok": true,
  "action": "upload",
  "projectId": "012e1556-e25e-45c8-8630-233b30214988",
  "sourceDir": "/tmp/akrogon-1000/lens-review-hub-publ-97c0cdfa8620/lens-live-f3b/set1",
  "written": [
    {
      "path": "a.html",
      "bytes": 53
    },
    {
      "path": "b.html",
      "bytes": 53
    },
    {
      "path": "index.html",
      "bytes": 163
    }
  ],
  "deleted": [],
  "remoteBefore": [],
  "remoteAfter": [
    "a.html",
    "b.html",
    "index.html"
  ],
  "batches": 1,
  "totalBytes": 269,
  "artifact": "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish/.temp/integrations/lens/012e1556-e25e-45c8-8630-233b30214988/upload.latest.json"
}
recorded written paths after publish 1: ["a.html","b.html","index.html"]

## 4. ensure-review-link #1 (after first publish, root hub URL)
Created Lens review link 95d998d8-3df7-42cb-86f1-f8d24b8ad21e for https://mockups.tamdoma.ai/lens-upload-verification/: https://mockups.tamdoma.ai/lens-upload-verification/?lens=1&review=OsuThd06h1-E3xPgKZtEy7wvjQnJtDWHk7yYKrPk5cU
{
  "ok": true,
  "action": "ensure-review-link",
  "created": true,
  "projectId": "012e1556-e25e-45c8-8630-233b30214988",
  "reviewLinkId": "95d998d8-3df7-42cb-86f1-f8d24b8ad21e",
  "url": "https://mockups.tamdoma.ai/lens-upload-verification/?lens=1&review=OsuThd06h1-E3xPgKZtEy7wvjQnJtDWHk7yYKrPk5cU",
  "startUrl": "https://mockups.tamdoma.ai/lens-upload-verification/",
  "label": "proof-lens-review-hub-publish-20261008b",
  "artifact": "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish/.temp/integrations/lens/012e1556-e25e-45c8-8630-233b30214988/ensure-review-link.latest.json"
}
link1 id=95d998d8-3df7-42cb-86f1-f8d24b8ad21e created=true url=https://mockups.tamdoma.ai/lens-upload-verification/?lens=1&review=OsuThd06h1-E3xPgKZtEy7wvjQnJtDWHk7yYKrPk5cU startUrl=https://mockups.tamdoma.ai/lens-upload-verification/

## 5. publish 2 — one-design set (index.html hub + a.html v2; b.html pruned)
{
  "ok": true,
  "action": "upload",
  "projectId": "012e1556-e25e-45c8-8630-233b30214988",
  "sourceDir": "/tmp/akrogon-1000/lens-review-hub-publ-97c0cdfa8620/lens-live-f3b/set2",
  "written": [
    {
      "path": "a.html",
      "bytes": 62
    },
    {
      "path": "index.html",
      "bytes": 121
    }
  ],
  "deleted": [
    "b.html"
  ],
  "remoteBefore": [
    "a.html",
    "b.html",
    "index.html"
  ],
  "remoteAfter": [
    "a.html",
    "index.html"
  ],
  "batches": 1,
  "totalBytes": 183,
  "artifact": "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish/.temp/integrations/lens/012e1556-e25e-45c8-8630-233b30214988/upload.latest.json"
}
remoteBefore=["a.html","b.html","index.html"] remoteAfter=["a.html","index.html"] deleted=["b.html"]
recorded written paths total: ["a.html","b.html","index.html"]

## 6. ensure-review-link #2 (after second publish — reuse across publishes expected)
Reusing active Lens review link 95d998d8-3df7-42cb-86f1-f8d24b8ad21e for https://mockups.tamdoma.ai/lens-upload-verification/: https://mockups.tamdoma.ai/lens-upload-verification/?lens=1&review=OsuThd06h1-E3xPgKZtEy7wvjQnJtDWHk7yYKrPk5cU
{
  "ok": true,
  "action": "ensure-review-link",
  "created": false,
  "projectId": "012e1556-e25e-45c8-8630-233b30214988",
  "reviewLinkId": "95d998d8-3df7-42cb-86f1-f8d24b8ad21e",
  "url": "https://mockups.tamdoma.ai/lens-upload-verification/?lens=1&review=OsuThd06h1-E3xPgKZtEy7wvjQnJtDWHk7yYKrPk5cU",
  "startUrl": "https://mockups.tamdoma.ai/lens-upload-verification/",
  "label": "proof-lens-review-hub-publish-20261008b",
  "artifact": "/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/lens-review-hub-publish/.temp/integrations/lens/012e1556-e25e-45c8-8630-233b30214988/ensure-review-link.latest.json"
}
link2 id=95d998d8-3df7-42cb-86f1-f8d24b8ad21e created=false url=https://mockups.tamdoma.ai/lens-upload-verification/?lens=1&review=OsuThd06h1-E3xPgKZtEy7wvjQnJtDWHk7yYKrPk5cU
identical link across publishes (same id AND same url): true

## 7. served checks
GET served index.html -> 200, data-variant-card count=1 (expect exactly 1 after publish 2)
GET served a.html -> 200, contains v2 marker=true
GET served b.html -> 404 (expect 404: pruned by publish 2)

## 8. cleanup — delete every run-created resource by exact identity
DELETE /review-links/95d998d8-3df7-42cb-86f1-f8d24b8ad21e -> 200
DELETE /domains/b3732dbf-c7a8-497a-87e0-f7b68929a150 -> 200
DELETE /mockups?path=a.html -> 200
DELETE /mockups?path=b.html -> 404
DELETE /mockups?path=index.html -> 200

## 9. absence read-backs
GET /mockups -> 200 {"files":[]}
GET /review-links -> 200 {"reviewLinks":[]}
GET /domains -> 200 {"domains":[]}
GET served a.html -> 404 (expect 404)
GET served b.html -> 404 (expect 404)
GET served index.html -> 404 (expect 404)
recorded link ids still listed: 0; recorded domain ids still listed: 0

recorded identities: mockupPaths=["a.html","b.html","index.html"] reviewLinkIds=["95d998d8-3df7-42cb-86f1-f8d24b8ad21e"] domainIds=["b3732dbf-c7a8-497a-87e0-f7b68929a150"]
