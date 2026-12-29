# MOTORWORKS • staging 1.1 RC1

Private owner review build. The existing GitHub Pages version is unchanged. The game needs no account and collects no telemetry. These are fictional vehicles and simplified service scenarios for play.

## Play

Open the standalone **Motorworks-v1.1-Staging.html** in a current desktop Chrome or Edge browser. Download it first if a file preview doesn't execute scripts. It contains the game, type and artwork. Keep the same file location and browser profile. Local file storage policies vary. Export from Settings before moving the file, switching browsers, clearing storage or testing a new version.

For the PWA version run the following from this folder and open [the local preview](http://localhost:4173) in Chromium. The supplied dist folder is ready to serve.

```sh
python -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Allow the first cache install to finish. Installation and offline reload require a supported browser and localhost or secure hosting. The HTML and localhost versions have separate saves. Transfer a save through Settings. Nothing is hosted for phone access.

## What changed in 1.1

The existing MOTORWORKS campaign, catalog identifiers and save schema remain in place. The v1.0 backup was captured before this update. Use Settings → Export save in the published game and Settings → Import save in staging if you want to test an existing garage. Keep the original export separate. A v1.0 client does not understand partially completed v1.1 procedures.

- Tap the marked area in the photograph, then choose a tool. The book at the top right explains the selected component and shows evidence, costs and remaining time. It also allows an unresolved return. Markers with a teal ring have a saved observation. Tap a measurement to enlarge it.
- Compare the oil specification and filter code in the strip under the image. Set the plug load and the final fluid volume with the sliders or plus and minus buttons. Recheck the level and both seals after corrections.
- In the brake bay, remove the wheel, select a component and inspect it with a suitable instrument. Open the instrument result to sweep the disc, probe the lining or move the caliper. Compare the thickness left after a cut before choosing whether to resurface.
- For an engine complaint, compare a code with test results. Use negative findings to narrow down the cause. Recheck after fitting a part. Incorrect parts remain at your expense. Specifications are fictional and unsuitable for real service work.
- In Workshop, tap an area or choose a category. Select a part for a free preview. Choose Install and touch the matching mounting area on the car. The correct mount completes the transaction. Settings has separate garage, mechanical and interface sliders and a master mute. Audio begins after interaction. Motion respects the system preference.

## First service day

1. Start with a gifted Kestrel S, $2,350, a basic service bay and three appointments. The car name opens your fleet. The level indicator opens Settings.
2. In Jobs, accept Oil & filter. Start at the sump. Complete the checks above, run the engine and close the invoice. The next customers have a misfire and brake symptoms. Collect observations before buying a part. The necessary part is reimbursed with a margin. Extra attempts come out of your pocket.
3. You have 480 simulated minutes. End the day in Jobs to get new customers and market listings. Accepted jobs carry over. Overhead costs up to $25. A customer-supplied air filter order from day two offers a way back from a cash shortage.
4. In Market, inspect a listing, buy it, then use Garage → Inspect vehicle to diagnose it. Compare total investment and resale. Workshop previews do not spend money. Select an upgrade to fit or remove it. Use Dyno for a $75 simulated pull. The power chart and history belong to that car.
5. Expand through Shop management. Aim for 95 XP and a 3-star rating for tier 2. Higher diagnostic tiers need bay capacity, equipment and three owner completions per step. Owner practice reduces test time. Employee XP and category skill are independent.
6. Staff work on actual local shifts, initially 09:00–17:00. Assign individual orders. A technician can reserve one job, its part and a bay. Leaving a technician scheduled while idle still costs money. For example, one starter oil change pays $63.85 against $19 in parts and $112 for an entire eight-hour shift. Use unpaid breaks when you have no work. Changing the service day never advances employee time.

## Build and tests

Use Node 24, npm and the included lockfile. Run from the project root. The screens directory is included in the package. Create it first in a clean checkout. Python 3 with Playwright is needed only for browser tests.

```sh
npm ci
npm test
npm run build
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
python tests/pilot.py
python tests/compact.py
python tests/gesture.py
python tests/update.py
python tests/shift.py
```

The Python tests accept CHROME as an optional path to a compatible Chromium binary. Each launches a temporary profile. The update test uses an isolated copy of dist. Run npm run dev for source edits or npm run preview after a build. The pack script creates both dist and the single-file preview. License notices for bundled typefaces and Lucide are in public/NOTICE.txt.

## Architecture and expansion

- src/data.ts defines immutable catalog entries, price inputs in dollars, role gates and tuning. The simulation uses integer cents and whole minutes. Append models with a matching art index and supported drive layout. Add tests with a positive observation, negative observation, symptom group, tool tier and repair cost. Add performance parts with one slot, allowed models, optional required slot, tradeoffs and a product photo. Maintain the service stock offset when changing upgrade counts.
- src/engine.ts holds deterministic calculations and transitions on the supplied state. The seeded generator saves the case and employee roll at arrival. No timer creates appointments. Tests reveal predetermined evidence. Closing removes the unique order and issues a ledger event. Book time determines labor revenue. Ratings include verification, unnecessary work and delay. The shop tracks total cash flow separately from per-order contribution and car basis. Removed upgrades retain their value in stock.
- src/service.ts contains persistent work, fluid capacities, tool mapping, fictional test readings and the repair checks. src/main.ts renders photo targets, tools, gauges and mounting points. New service IDs need a target in sites plus a tool, purpose, reading, reference and setting in the service tables. Adjusted service states live on the car. Committed actions persist. An unsubmitted tool selection or slider position is temporary.
- src/sound.ts synthesizes effects using Web Audio. Sound preferences are local to the browser and separate from campaign exports. src/finish.css supplies the staging treatment, inspection geometry, instrument styles and motion rules.
- src/art.ts defines paint paths, hubs and suspension composition. See ART.md. src/main.ts uses typed DOM templates, native dialogs and buttons, a delegated action registry, and one state. The simulation has no DOM dependency. Adding an action requires a domain guard and a test before attaching its control.
- src/store.ts validates schema 1. Browser storage keys are motorworks.rc1 and motorworks.rc1.backup. Writes take an origin lock where available, compare revisions, settle elapsed time, apply one action and retain the previous checkpoint. Exceptions reload persisted state. A corrupted primary falls back to the previous valid record. When neither is readable the UI offers import or confirmed reset. Data does not sync between devices. Export periodically.
- Preserve identifiers in saved catalogs. When changing slots, IDs, or array ordering, migrate them before validation. The initial v1 shape without diagnosticTier is upgraded in the decoder. Unknown schema versions are rejected. Add an explicit migration and a saved fixture before increasing the schema number. A cache change does not touch localStorage.
- The elapsed-time simulation groups minutes by saved-zone wall-clock hour and completion events. Breaks and closed hours pause work. Idle paid hours continue. A missed payment suspends work and creates arrears. Persistent low morale can cause resignation. Clock rollback gives no extra time. Absences beyond 60 days process only the latest 60 days. Time and exported JSON are local and cannot be server-authoritative.

For the optional accessibility scan, install axe-core 4.11 in a separate tools directory. Set AXE_JS to the absolute location of axe.min.js and run python tests/accessibility.py with the same Playwright environment.

To check all six saved cosmetic combinations run python tests/fleet.py after creating the screens directory. The QA report and raw evidence accompany this build.
