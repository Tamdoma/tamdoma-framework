# Schema recommendations

National scope: Northstar SaaS.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "national",
  "producer_revision": "fixture-national@1",
  "tokens": ["site-url", "page-url"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "Northstar SaaS", "url": "[site-url]"},
        {"@type": "WebSite", "@id": "[site-url]#website", "url": "[site-url]", "publisher": {"@id": "[site-url]#organization"}, "potentialAction": {"@type": "SearchAction", "target": "[site-url]search?q={search_term_string}", "query-input": "required name=search_term_string"}},
        {"@type": "WebPage", "@id": "[site-url]#webpage", "mainEntity": {"@id": "[site-url]#organization"}}
      ]
    },
    "SOLUTION": {
      "graph": [
        {"@type": "SoftwareApplication", "@id": "[page-url]#product", "name": "Northstar Platform", "brand": {"@id": "[site-url]#organization"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "mainEntity": {"@id": "[page-url]#product"}},
        {"@type": "BreadcrumbList", "@id": "[page-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]},
        {"@type": "Organization", "@id": "[site-url]#organization", "name": "Northstar SaaS"}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}},
    "/solutions/platform/": {"template": "SOLUTION", "tokens": {"site-url": "https://national.example/", "page-url": "https://national.example/solutions/platform/"}}
  }
}
```
