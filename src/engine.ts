import {
  models,
  parts,
  faults,
  scans,
  groups,
  bayPrices,
  toolPrices,
  service,
  wages,
  gates,
  xpLevels,
  candidates,
  roles,
  turbo,
} from "./data.ts";
export type Point = { rpm: number; t: number; h: number };
export type Run = {
  id: number;
  name: string;
  curve: Point[];
  hp: number;
  tq: number;
  acc: number;
  day: number;
};
export type Car = {
  bench?: import("./service.ts").Bench;
  id: number;
  m: number;
  miles: number;
  wear: number[];
  fault: number;
  diagnosticTier: number;
  evidence: Record<string, string>;
  fixed: boolean;
  tried: number[];
  verified: boolean;
  spent: number;
  price: number;
  mods: Record<string, number>;
  runs: Run[];
  log: string[];
  minutes: number;
};
export type Job = {
  car: Car;
  book: number;
  rate: number;
  fee: number;
  bay: number;
  who: number;
  left: number;
  duration: number;
  roll: number;
  risk: number;
  day: number;
};
export type Tech = {
  id: number;
  name: string;
  pic: number;
  role: number;
  skill: number[];
  xp: number;
  training: number;
  wage: number;
  morale: number;
  fatigue: number;
  owed: number;
  on: boolean;
  minutes: number;
  paid: number;
  jobs: number;
  errors: number;
  earned: number;
  history: string[];
  stress: number;
  carry: number;
};
export type State = {
  v: 1;
  rev: number;
  seed: number;
  seq: number;
  day: number;
  cash: number;
  xp: number;
  stars: number[];
  knowledge: number[];
  used: number;
  levelTools: number;
  bays: number;
  active: number;
  cars: Car[];
  market: Car[];
  jobs: Job[];
  stock: number[];
  staff: Tech[];
  clock: number;
  zone: string;
  start: number;
  end: number;
  ledger: {
    id: number;
    day: number;
    note: string;
    amount: number;
    type: string;
  }[];
  news: string[];
  hires: number;
  done: number;
};
export const cap = (x: number, min = 0, max = 100) =>
  Math.min(max, Math.max(min, x));
