// Monetary catalog entries are in whole dollars. Convert at the transaction boundary.
export const models = [
  {
    name: "1998 Kestrel S",
    body: "Hatch",
    drive: "FWD",
    motor: "1.6 I4",
    kg: 1100,
    tq: 118,
    rpm: 7200,
    value: 2450,
    rim: 15,
    tier: 1,
  },
  {
    name: "2015 Ardent 2.0T",
    body: "Sedan",
    drive: "AWD",
    motor: "2.0T I4",
    kg: 1540,
    tq: 250,
    rpm: 6500,
    value: 8600,
    rim: 18,
    tier: 2,
  },
  {
    name: "1996 Vesper GT",
    body: "Coupe",
    drive: "RWD",
    motor: "2.2 I4",
    kg: 1275,
    tq: 155,
    rpm: 6900,
    value: 3150,
    rim: 16,
    tier: 1,
  },
  {
    name: "2004 Ridge 2.4",
    body: "Pickup",
    drive: "RWD",
    motor: "2.4 I4",
    kg: 1630,
    tq: 165,
    rpm: 5700,
    value: 3900,
    rim: 16,
    tier: 1,
  },
  {
    name: "2020 Solace R",
    body: "Coupe",
    drive: "RWD",
    motor: "3.6T V6",
    kg: 1430,
    tq: 390,
    rpm: 7700,
    value: 24900,
    rim: 19,
    tier: 4,
  },
  {
    name: "2008 Vale XR",
    body: "Wagon",
    drive: "AWD",
    motor: "2.5T I5",
    kg: 1620,
    tq: 225,
    rpm: 6600,
    value: 5900,
    rim: 17,
    tier: 2,
  },
];
export const bays = ["Service", "General", "Diagnostics", "Performance"];
export const tools = [
  "Basic kit",
  "Meter & pressure kit",
  "Scan scope",
  "Flow bench",
];
export const toolPrices = [0, 200, 480, 850],
  bayPrices = [0, 550, 1100, 1950];
