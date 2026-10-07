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
      "@type": ["Organization", "WebSite", "WebPage", "SearchAction"],
      "ids": {
        "organization": "[site-url]#organization",
        "website": "[site-url]#website",
        "webpage": "[site-url]#webpage"
      },
      "required_entities": ["Organization", "WebSite", "WebPage"],
      "required_properties": {"Organization": ["name", "url"], "WebSite": ["url"]},
      "required_relationships": [
        {"from": "website", "via": "publisher", "to": "organization"},
        {"from": "webpage", "via": "mainEntity", "to": "organization"}
      ]
    },
    "SOLUTION": {
      "@type": ["SoftwareApplication", "WebPage", "BreadcrumbList", "Organization", "ListItem"],
      "ids": {
        "organization": "[site-url]#organization",
        "product": "[page-url]#product",
        "webpage": "[page-url]#webpage"
      },
      "required_entities": ["SoftwareApplication", "WebPage", "BreadcrumbList"],
      "required_properties": {"SoftwareApplication": ["name"]},
      "required_relationships": [
        {"from": "product", "via": "brand", "to": "organization"},
        {"from": "webpage", "via": "mainEntity", "to": "product"}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://national.example/"}},
    "/solutions/platform/": {"template": "SOLUTION", "tokens": {"site-url": "https://national.example/", "page-url": "https://national.example/solutions/platform/"}}
  }
}
```