export function check(
  ok: unknown,
  msg = "This action is no longer available.",
): asserts ok {
  if (!ok) throw Error(msg);
}
const random = (s: State) =>
  (s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function pick<T>(s: State, arr: T[]) {
  return arr[Math.floor(random(s) * arr.length)];
}
export const level = (s: State) => xpLevels.filter((n) => s.xp >= n).length;
export const rating = (s: State) =>
  (17 + s.stars.reduce((a, b) => a + b, 0)) / (4 + s.stars.length);
export const tier = (s: State) =>
  Math.min(
    level(s),
    rating(s) < 3 ? 1 : rating(s) < 3.8 ? 2 : rating(s) < 4.1 ? 3 : 7,
  );
export const capacity = 480;
export const condition = (c: Car) =>
  Math.round(c.wear.reduce((a, b) => a + b, 0) / c.wear.length);
export const grade = (c: Car) =>
  condition(c) >= 90
    ? "Excellent"
    : condition(c) >= 75
      ? "Good"
      : condition(c) >= 60
        ? "Fair"
        : "Worn";
export const current = (s: State) => s.cars.find((c) => c.id === s.active);
export const defect = (c: Car) => faults[c.fault];
export const isTurbo = (m: number) => turbo.includes(m);
export function stats(c: Car) {
  const m = models[c.m],
    mods = Object.values(c.mods).map((i) => parts[i]);
  const sum = (key: "kg" | "power" | "grip" | "rel") =>
    mods.reduce((a, p) => a + p[key], 0);
  const weight = m.kg + sum("kg"),
    grip = (m.drive === "AWD" ? 1.15 : 1) + sum("grip"),
    short = c.mods.gearing != null;
  const rel = cap(condition(c) + sum("rel") - (!c.fixed ? 15 : 0)),
    curve: Point[] = [];
  const lag = (parts[c.mods.boost]?.power || 0) * 0.65;
  for (let rpm = 1500; rpm <= m.rpm; rpm += 100) {
    let x = rpm / m.rpm,
      flow = sum("power") * (0.3 + x * 0.8);
    let torque =
      m.tq *
      (1 - 1.1 * (x - (isTurbo(c.m) ? 0.56 : 0.64)) ** 2) *
      (1 + flow - lag * Math.max(0, 1.5 - x * 2.5)) *
      (0.8 + 0.002 * c.wear[0]) *
      (c.fixed ? 1 : 0.84);
    let t = torque * ({ FWD: 0.88, RWD: 0.85, AWD: 0.8 }[m.drive] ?? 0.85);
    curve.push({ rpm, t, h: (t * rpm) / 5252 });
  }
  const hp = Math.round(Math.max(...curve.map((v) => v.h))),
    tq = Math.round(Math.max(...curve.map((v) => v.t)));
  const acc = +(
    1.3 +
    Math.max(
      2.05 / grip,
      ((Math.pow(weight / hp, 0.77) * 1.13) / Math.sqrt(grip)) *
        (short ? 0.91 : 1) *
        (1 + lag * 0.4),
    )
  ).toFixed(1);
  return {
    hp,
    tq,
    curve,
    weight,
    grip,
    rel,
    acc,
    speed: Math.round(
      Math.min(((155 * m.rpm) / 6500) * (short ? 0.83 : 1), Math.cbrt(hp) * 26),
    ),
  };
}
export const value = (c: Car) =>
  Math.round(
    models[c.m].value * (0.26 + condition(c) * 0.0075) * (c.fixed ? 1 : 0.56) +
      Object.values(c.mods).reduce((a, i) => a + parts[i].cost * 0.34, 0),
  ) * 100;
export const basis = (c: Car) =>
  c.price +
  c.spent +
  Object.values(c.mods).reduce((a, i) => a + parts[i].cost * 100, 0);
export function fit(c: Car, i: number) {
  let p = parts[i];
  return !p.fit.includes(c.m)
    ? "Mount or engine mismatch"
    : p.need && c.mods[p.need] == null
      ? "Requires alloy radiator"
      : c.mods[p.slot] === i
        ? "Installed"
        : "";
}
export function preview(c: Car, i: number) {
  return { ...c, mods: { ...c.mods, [parts[i].slot]: i } };
}
function add(s: State, note: string) {
  s.news.unshift(note);
  s.news.length = Math.min(s.news.length, 45);
}
export function money(s: State, amount: number, note: string, type = "shop") {
  check(
    Number.isSafeInteger(amount) && s.cash + amount >= 0,
    "Insufficient funds. Take a prepaid filter job or sell a project.",
  );
  s.cash += amount;
  s.ledger.unshift({ id: ++s.seq, day: s.day, note, amount, type });
  if (s.ledger.length > 1500 && s.ledger.at(-1)?.day !== s.day) s.ledger.pop();
}
function make(s: State, m: number, fault: number): Car {
  let miles = 55000 + Math.floor(random(s) * 145000),
    wear = Array.from({ length: 4 }, () =>
      Math.round(cap(100 - miles / 4800 + random(s) * 20 - 10, 36, 98)),
    );
  return {
    id: ++s.seq,
    m,
    miles,
    wear,
    fault,
    diagnosticTier:
      faults[fault]?.g === 1 ? Math.min(2, s.bays - 1, s.levelTools) : 0,
    evidence: {},
    fixed: fault < 0,
    tried: [],
    verified: fault < 0,
    spent: 0,
    price: 0,
    mods: {},
    runs: [],
    log: [],
    minutes: 0,
  };
}
function arrivals(s: State) {
  let t = tier(s),
    limit = Math.min(
      s.levelTools,
      s.bays - 1,
      t - 1,
      Math.floor(s.knowledge.reduce((a, b) => a + b, 0) / 3),
    );
  let pool = models.map((_, i) => i).filter((i) => models[i].tier <= t);
  const eligible = (m: number) =>
    faults
      .map((_, i) => i)
      .filter(
        (i) =>
          faults[i].g &&
          faults[i].level <= limit &&
          (faults[i].g !== 9 || isTurbo(m)),
      );
  let pending = s.jobs.filter((j) => j.bay >= 0);
  s.jobs = [...pending];
  let count = Math.min(
    10,
    3 +
      Math.min(t - 1, s.bays) +
      Math.floor(Math.max(0, rating(s) - 4.2) * 4) +
      Math.floor((level(s) - 1) / 2),
  );
  for (let k = pending.length; k < count; k++) {
    const m = s.day === 1 ? [0, 1, 3][k] : pick(s, pool);
    let id =
      k === pending.length
        ? s.day === 1
          ? 0
          : 1
        : s.day === 1
          ? k === 1
            ? pick(s, [3, 4])
            : pick(s, [13, 14, 15])
          : k === 3
            ? pick(s, [0, 1, 2])
            : pick(s, eligible(m));
    const car = make(s, m, id),
      f = faults[id];
    // Fixed quotes by complaint avoid disclosing the failed part.
    const book = [30, 100, 95, 130, 90, 125, 175, 145, 100, 210][f.g];
    s.jobs.push({
      car,
      book,
      rate: 84 + Math.min(6, t - 1) * 12,
      fee: 0,
      bay: -1,
      who: 0,
      left: 0,
      duration: 0,
      risk: 0,
      roll: random(s),
      day: s.day,
    });
  }
  s.market = [];
  for (let m of [2, 3, 0, ...pool.filter((i) => ![2, 3, 0].includes(i))]) {
    let c = make(s, m, pick(s, eligible(m)));
    c.price =
      Math.round(
        (value({ ...c, fixed: true }) / 100) * (0.68 + random(s) * 0.23),
      ) * 100;
    s.market.push(c);
  }
}
export function fresh(
  now = Date.now(),
  seed = Date.now() >>> 0,
  zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): State {
  const s: State = {
    v: 1,
    rev: 0,
    seed,
    seq: 0,
    day: 1,
    cash: 235000,
    xp: 0,
    stars: [],
    knowledge: groups.map(() => 0),
    used: 0,
    levelTools: 0,
    bays: 1,
    active: 1,
    cars: [],
    market: [],
    jobs: [],
    stock: parts.map(() => 0),
    staff: [],
    clock: now,
    zone,
    start: 9,
    end: 17,
    ledger: [],
    news: [],
    hires: 0,
    done: 0,
  };
  let c = make(s, 0, -1);
  c.wear = [88, 78, 82, 84];
  c.log = ["Starter project · gifted"];
  s.cars = [c];
  arrivals(s);
  return s;
}
export const quote = (j: Job) => Math.round((j.book * j.rate * 100) / 60);
export function tests(c: Car) {
  return [
    -1,
    ...faults.map((_, i) => i).filter((i) => faults[i].g === defect(c).g),
  ];
}
export function testInfo(i: number, s?: State, c?: Car) {
  const practice =
    s && c ? Math.min(4, Math.floor(s.knowledge[defect(c).g] / 2)) : 0;
  return i < 0
    ? { name: "OBD-II scan", minutes: 5, cost: 0, tool: 0 }
    : {
        name: faults[i].test,
        minutes: 10 + faults[i].level * 4 - practice,
        cost: faults[i].level * 2,
        tool: faults[i].level,
      };
}
export const required = (c: Car) =>
  c.fixed
    ? 0
    : Math.max(
        c.diagnosticTier,
        Math.min(
          ...tests(c)
            .slice(1)
            .map((i) => faults[i].level),
        ),
      );
export const freeBay = (s: State, c: Car) =>
  Array.from({ length: s.bays }, (_, i) => i).find(
    (i) => i >= required(c) && !s.jobs.some((j) => j.bay === i),
  ) ?? -1;
export function labor(s: State, c: Car, min: number) {
  check(
    s.used + min <= capacity,
    "Shift full. Advance the service day in Jobs. Open orders carry over.",
  );
  s.used += min;
  c.minutes += min;
}
export function start(s: State, j: Job) {
  check(j.bay === -1 && s.jobs.includes(j));
  let bay = freeBay(s, j.car);
  check(
    bay >= 0 && s.levelTools >= required(j.car),
    "Suitable bay or tools unavailable.",
  );
  j.bay = bay;
}
export function authorize(s: State, c: Car) {
  const j = s.jobs.find((j) => j.car === c);
  check(
    j ? j.bay >= 0 && !j.who : s.cars.includes(c) && freeBay(s, c) >= 0,
    "An available bay is required.",
  );
  return j;
}
export function test(s: State, c: Car, i: number) {
  authorize(s, c);
  check(!c.fixed && tests(c).includes(i) && !(i in c.evidence));
  let t = testInfo(i, s, c);
  check(s.levelTools >= t.tool, "Missing test equipment.");
  labor(s, c, t.minutes);
  if (t.cost) money(s, -t.cost * 100, t.name);
  c.spent += t.cost * 100;
  c.evidence[i] =
    i < 0
      ? scans[defect(c).g]
      : i === c.fault
        ? faults[i].positive
        : faults[i].negative;
}
export const prepaid = (j: Job | undefined) => !!j && j.car.fault === 1;
export function reserve(s: State, c: Car, i: number, j?: Job) {
  const id = service + i,
    cost = faults[i].cost * 100;
  if (prepaid(j)) return;
  if (s.stock[id]) s.stock[id]--;
  else money(s, -cost, faults[i].name + " · #" + c.id, "parts");
  c.spent += cost;
}
export function repair(s: State, c: Car, i: number) {
  const j = authorize(s, c);
  check(
    !c.verified &&
      !c.tried.includes(i) &&
      i >= 0 &&
      tests(c).includes(i) &&
      (!defect(c).g ? c.fault === i : true),
  );
  check(
    !defect(c).g || Object.keys(c.evidence).length,
    "Record a test before proposing repairs.",
  );
  check(
    s.levelTools >= faults[i].level && s.bays > faults[i].level,
    "Requires additional equipment and bay.",
  );
  labor(s, c, faults[i].mins);
  reserve(s, c, i, j);
  c.tried.push(i);
  c.log.unshift("Fitted " + faults[i].name);
}
export const installationDue = (c: Car) =>
  !!c.tried.length &&
  !c.verified &&
  !!c.log
    .find((l) => /^(Fitted |Verification failed|Verified )/.test(l))
    ?.startsWith("Fitted ");
export function verify(s: State, c: Car) {
  authorize(s, c);
  check(installationDue(c) && (c.bench?.loose ?? -1) === -1);
  labor(s, c, 6);
  c.verified = c.fixed = c.tried.includes(c.fault);
  c.log.unshift(
    c.fixed
      ? "Verified · complaint resolved"
      : "Verification failed · symptom remains",
  );
  if (c.fixed) c.wear = c.wear.map((x) => cap(x + 5));
}
export const invoice = (j: Job) =>
  j.car.bench?.machined && j.car.fault === 13
    ? quote(j) + 1800
    : quote(j) + (prepaid(j) ? 0 : Math.round(defect(j.car).cost * 115));
export function close(s: State, j: Job, ok: boolean, auto = false) {
  const c = j.car,
    f = defect(c),
    e = s.staff.find((e) => e.id === j.who);
  check(
    s.jobs.includes(j) && j.bay >= 0 && !!j.who === auto && (!ok || c.verified),
  );
  const rev = ok ? invoice(j) : 0,
    delay = Math.max(0, c.minutes - j.book - 20);
  const score = ok
    ? cap(
        5 -
          delay / 100 -
          Math.max(0, c.tried.length - 1) * 0.85 -
          Math.min(0.6, (c.bench?.retries ?? 0) * 0.12) -
          (s.day - j.day) * 0.15,
        2,
        5,
      )
    : 1;
  const xp = ok ? 18 + Math.floor(j.book / 6) : 0;
  money(
    s,
    rev,
    (ok ? "Invoice" : "Failed") + " #" + c.id + " · " + f.name,
    "work",
  );
  s.done++;
  s.stars.push(score);
  s.xp += xp;
  if (ok && !auto) s.knowledge[f.g]++;
  const msg =
    "#" +
    c.id +
    " · " +
    (ok ? "Verified" : "Unresolved") +
    " · " +
    f.name +
    " · " +
    score.toFixed(1) +
    "★ · " +
    Math.round((100 * j.book) / Math.max(1, c.minutes)) +
    "% efficiency · " +
    (rev - c.spent) / 100 +
    " USD margin before payroll · +" +
    xp +
    " XP";
  add(s, msg);
  if (e) {
    e.jobs++;
    e.earned += rev - c.spent;
    e.history.unshift(msg);
    e.history = e.history.slice(0, 10);
    if (ok) {
      e.xp += 20;
      e.skill[f.g] = cap(e.skill[f.g] + 5);
      e.morale = cap(e.morale + 2);
    } else {
      e.errors++;
      e.morale = cap(e.morale - 6);
    }
  }
  s.jobs.splice(s.jobs.indexOf(j), 1);
  return msg;
}
export function next(s: State) {
  check(
    s.used > 0 ||
      s.jobs.some((j) => j.bay >= 0) ||
      s.jobs.length === 0 ||
      s.cash < 5000 ||
      s.ledger.some((l) => l.day === s.day && l.type === "work"),
    "Work an order or inspect a listing first.",
  );
  money(s, -Math.min(s.cash, 2500), "Daily overhead");
  s.day++;
  s.used = 0;
  arrivals(s);
}
export function inspect(s: State, c: Car) {
  check(s.market.includes(c) && !c.spent);
  labor(s, c, 12);
  money(s, -3500, "Inspection #" + c.id);
  c.spent = 3500;
  c.evidence[-1] = scans[defect(c).g];
}
export function buy(s: State, c: Car) {
  check(s.market.includes(c));
  money(s, -c.price, "Bought " + models[c.m].name, "trade");
  s.market.splice(s.market.indexOf(c), 1);
  c.log.push("Purchased on day " + s.day);
  s.cars.push(c);
  s.active = c.id;
}
export function sell(s: State, c: Car) {
  check(s.cars.includes(c));
  money(s, value(c), "Sold " + models[c.m].name, "trade");
  add(
    s,
    models[c.m].name +
      " sold · " +
      (value(c) - basis(c)) / 100 +
      " USD after costs",
  );
  s.cars.splice(s.cars.indexOf(c), 1);
  s.active = s.cars[0]?.id ?? 0;
}
export function purchase(s: State, i: number) {
  let c = current(s);
  check(c && !fit(c, i));
  money(s, -parts[i].cost * 100, parts[i].name, "parts");
  s.stock[i]++;
}
export function install(s: State, i: number, remove = false) {
  let c = current(s);
  check(c && i >= 0 && i < service);
  let p = parts[i],
    old = c.mods[p.slot];
  check(freeBay(s, c) >= 0, "Free a suitable bay first.");
  if (remove) {
    check(
      old === i && !Object.values(c.mods).some((j) => parts[j].need === p.slot),
      "Remove dependent parts first.",
    );
    delete c.mods[p.slot];
  } else {
    check(!fit(c, i));
    if (!s.stock[i]) purchase(s, i);
    s.stock[i]--;
    c.mods[p.slot] = i;
  }
  if (old != null) s.stock[old]++;
  c.log.unshift((remove ? "Removed " : "Installed ") + p.name);
}
export function run(s: State) {
  let c = current(s);
  check(c && c.fixed, "Resolve the complaint first.");
  money(s, -7500, "Dyno · " + models[c.m].name);
  c.spent += 7500;
  let { curve, hp, tq, acc } = stats(c);
  c.runs.unshift({
    id: ++s.seq,
    name: "Pull " + (c.runs.length + 1) + " · Day " + s.day,
    hp,
    tq,
    acc,
    curve,
    day: s.day,
  });
  c.miles += 3;
  c.wear[1] = cap(c.wear[1] - (c.mods.tires === 7 ? 2 : 1));
}
export function upgrade(s: State, tool: boolean) {
  let n = (tool ? s.levelTools : s.bays - 1) + 1;
  check(n <= 3 && tier(s) > n, "Reach the required shop level and reputation.");
  money(
    s,
    -100 * (tool ? toolPrices : bayPrices)[n],
    tool ? "Tools" : "New bay",
  );
  if (tool) s.levelTools++;
  else s.bays++;
}
export const assignment = (s: State, e: Tech) =>
  s.jobs.find((j) => j.who === e.id);
export const expected = (e: Tech) =>
  wages[e.role] + Math.floor(Math.max(0, e.xp - gates[e.role]) / 100);
export const specialty = (role: number) => [0, 4, 2, 7, 9][role];
export function recruit(s: State, role: number) {
  const pic =
    [0, 1, 2, 3]
      .map((i) => (s.hires + role + i) % 4)
      .find((p) => !s.staff.some((e) => e.pic === p)) ?? (s.hires + role) % 4;
  return {
    id: s.seq + 1,
    name: candidates[pic + (Math.floor(s.hires / 4) % 2) * 4],
    role,
    pic,
    wage: wages[role],
    on: true,
    skill: groups.map((_, i) =>
      cap(34 + role * 11 + (i === specialty(role) ? 17 : 0)),
    ),
    xp: gates[role],
    training: role,
    morale: 82,
    fatigue: 0,
    minutes: 0,
    paid: 0,
    owed: 0,
    jobs: 0,
    errors: 0,
    earned: 0,
    history: [],
    stress: 0,
    carry: 0,
  } satisfies Tech;
}
export function hire(s: State, role: number) {
  check(
    role >= 0 && role < 5 && tier(s) >= role + 2 && s.staff.length < s.bays,
    "Requires shop tier and free staff capacity.",
  );
  money(s, -100 * (120 + role * 150), "Recruitment");
  const e = recruit(s, role);
  s.seq++;
  s.hires++;
  s.staff.push(e);
}
export function dismiss(s: State, e: Tech, quit = false) {
  check(s.staff.includes(e));
  if (!quit && e.owed) {
    money(s, -e.owed, "Wages due", "payroll");
    e.owed = 0;
  }
  const j = assignment(s, e);
  if (j) {
    j.who = 0;
    j.left = 0;
    j.bay = -1;
    if (!prepaid(j)) {
      s.stock[service + j.car.fault]++;
      j.car.spent -= defect(j.car).cost * 100;
    }
  }
  add(s, e.name + (quit ? " resigned" : " left") + " · " + e.jobs + " jobs");
  if (e.owed) {
    e.on = false;
    e.role = -1;
    return;
  }
  s.staff.splice(s.staff.indexOf(e), 1);
}
export function train(s: State, e: Tech) {
  check(
    !assignment(s, e) &&
      e.role >= 0 &&
      e.training === e.role &&
      e.role < 4 &&
      e.xp >= gates[e.role + 1],
    "Earn experience and finish current work first.",
  );
  money(s, -15000, "Training");
  e.training++;
  e.skill = e.skill.map((v) => cap(v + 6));
}
export function promote(s: State, e: Tech) {
  check(
    e.role >= 0 &&
      e.training > e.role &&
      e.xp >= gates[e.role + 1] &&
      Math.max(...e.skill) >= 50 + e.role * 6 &&
      tier(s) >= e.role + 3,
    "Requires training, skill and shop tier.",
  );
  e.role++;
  e.wage = Math.max(expected(e), e.wage);
  e.morale = cap(e.morale + 10);
}
export function raise(e: Tech) {
  check(e.role >= 0);
  e.wage++;
  e.morale = cap(e.morale + 6);
}
export function eligibility(s: State, e: Tech, j: Job) {
  if (!e.on || e.owed || e.role < 0 || assignment(s, e))
    return "Off duty or busy";
  if (
    j.bay >= 0 ||
    j.car.tried.length ||
    j.car.minutes ||
    freeBay(s, j.car) < 0
  )
    return "Order or bay busy";
  const g = defect(j.car).g,
    r = required(j.car);
  if (
    e.role < (g === 0 ? 0 : g === 9 ? 4 : r + 1) ||
    e.skill[g] < 30 + r * 10 ||
    s.levelTools < r
  )
    return "Outside qualifications";
  return "";
}
export function estimate(e: Tech, j: Job) {
  return Math.ceil(
    ((j.book * 0.54) /
      (0.75 + e.skill[defect(j.car).g] / 100 + e.morale / 320)) *
      (1 + e.fatigue / 200),
  );
}
export function assign(s: State, e: Tech, j: Job) {
  check(
    s.staff.includes(e) && !eligibility(s, e, j),
    "Cannot assign this order.",
  );
  start(s, j);
  reserve(s, j.car, j.car.fault, j);
  j.who = e.id;
  j.left = j.duration = estimate(e, j);
  check(
    s.cash >= Math.ceil((e.wage * 100 * j.left) / 60),
    "Insufficient payroll reserve.",
  );
  j.risk = cap(
    0.11 +
      required(j.car) * 0.045 -
      e.skill[defect(j.car).g] * 0.0013 -
      s.levelTools * 0.009 +
      (100 - e.morale) * 0.001 +
      e.fatigue * 0.002,
    0.015,
    0.6,
  );
}
const formatters = new Map<string, Intl.DateTimeFormat>();
export function localMinute(time: number, zone: string) {
  let fmt = formatters.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-GB", {
      hourCycle: "h23",
      timeZone: zone,
      hour: "2-digit",
      minute: "2-digit",
    });
    formatters.set(zone, fmt);
  }
  const [h, m] = fmt.format(time).split(":").map(Number);
  return h * 60 + m;
}
export function onShift(s: State, at = s.clock) {
  let t = localMinute(at, s.zone);
  return t >= s.start * 60 && t < s.end * 60;
}
export function catchup(s: State, now: number) {
  let start = Math.floor(s.clock / 60000),
    end = Math.floor(now / 60000);
  let net = s.cash,
    xp = s.xp,
    done = s.done,
    pay = 0,
    seq = s.news[0],
    errors = 0;
  if (end <= start) return;
  if (end - start > 60 * 24 * 60) {
    start = end - 60 * 24 * 60;
    add(s, "Absence limited to the latest 60 days.");
  }
  if (s.staff.length) {
    // Work in local hour windows. Re-evaluate wall time at every boundary (including DST).
    for (let t = start; t < end; ) {
      const local = localMinute(t * 60000, s.zone),
        span = Math.min(end - t, 60 - (local % 60));
      t += span;
      for (let e of [...s.staff]) {
        if (e.role < 0) continue;
        if (!e.on || local < s.start * 60 || local >= s.end * 60) {
          e.fatigue = cap(e.fatigue - span / 10);
          continue;
        }
        let left = span;
        while (left && e.role >= 0 && s.staff.includes(e)) {
          const j = assignment(s, e);
          const block = Math.min(left, j?.left ?? left);
          const affordable = Math.max(
            0,
            Math.floor(((s.cash + 1) * 60 - 1 - e.carry) / (e.wage * 100)),
          );
          let n = e.owed ? 0 : Math.min(block, affordable);
          if (!n) {
            if (!e.owed) {
              add(s, e.name + " · missed shift, unpaid wages");
              e.owed = Math.ceil((e.wage * 100) / 60);
            }
            e.morale = cap(e.morale - left / 9);
            if (e.morale === 0) dismiss(s, e, true);
            break;
          }
          left -= n;
          let units = e.wage * 100 * n + e.carry,
            cost = Math.floor(units / 60);
          e.carry = units % 60;
          money(s, -cost, e.name + " · wages", "payroll");
          pay += cost;
          e.paid += cost;
          e.minutes += n;
          e.fatigue = cap(e.fatigue + n * (j ? 0.36 : -0.08));
          if (e.wage < expected(e) || e.fatigue >= 85) {
            if (!e.stress) add(s, e.name + " · requests a raise or rest");
            e.stress += n;
            e.morale = cap(e.morale - n / 12);
          } else e.stress = 0;
          if (!e.morale) {
            dismiss(s, e, true);
            break;
          }
          if (j) {
            j.left -= n;
            if (!j.left) {
              let ok = j.roll >= j.risk;
              j.car.minutes = Math.round(j.book * (ok ? 1 : 1.45));
              j.car.verified = j.car.fixed = ok;
              if (!ok) {
                errors++;
                let loss = Math.min(s.cash, 1800);
                money(s, -loss, "Comeback · #" + j.car.id);
                j.car.spent += loss;
              }
              close(s, j, ok, true);
            }
          }
        }
      }
    }
  }
  s.clock = now;
  return {
    minutes: end - start,
    pay,
    net: s.cash - net,
    xp: s.xp - xp,
    done: s.done - done,
    errors,
    latest: s.news[0] !== seq ? s.news[0] : "",
  };
}