export const groups = [
  "Maintenance",
  "Misfire",
  "Charging",
  "Cooling",
  "Brakes",
  "Suspension",
  "Climate",
  "Air metering",
  "Starting",
  "Boost",
];
export const symptoms = [
  "Routine service requested.",
  "Engine runs rough at idle. Check engine light is on.",
  "Battery lamp flickers and the lights go dim at idle.",
  "Temperature climbs in traffic. Coolant smells hot.",
  "The front end shakes and squeals under braking.",
  "Clunking over bumps. Steering feels loose.",
  "Air from the vents stays warm even on max cold.",
  "Hesitation on acceleration. Fuel economy dropped.",
  "Intermittent no-crank after parking overnight.",
  "Power falls off under load. Boost feels low.",
];
export const scans = [
  "No codes stored",
  "P0302 · Cylinder 2 misfire",
  "P0562 · Low system voltage",
  "P0217 · Overtemperature",
  "No ABS codes stored",
  "No chassis codes stored",
  "No climate codes stored",
  "P0171 · Lean bank 1",
  "Starter circuit intermittent",
  "P0299 · Underboost",
];
export type Fault = {
  g: number;
  name: string;
  test: string;
  positive: string;
  negative: string;
  cost: number;
  mins: number;
  img: number;
  level: number;
};
export const faults: Fault[] = [];
function f(
  g: number,
  name: string,
  test: string,
  positive: string,
  negative: string,
  cost: number,
  mins: number,
  img: number,
  level = 0,
) {
  faults.push({
    g,
    name,
    test,
    positive,
    negative,
    cost,
    mins,
    img:
      [
        14, 2, 16, 17, 12, 18, 19, 13, 20, 21, 22, 23, 5, 6, 6, 6, 25, 26, 27,
        28, 29, 5, 29, 2, 18, 30, 31, 23, 4, 2, 4,
      ][faults.length] ?? img,
    level,
  });
}
f(
  0,
  "Oil & filter",
  "Oil check",
  "Service interval exceeded",
  "Fresh oil",
  19,
  20,
  14,
);
f(
  0,
  "Air filter",
  "Filter check",
  "Media clogged with debris",
  "Media clean",
  14,
  16,
  2,
);
f(
  0,
  "Wiper pair",
  "Wipe pattern",
  "Streaks across glass",
  "Glass clear",
  12,
  12,
  14,
);
f(
  1,
  "Ignition coil",
  "Coil swap",
  "Misfire moved to cylinder 3",
  "Misfire stayed on cylinder 2",
  46,
  25,
  12,
);
f(
  1,
  "Spark plugs",
  "Read plugs",
  "Cylinder 2 electrode cracked",
  "Gaps even, insulators intact",
  29,
  30,
  12,
);
f(
  1,
  "Fuel injector",
  "Injector balance",
  "No pressure drop on cylinder 2",
  "Even pressure drop",
  84,
  48,
  15,
  1,
);
f(
  1,
  "Valve set",
  "Compression",
  "Cylinder 2 low, air at exhaust",
  "All cylinders within 5%",
  230,
  155,
  15,
  2,
);
f(
  2,
  "Alternator",
  "Output load",
  "Output falls to 11.8 V under load",
  "Steady output under load",
  110,
  55,
  13,
  1,
);
f(
  2,
  "Ground strap",
  "Ground drop",
  "Excessive drop on ground side",
  "Drop within range",
  16,
  24,
  13,
  1,
);
f(
  2,
  "Drive belt",
  "Belt inspection",
  "Glazed surface, slipping",
  "Tension and surface normal",
  30,
  30,
  13,
  1,
);
f(
  3,
  "Thermostat",
  "Flow check",
  "Outlet stays cold past opening point",
  "Valve opens on schedule",
  31,
  48,
  5,
  1,
);
f(
  3,
  "Fan relay",
  "Fan command",
  "Relay input present, no output",
  "Relay switches correctly",
  18,
  26,
  5,
  1,
);
f(
  3,
  "Radiator",
  "Pressure check",
  "Leak at lower tank seam",
  "System holds pressure",
  140,
  85,
  5,
  1,
);
f(
  4,
  "Front rotors",
  "Rotor runout",
  "Disc runout beyond limit",
  "Runout within limit",
  96,
  55,
  6,
);
f(
  4,
  "Pad set",
  "Lining inspection",
  "Uneven glazing and hard spots",
  "Even pad surfaces",
  45,
  36,
  6,
);
f(
  4,
  "Slide pins",
  "Caliper travel",
  "Upper pin binding",
  "Caliper moves freely",
  21,
  38,
  6,
);
f(
  5,
  "End links",
  "Link load",
  "Knock isolated to link joint",
  "No link play",
  38,
  45,
  1,
  1,
);
f(
  5,
  "Control arms",
  "Bushing check",
  "Rear bushing separated",
  "Bushings intact",
  129,
  78,
  1,
  1,
);
f(
  5,
  "Strut mounts",
  "Mount rotation",
  "Upper bearing catches",
  "Smooth rotation",
  77,
  74,
  1,
  1,
);
f(
  6,
  "Compressor",
  "Pressure split",
  "Clutch engaged, no pressure split",
  "Normal pressure split when engaged",
  255,
  112,
  13,
  2,
);
f(
  6,
  "Blend actuator",
  "Door sweep",
  "Door sticks on hot",
  "Full travel",
  62,
  65,
  7,
  2,
);
f(
  6,
  "Condenser",
  "Leak trace",
  "Dye at condenser seam",
  "No dye detected",
  170,
  95,
  5,
  2,
);
f(
  7,
  "Airflow sensor",
  "Airflow trace",
  "Signal flat through throttle sweep",
  "Smooth response",
  82,
  45,
  2,
  2,
);
f(
  7,
  "Intake boot",
  "Smoke check",
  "Smoke escapes below intake duct",
  "Duct sealed",
  34,
  35,
  2,
  2,
);
f(
  7,
  "Fuel pump",
  "Rail pressure",
  "Pressure collapses on tip-in",
  "Pressure stable",
  172,
  95,
  15,
  2,
);
f(
  8,
  "Battery",
  "Battery load",
  "Voltage collapses under load",
  "Battery passes load test",
  91,
  25,
  13,
  1,
);
f(
  8,
  "Starter",
  "Starter draw",
  "Solenoid clicks, stalled draw",
  "Normal current draw",
  132,
  64,
  13,
  1,
);
f(
  8,
  "Start relay",
  "Relay check",
  "Intermittent open contacts",
  "Contacts stable",
  17,
  20,
  13,
  1,
);
f(
  9,
  "Wastegate",
  "Actuator sweep",
  "Gate stuck partly open",
  "Full travel",
  198,
  104,
  4,
  3,
);
f(
  9,
  "Charge pipe",
  "Charge pressure",
  "Leak at pipe coupling",
  "No charge leaks",
  117,
  68,
  2,
  3,
);
f(
  9,
  "Turbo core",
  "Shaft inspection",
  "Excessive play, wheel contact",
  "Clearance normal",
  480,
  160,
  4,
  3,
);
export const cats = ["Engine", "Chassis", "Exterior", "Interior", "Service"];
export type Part = {
  name: string;
  cat: number;
  slot: string;
  img: number;
  cost: number;
  note: string;
  fit: number[];
  need: string;
  power: number;
  kg: number;
  grip: number;
  rel: number;
  paint: string;
  drop: number;
};
export const all = [0, 1, 2, 3, 4, 5],
  turbo = [1, 4, 5],
  sport = [0, 1, 2, 4, 5];
