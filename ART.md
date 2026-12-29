# Art manifest

The runtime uses new generated photographic artwork. None of the supplied concept screenshots are used as interface assets. Buttons, labels, readings, graphs and masks are rendered by the game. All 95 WebP files are under public/art and mirrored in dist/art.

| Files | Dimensions | Use |
| --- | --- | --- |
| c0 through c5 | 1254 × 623 | Garage base plates, workshop, dyno and vehicle thumbnails |
| c6, c7 | 1254 × 623 | Shop overview and empty bay |
| c8 | 1254 × 418 | Workshop ceiling extension |
| d0 through d5 | 718 × 356 | Customer open-hood diagnostic views |
| m0 through m5 | 718 × 356 | Used-lot views |
| e0 through e3 | 320 × 320 | Technician headshots |
| p0 through p31 | 304 × 304 | Product photography, including service families |
| b0 through b5 | 1050 × 520 | Sump, front brake, powertrain, fill point, wheel and suspension inspection views |
| t0 through t15 | 200 × 200 | Hand tools, measuring equipment and consumables |
| w0 through w15 | 200 × 200 | Component and wear details for close inspection |
| icon192.png, icon512.png | 192 and 512 square | Triple-stripe install icons in public |

| ID | Vehicle | Rear hub | Front hub |
| --- | --- | --- | --- |
| 0 | Kestrel S | 80,169 | 262,185 |
| 1 | Ardent 2.0T | 74,168 | 238,184 |
| 2 | Vesper GT | 79,161 | 244,177 |
| 3 | Ridge 2.4 | 90,168 | 263,189 |
| 4 | Solace R | 61,154 | 251,165 |
| 5 | Vale XR | 74,164 | 252,179 |

Normalized 500 × 250 coordinates. anchors.json lists x, y, horizontal radius and vertical radius followed by the even-odd body mask for each model. The authoritative arrays are in src/art.ts. The renderer moves the body plate vertically and restores fixed contact patches with wheel clips. The graphite rim uses a cropped photo projected into the two hub ellipses. Solid wrap colors use a blend pass retaining panel shading. Only stance, the mapped graphite wheels and full-body colors have visible changes. Other upgrades affect the simulation. The current garage plate is used for dyno pulls so it displays the installed configuration.

Product indices 0–15 cover wheel, coilovers, intake, headers, turbo, radiator, brakes, tires, seat, gears, exhaust, paint, plugs, alternator, oil and pistons. Indices 16–31 cover wipers, coil, injector, valves, ground, belt, thermostat, relay, fan, links, arm, mount, compressor, sensor, battery and starter. Related products share family shots. The art is illustrative and is not a fitment guide.


The six original garage vehicles share close-up inspection areas. Each component marker uses a percentage position over an image with the same crop at every size. Close-up views are illustrative. Wear photos represent conditions. The game computes measurements separately. Repeated part families use the nearest matching product photo.

The 38 additional WebPs were cropped and encoded from original generated photo sheets for staging. The additional Barlow Condensed type is bundled locally. See public/NOTICE.txt for notices. All effects use synthesized sound with no recorded music.
