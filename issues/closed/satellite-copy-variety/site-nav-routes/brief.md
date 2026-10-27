# Brief: site-nav-routes

## What

The prep session, which already writes each site's `chrome.json` with the whole network in view, writes the site's ordered header nav routes into `chrome.json`, chosen from the site's sitemap. (A,B) The chrome parser and instructions accept that selection instead of fixed section roots plus About, and the renderer builds the header nav from it on renderer 1.12.0 and later. Sites pinned below 1.12.0 keep section roots plus About.

Consumes: from renderer-package-cutover, the 1.12.0 version gate and the renderer-owned nav binding. (A,B)

## Why

Every site's menu is its section roots then About, so menus share one shape across the network (#407 nav part).

## Done-criteria

1. A fixture site on 1.12.0 whose `chrome.json` lists nav routes in a chosen order, without About or with Contact, renders that header nav in that order on every page when the fixture network's render stage runs through `executeSteps` in `run-fixture-network.ts`. (A,B)
2. A nav route that is not in the site's sitemap, is `noindex` (such as a thank-you page) or is listed twice is refused by the prep gate `chrome-copy-complete` and by writer verify with site and route, and the same selection that passes both renders. (A,B)
3. A section root left out of the nav and not linked from the site's home page is refused by writer verify, naming the root.
4. A fixture site pinned below 1.12.0 renders section roots plus About unchanged, and its `chrome.json` is checked against section roots as today.
5. Changing only a fixture site's nav order marks its built site stale. (A,B)
