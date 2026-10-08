# Schema recommendations

Local scope: Austin Pipe Co.

<!-- schema-plan:v1 -->
```json
{
  "plan_format": "schema-plan/v1",
  "scope": "local",
  "producer_revision": "fixture-planned-route-missing@1",
  "tokens": ["site-url", "page-url", "location-slug"],
  "templates": {
    "HOME": {
      "graph": [
        {"@type": "Plumber", "@id": "[site-url]#organization", "name": "Austin Pipe Co", "url": "[site-url]"},
        {"@type": "WebPage", "@id": "[site-url]#webpage", "url": "[site-url]", "mainEntity": {"@id": "[site-url]#organization"}},
        {"@type": "BreadcrumbList", "@id": "[site-url]#breadcrumb", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": "[site-url]"}]}
      ]
    },
    "SERVICE": {
      "graph": [
        {"@type": "Plumber", "@id": "[site-url]#organization", "name": "Austin Pipe Co", "url": "[site-url]"},
        {"@type": "Service", "@id": "[page-url]#service", "name": "Drain Cleaning", "provider": {"@id": "[site-url]#organization"}, "areaServed": {"@type": "City", "name": "Austin"}}
      ]
    },
    "LOCATION": {
      "graph": [
        {"@type": "Plumber", "@id": "[site-url]locations/[location-slug]/#location", "name": "Austin Pipe Co - Austin", "parentOrganization": {"@type": "Plumber", "@id": "[site-url]#organization", "name": "Austin Pipe Co"}},
        {"@type": "WebPage", "@id": "[page-url]#webpage", "mainEntity": {"@id": "[site-url]locations/[location-slug]/#location"}}
      ]
    }
  },
  "routes": {
    "/": {"template": "HOME", "tokens": {"site-url": "https://local.example/"}},
    "/services/": {"template": "SERVICE", "tokens": {"site-url": "https://local.example/", "page-url": "https://local.example/services/"}},
    "/locations/austin/": {"template": "LOCATION", "tokens": {"site-url": "https://local.example/", "page-url": "https://local.example/locations/austin/", "location-slug": "austin"}},
    "/contact/": {"template": "HOME", "tokens": {"site-url": "https://local.example/"}}
  }
}
```
