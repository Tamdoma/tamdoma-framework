# Invocation record: every blepsis op in an isolated runtime, 2026-10-04

Identity: operator's local user, no credentials. blepsis clone 90e325e via `~/.local/bin/blepsis`. Google Chrome 154.0.8037.57, Linux.

Fixtures (all disposable, door-created, scratch only):
- Site: `python3 -m http.server 8765 --bind 127.0.0.1` serving `index.html` (`h1#h` "Probe", `button#btn` that sets the title to "clicked", `details.site-menu > summary` "Menu", `input#in`, `select#sel` with options a and b, `input#file` type file, a fetch of `two.html`) and `two.html`.
- Runtime: `R=/tmp/bp.znfZ` (short path, created before the first call). `up.txt` in the scratch cwd.

Runner (each call: stdout first 90-120 chars, exit status, stderr envelope on failure):

```bash
export BLEPSIS_RUNTIME_DIR=$R BLEPSIS_QUIET=1; U=http://127.0.0.1:8765
blepsis launch
T=$(blepsis open_tab $U/ | sed -n 's/^Opened new tab: \([^ ]*\).*/\1/p')
blepsis list_tabs
blepsis navigate $T $U/
blepsis set_viewport $T 800 600
blepsis eval $T 'document.title'
blepsis eval $T '({a:1})'
blepsis snapshot $T
blepsis html $T '#h'
blepsis network $T
blepsis click $T '#btn'; blepsis eval $T 'document.title'
blepsis click $T 'details.site-menu > summary'
blepsis click_xy $T 10 10
blepsis press_key $T Tab
blepsis scroll $T 0 500
blepsis wheel $T 0 200
blepsis select_option $T '#sel' b
blepsis wait_for_selector $T '#h'
blepsis screenshot $T <scratch>/shot.png
blepsis emulate_media $T reduced-motion; blepsis emulate_media $T none
blepsis set_script_enabled $T false; blepsis set_script_enabled $T true
blepsis set_geolocation $T 40.7 -74.0
blepsis set_locale $T fr-FR
blepsis set_timezone $T Europe/Paris
blepsis reload $T --ignore-cache
blepsis navigate $T $U/two.html; blepsis back $T; blepsis eval $T 'location.pathname'
blepsis --port $(head -1 $R/DevToolsActivePort) list_tabs
blepsis stop $T
blepsis stop
```

Follow-up runs (new tab each, same runtime):

```bash
blepsis eval $T 'document.querySelector("#in").focus(); document.activeElement.id'
blepsis type $T hello; blepsis eval $T 'document.querySelector("#in").value'
blepsis upload_file $T '#file' up.txt; blepsis eval $T 'document.querySelector("#file").files.length'
blepsis set_user_agent $T 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
blepsis eval $T 'navigator.userAgentData.getHighEntropyValues(["platformVersion","architecture","bitness"]).then(v=>JSON.stringify(v))'
blepsis emulate_device $T '{"width":390,"height":844,"deviceScaleFactor":3,"mobile":true,"userAgent":"Mozilla/5.0 Mobile Example","touch":true,"maxTouchPoints":5}'
blepsis eval $T 'innerWidth+" "+navigator.userAgent+" "+navigator.maxTouchPoints'
blepsis navigate $T $U/two.html; blepsis back $T; blepsis eval $T 'location.pathname'
blepsis extract_text_style_evidence $U/ --color-scheme light
blepsis render_pdf $U/ --output <scratch>/r.pdf
blepsis render_html <scratch>/p.html --output <scratch>/r.png --width 800 --height 450
blepsis capture_creative <scratch>/p.html --output <scratch>/c.jpg --width 400 --height 400 --format jpeg --quality 85
blepsis stop $T; blepsis stop
```

Observed:
- `launch`: "Launched /usr/bin/google-chrome-stable (pid …) DevTools port: … Profile: /tmp/bp.znfZ/browser-profile".
- `open_tab`: "Opened new tab: 6CC07297  http://127.0.0.1:8765/".
- exit 0: list_tabs, navigate ("Navigated to …"), set_viewport ("Viewport set to 800x600 @ 1x (mobile=false)"), eval ("probe", `{ "a": 1 }`, "clicked"), snapshot (ARIA tree), html (`<h1 id="h">Probe</h1>`), network (fetch of two.html), click ("Clicked <BUTTON>", "Clicked <SUMMARY> \"Menu\""), click_xy, type ("Typed 5 characters", value read back "hello"), press_key ("Pressed Tab"), scroll, wheel, select_option ("Selected b (b)"), wait_for_selector, upload_file with a cwd-relative path (files.length 1), screenshot (12739-byte PNG), emulate_media set and clear, set_script_enabled false and true, set_geolocation, set_locale ("Accept-Language: fr-FR,fr;q=0.9"), set_timezone, reload, `--port <n> list_tabs`, extract_text_style_evidence (`{"schemaVersion":"1.0.0","records":[…]}`), render_pdf (19605-byte, 4-page PDF), render_html (2346-byte 800x450 PNG), capture_creative (1797-byte 400x400 JPEG), `stop <t>`.
- exit 1:
  - `upload_file` with an absolute path: `action_failed` "path must be workspace-relative".
  - `set_user_agent` (both a bare token and a full UA string) and `emulate_device` with a complete spec: `action_failed` "userAgentMetadata.platformVersion required". Chrome reports `"platformVersion":""` on Linux. `navigator.userAgent` stayed unchanged.
  - `emulate_device 'iPhone 12'`: "device spec must be valid JSON". Without `userAgent`: "userAgent required".
  - `back`: `event_timeout`, retryable true. `location.pathname` was then `/`.
  - `stop` without a target after `stop <t>`: ENOENT for each stale socket in the runtime dir.
- exit 2: `render_pdf` and `capture_creative` without `--output`: "--output <path> is required".
- Earlier attempts, for the limits: a runtime dir that did not exist yet gave `legacy-runtime-unmigrated`. A long scratchpad runtime path gave `daemon_start_failed` (connect EINVAL).

Cleanup: `pkill -f user-data-dir=/tmp/bp.znfZ/browser-profile`, killed the http server by its PID, `rm -rf /tmp/bp.znfZ <scratch>/opsproof`. Read-back: `pgrep -af "bp.znfZ|http.server 8765|opsproof"` found nothing, `ls -d` reported both paths absent.
