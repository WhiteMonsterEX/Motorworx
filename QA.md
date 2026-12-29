# Staging acceptance • December 29, 2026

Private local build 1.0 RC1. No public release. This report follows the original acceptance checklist in order. PASS covers the named tests in this environment. It does not establish compatibility with every mobile browser. Raw logs are in evidence/. Runnable tests are in tests/.

## Gameplay and economy

| # | Result | Evidence |
|---|---|---|
| 1 | PASS | Domain opening test and browser playthrough start with $2,350, one bay, no staff and three appointments. The $42 labor oil service pays $63.85 against $19 in parts. |
| 2 | PASS | Touch run closes oil, misfire and brake orders. The domain suite fits and verifies each of 31 templates. |
| 3 | PASS | Two different cases produce P0302 with different coil-swap findings. Tests and repairs are chosen by the player. |
| 4 | PASS | Negative test, duplicate observation rejection, failed verification after unnecessary repair, successful correction and refused duplicate invoice in domain tests. Touch run deliberately fits the wrong ignition part. |
| 5 | PASS | Concurrent tabs and double clicks yield one invoice and 23 XP. Stored seed, case evidence and staff error rolls survive serialization. Browser history navigation is external to this single-page app. |
| 6 | PASS | Separate 30 minute allowance and 26 actual minutes for oil service. Late-day test rejects an overrun, then resumes the next day. Rework loses stars. |
| 7 | PASS | Progression fixture reaches level 2, buys equipment and a second bay, increases demand and opens more models. Late fixture has six models and at most ten appointments. |
| 8 | PASS | After a failed order, a zero-cash fixture earns labor on a supplied filter. A fresh day with no work cannot immediately refresh. Manual actions are independent of the local clock. |
| 9 | PASS | Touch walkthrough inspects, buys, fixes, verifies and sells. The domain test reconciles cash change to resale minus basis and rejects a second purchase or sale. |
| 10 | PASS | Incompatible turbo and missing cooling prerequisite rejected. Stored wheels fitted and returned once. Dependent cooling removal rejected. |
| 11 | PASS | Before and after screenshots plus saved wrap and suspension tested. Six disposable fleet saves render full wheel, wrap and suspension combinations. |
| 12 | PASS | Before and after intake runs keep names and history, increase wheel power and satisfy the torque equation at each sample. |

## Employees and offline simulation

| # | Result | Evidence |
|---|---|---|
| 13 | PASS | First hire in the touch run follows four invoices. Domain checks block unqualified diagnosis, second assignment, same bay and owner repair during a reservation. |
| 14 | PASS | One completed employee job earns 20 staff XP. Early training and promotion without tier are blocked. Eligible training and promotion succeed. |
| 15 | PASS | Raise increases morale and leaves the category skill array unchanged. |
| 16 | PASS | Zero budget and below-expectation wage fixtures trigger warnings, suspension or stress, then resignation. A departed employee cannot be reassigned. |
| 17 | PASS | High fatigue and a controlled low roll yield a loss, error and one-star result. The serialized copy has the same outcome. |
| 18 | PASS | 08:00 to 10:00 accounts for 60 minutes. Through 18:00 totals 480. A 16:58 assignment retains its unfinished minutes overnight. |
| 19 | PASS | Chicago spring/fall transition fixtures count 420 and 540 minutes on midnight shifts. Three idle days add 1,440 paid minutes. A UTC save reopened in a Los Angeles context keeps UTC. Backward time and reopening give no extra credit. |
| 20 | PASS | Reserved stock decrements once. Simulated day change leaves staff time unchanged. Lack of operating cash stops labor. Idle workers create no jobs. |
| 21 | PASS | Browser clock fixture shows one completion, zero errors, $112 payroll, $63.85 receipts, −$48.15 net since assignment and 23 shop XP. Job cost was booked at reservation. |
| 22 | PASS | Two-tab race, repeat reopen, export, reset, import and corrupted primary recovery exercised. Malformed and unsupported records rejected. |

## Mobile and visual checks

| # | Result | Evidence |
|---|---|---|
| 23 | PASS | Compared eight concepts against rendered 390px screens. Original photo plates, graphite panels, amber controls, live graph and HTML. Differences below. |
| 24 | PASS | Nine views checked at 320×568, 360×640, 390×844, 430×932, 390×610, 844×390, 667×375 and 1366×768. Assertions check horizontal bounds, button and select widths, image loads and visible tab bar. Long views scroll. |
| 25 | PASS | Chromium touch taps complete owner work, mistakes, hiring, vehicle trading and parts workflows. CSS includes safe-area insets. Empty, unavailable and save error states implemented. Physical notch behavior remains untested. |
| 26 | PASS | Chromium parsed the manifest with zero installability errors. Isolated cache update activated after closing the old page, removed the old cache, and preserved the same seed offline. Initial schema-1 diagnostic field migration tested. |
| 27 | PASS | Production browser run checks page errors, console errors and visible images. axe-core 4.11 returned no violations across 11 sampled views. Reduced motion enabled in test context. Performance below. |
| 28 | PASS | Strict TypeScript, Vite and packaging succeeded. All 14 Node tests passed. Touch, offline, update, shift, fleet and accessibility runs passed. See README for commands. |

## Measurements and limitations

Node 24.24.0, Chromium 141 headless, Python Playwright 1.62.0. A 390px local run reported 76 ms first contentful paint and 217,535 bytes of resource transfers in its initial timing snapshot. This is an unthrottled loopback sample, excluding the document and background service-worker cache downloads. The complete PWA occupies about 3.0 MB and the portable HTML about 3.77 MB.

- NOT TESTED on physical phones, Safari, Firefox, home-screen launch on a device, screen readers, or a throttled mobile network. Use a current Chromium browser for review.
- The six-car catalog has 28 diagnostic causes and three routine services. Each case has one underlying issue. Upgrades include 27 modifications and 31 service items. The exterior choices are four wraps, graphite wheels and ride-height kits. There is no separate body-kit range. Small original-color edges can show near reflective trim. Parts share family photos. Dyno uses the modified garage view with a live graph instead of dedicated roller imagery.
- Performance and diagnostic readings are game models. Pulls are deterministic and do not model measurement noise. Each technician handles one manually assigned order at a time. Bad staff outcomes are resolved as a failed order with a comeback charge. No automatic queue dispatch.
- Full-length captures move fixed navigation to the end of the page and hide brief notifications for legibility. Normal viewport screenshots retain the actual fixed controls. Screenshots document staging saves, not the initial state on every screen.
- Local saves depend on browser storage and file origin. There is no cloud recovery, server clock or tamper resistance. Multi-tab serialization uses Web Locks when available. Export before relocating the HTML or switching devices. The balance pass used a scripted opening, first hire and late fixture, not a multi-week economy study.
