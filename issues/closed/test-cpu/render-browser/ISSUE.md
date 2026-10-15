# Issue: render-browser

- [nav-proof](nav-proof/brief.md): navigation and chrome e2e runs check navigation behavior without a full page audit of every site, and render each site once
- [render-fixture-once](render-fixture-once/brief.md): render tests build their upstream fixture network once per file instead of once per test
- [deploy-gate-dist](deploy-gate-dist/brief.md): deploy gate-wiring cases read built dist files instead of capturing each fixture site in a browser
- [playback-one-browser](playback-one-browser/brief.md): playback probe cases share one browser and one static server