export const parts: Part[] = [];
function p(
  name: string,
  cat: number,
  slot: string,
  img: number,
  cost: number,
  note: string,
  opts: Partial<Part> = {},
) {
  parts.push({
    name,
    cat,
    slot,
    img,
    cost,
    note,
    fit: all,
    need: "",
    power: 0,
    kg: 0,
    grip: 0,
    rel: 0,
    paint: "",
    drop: 0,
    ...opts,
  });
}
p("Forged wheels", 1, "wheels", 0, 620, "Graphite · 15–16″", {
  fit: [0, 2, 3],
  kg: -12,
});
p("Street coilovers", 1, "suspension", 1, 460, "Lower stance · firmer ride", {
  fit: sport,
  drop: 16,
  grip: 0.05,
  kg: 3,
});
p("Cold air intake", 0, "intake", 2, 155, "Better high RPM flow", {
  power: 0.035,
});
p("Tube headers", 0, "manifold", 3, 335, "Naturally aspirated I4", {
  fit: [0, 2, 3],
  power: 0.055,
  kg: -3,
});
p("Large turbo", 0, "boost", 4, 1320, "Later spool · high heat", {
  fit: turbo,
  need: "cooling",
  power: 0.32,
  rel: -18,
  kg: 9,
});
p("Alloy radiator", 0, "cooling", 5, 265, "Improves thermal margin", {
  rel: 9,
  kg: 3,
});
p("Sport brakes", 1, "brakes", 6, 380, "Better fade resistance", {
  rel: 6,
  kg: 4,
});
p("Sport tires", 1, "tires", 7, 335, "Sticky · faster wear", {
  grip: 0.12,
  rel: -4,
});
p("Bucket seats", 3, "seats", 8, 410, "Pair · fixed back", {
  fit: sport,
  kg: -23,
});
p(
  "Short final drive",
  1,
  "gearing",
  9,
  495,
  "Quicker launches · lower top speed",
  { fit: [0, 2, 3, 4] },
);
p("Cat-back exhaust", 0, "exhaust", 10, 285, "Freer flow · louder", {
  power: 0.04,
  kg: -6,
});
for (const [color, paint] of [
  ["Lagoon blue", "#168ffd"],
  ["Signal red", "#ff2320"],
  ["Alpine green", "#139161"],
  ["Solar gold", "#ffa313"],
])
  p(color, 2, "paint", 11, 245, "Full body wrap", { paint });
p("Iridium plugs", 0, "spark", 12, 80, "Stable ignition", { rel: 3 });
p("Forged internals", 0, "pistons", 15, 860, "High load durability", {
  kg: -2,
  rel: 12,
});
p("Touring wheels", 1, "wheels", 0, 790, "Graphite · 17–19″", {
  fit: turbo,
  kg: -16,
});
p("Track springs", 1, "suspension", 1, 625, "Deep drop · harsh ride", {
  drop: 25,
  grip: 0.075,
  rel: -6,
  fit: sport,
});
p("Utility springs", 1, "suspension", 1, 295, "Mild drop · load rated", {
  drop: 12,
  fit: [3],
  grip: 0.025,
});
p("Hybrid turbo", 0, "boost", 4, 840, "Moderate lag · compact housing", {
  fit: turbo,
  power: 0.16,
  rel: -9,
});
p("Street silencer", 0, "exhaust", 10, 185, "Low noise · light alloy", {
  kg: -3,
  power: 0.015,
});
p("Touring seats", 3, "seats", 8, 235, "Reclining pair", { kg: -9 });
p("Sound insulation", 3, "trim", 8, 120, "Quieter cabin · heavier", {
  kg: 14,
  rel: 2,
});
p("Lightweight trim", 3, "trim", 8, 190, "Less insulation", { kg: -16 });
p("Sport camshaft", 0, "cam", 15, 470, "High RPM breathing", {
  fit: [0, 2],
  power: 0.08,
  rel: -4,
});
p("Touring tires", 1, "tires", 7, 240, "Long life compound", {
  rel: 5,
  grip: 0.025,
});
export const service = parts.length;
faults.forEach((v, i) =>
  p(v.name, 4, "repair" + i, v.img, v.cost, groups[v.g] + " · repair stock", {
    fit: v.g === 9 ? turbo : all,
  }),
);
export const roles = [
  "Lube technician",
  "Apprentice",
  "General technician",
  "Master technician",
  "Performance specialist",
];
export const wages = [14, 17, 23, 31, 38],
  gates = [0, 40, 120, 240, 380],
  xpLevels = [0, 95, 265, 535, 1000, 1800, 3000];
export const candidates = [
  "Alex Morgan",
  "Nia Ellis",
  "Mateo Reyes",
  "Dean Brooks",
  "Avery Hayes",
  "Maya Reed",
  "Luis Torres",
  "Drew Cole",
];
