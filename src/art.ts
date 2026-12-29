import type { Car } from "./engine.ts";
import { parts, models } from "./data.ts";
// Per vehicle, rear and front wheel ellipses (center and radii), body and glass paths in a 500 x 250 viewport.
export const anchors: [number[][], string][] = [
  [
    [
      [80, 169, 12, 24],
      [262, 185, 21, 31],
    ],
    "M53 157L54 135L59 132L62 103L104 60L149 52L194 51L258 54L302 71L344 102L417 118L442 131L456 154L454 192L373 203L298 202Q295 135 261 135Q228 136 228 192L101 179Q98 128 78 129Q62 129 61 160Z M82 98L117 65L148 57L185 56L207 105Z M198 56L270 59L327 101L227 104Z M302 152L307 130L356 132L373 151Z M326 176L349 175L346 192L326 192Z M371 176L450 168L447 190L373 193Z",
  ],
  [
    [
      [74, 168, 15, 30],
      [238, 184, 24, 36],
    ],
    "M45 165L44 128L52 103L78 91L117 57L149 47L246 47L280 54L343 95L417 109L450 127L464 194L395 205L273 207Q269 134 237 132Q207 131 203 198L96 186Q94 127 71 128Q52 130 54 172Z M85 94L126 57L165 52L202 99Z M167 51L248 52L306 95L218 100Z M278 124L348 135L356 150L294 145Z M306 166L350 169L334 195L304 195Z M366 175L449 171L453 193L364 199Z M366 137L440 132L444 157L374 159Z",
  ],
  [
    [
      [79, 161, 13, 25],
      [244, 177, 22, 32],
    ],
    "M42 151L46 108L79 102L130 68L158 58L230 58L269 63L315 99L408 113L444 125L460 148L454 192L381 202L282 201Q275 125 242 126Q211 126 211 187L99 174Q97 122 77 122Q58 122 57 163Z M99 96L142 67L170 64L188 101Z M181 64L254 66L299 100L202 102Z M300 146L307 131L370 132L383 147Z M379 138L431 135L429 146L379 146Z M334 175L360 175L356 189L334 189Z M430 128L449 128L451 145L428 145Z M372 171L442 167L439 189L372 190Z",
  ],
  [
    [
      [90, 168, 12, 23],
      [263, 189, 20, 28],
    ],
    "M43 143L45 91L142 91L160 45L170 40L237 39L292 48L348 92L427 106L444 119L447 145L355 151L291 148C280 123 230 120 224 184L112 169Q109 123 89 123Q70 123 67 148Z M157 94L167 48L196 48L216 96Z M205 44L287 53L335 92L229 92Z M305 121L439 119L446 146L310 147Z",
  ],
  [
    [
      [61, 154, 16, 32],
      [251, 165, 31, 40],
    ],
    "M38 163L39 125Q41 101 54 100L80 93Q124 54 183 57L248 59Q285 63 329 95L404 100Q446 104 461 141L464 187L411 197L285 199C288 100 202 77 218 191L85 176C82 95 42 94 44 164Z M99 89Q126 63 168 64L194 97L117 94Z M182 64L251 64L324 96L206 96Z M289 116L321 122L369 141L310 137Z M389 169L446 164L457 189L368 194Z M95 114L106 114L115 151L107 149Z M325 158L376 161L345 193L312 192Z M442 119L456 137L449 139Z",
  ],
  [
    [
      [74, 164, 15, 27],
      [252, 179, 26, 37],
    ],
    "M36 156L40 114L65 73L101 55L199 50L272 56L343 97L442 126L463 150L466 191L383 202L292 202Q287 126 249 125Q216 126 216 189L99 179Q94 123 74 124Q55 125 55 165Z M51 98L77 68L182 57L206 102Z M193 56L266 60L328 98L223 101Z M306 126L438 129L443 150L310 149Z M333 173L366 174L365 194L330 195Z M377 176L456 170L447 192L380 193Z",
  ],
];
export function scene(c: Car) {
  const [wheels, body] = anchors[c.m],
    paint = parts[c.mods.paint]?.paint,
    drop = (parts[c.mods.suspension]?.drop || 0) * 0.4,
    url = "./art/c" + c.m + ".webp";
  const img =
    '<image href="' +
    url +
    '" width="500" height="250" preserveAspectRatio="none"/>';
  return `<svg class="car" viewBox="0 0 500 250" role="img" aria-label="${models[c.m].name}">
 <defs>${wheels.map(([x, y, a, b], i) => `<clipPath id="hub${i}"><ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/></clipPath><clipPath id="tyre${i}"><ellipse cx="${x}" cy="${y}" rx="${a + 5}" ry="${b + 7}"/></clipPath>`).join("")}</defs>
 ${img}<g transform="translate(0 ${drop})">${img}${paint ? `<path d="${body}" fill-rule="evenodd" fill="${paint}" style="mix-blend-mode:color"/><path d="${body}" fill-rule="evenodd" fill="${paint}" opacity=".24"/>` : ""}</g>
 ${wheels.map(([x, y, a, b], i) => `${drop ? `<g clip-path="url(#tyre${i})">${img}</g>` : ""}${c.mods.wheels != null ? `<image href="./art/p0.webp" x="${x - 1.13 * a}" y="${y - 1.13 * b}" width="${2.26 * a}" height="${2.26 * b}" preserveAspectRatio="none" clip-path="url(#hub${i})"/>` : ""}`).join("")}</svg>`;
}
