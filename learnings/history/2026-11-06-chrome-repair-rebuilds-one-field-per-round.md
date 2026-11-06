# Chrome repair rebuilds a file one field per verify round

Date: 2026-11-06
Classification: recorder design defect seen in one paid fixture recording (working-title-name L7).

## Case

L5 re-recorded every fixture page and chrome unit, but the four `chrome.json` files kept the prior drawn names in `not_found` and `footer_line`. The recorder's chrome plant blanks one nav label. The real chrome repair restored only that label, so the rest of each file kept its recorded strings.

To force a fresh chrome write, `52aedb8348` changed the plant to an unparseable `chrome.json` (`{`). In L7 the repair sessions wrote partial files. Each verify round then reported one more missing field (`site_id`, `menu_label`, `not_found`, `nav_routes`). The site-2 finding `chrome_copy_invalid: site-2 - not_found: missing` named no route, and sessions guessed or wrote the file back unchanged. Mechanical repair ran rounds 3 to 12 and the batch guard stopped the run at 22 sessions. `d4609943f6` reverted the plant.

## Evidence

- `.claude/skills/_shared/libraries/chrome-copy.ts` `parseChromeJson` throws on the first failing field. verify's `checkChrome` (`write-satellite-content/scripts/verify-network.ts`) therefore emits one `chrome_copy_invalid` item per site per round.
- The chrome repair brief (`repairBrief`, `verify-network.ts`) carries `editorial_identity`, `section_roots` and label constraints, with no file shape and no site name. `repair-chrome.md` points sessions to `chrome.schema.json` for an unparseable file, but no L7 session read it.
- Log: `issues/open/site-identity/working-title-name/implementation/check-u3-record-l7-1793968402583-2879314.log`. Report: the same folder's `report.md`, L7. The session transcripts were under the run's `~/.claude/projects` consumer folder.
- Cost: 22 paid sessions with nothing recorded.

## Learning

A repair lane fed by a first-failure validator converges only on near-valid inputs. Each round reveals one defect, and sessions repair exactly what is named. A plant meant to force a whole rewrite through such a lane turns into one round per missing field. To regenerate a whole artifact, drive the step that writes it whole (here the prep chrome-copy step), or check before paying that the validator reports every defect at once.
