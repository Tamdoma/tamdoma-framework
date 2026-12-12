# Brief: network-url-list

## What

When `network-deploy` finishes, the deploy script writes one CSV file with every indexable URL of the network.

## Why

The operator submits a finished network's URLs to an indexing service. Nothing writes that list today, so it is put together by hand from each site's sitemap (#1052: 10 sites, 222 URLs).

## Done-criteria

1. When a network deploy ends `DONE`, `indexable-urls.csv` in the network's folder, beside `STATUS.html`, holds every URL in the built `sitemap.xml` of every site that is live or handed off. One URL per line, sites in config order, no header. The run's log then holds `INDEXABLE_URLS: <path>`. This covers the decision's "Every time a satellite network finishes ... one CSV file listing every indexable URL of the network, one URL per line".
2. A later deploy that ends `DONE` replaces the file. A live site it did not redeploy is still listed, and a site that is no longer live is not.
3. A dry run, and a run that ends `NETWORK_INCOMPLETE`, write no file, do not name one, and leave an existing one as it was.
