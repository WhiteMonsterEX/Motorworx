import { validateBench } from "./service.ts";
import { fresh, check, localMinute, type State } from "./engine.ts";
import { models, faults, parts } from "./data.ts";
export const key = "motorworks.rc1",
  backup = key + ".backup";
export function decode(raw: string) {
  const s: State = JSON.parse(raw);
  const integers = (...v: number[]) =>
    v.every((i) => Number.isSafeInteger(i) && i >= 0);
  const values = (v: number[], length: number) =>
    Array.isArray(v) &&
    v.length === length &&
    v.every((i) => Number.isFinite(i) && i >= 0 && i <= 100);
  const strings = (v: string[]) =>
    Array.isArray(v) && v.every((i) => typeof i === "string");
  check(
    integers(
      s.seed,
      s.seq,
      s.xp,
      s.rev,
      s.day,
      s.cash,
      s.used,
      s.bays,
      s.levelTools,
      s.start,
      s.end,
      s.hires,
      s.done,
      s.active,
    ) &&
      s.start <= 16 &&
      s.start + 8 === s.end &&
      s.used <= 480 &&
      s.levelTools <= 3 &&
      s.day > 0 &&
      typeof s.zone === "string",
  );
  check(
    strings(s.news) &&
      s.stars.every((i) => Number.isFinite(i) && i >= 1 && i <= 5) &&
      s.knowledge.length === 10 &&
      integers(...s.knowledge),
  );
  check(
    s.ledger.every(
      (l) =>
        integers(l.id, l.day) &&
        Number.isSafeInteger(l.amount) &&
        typeof l.note === "string",
    ),
  );
  check(
    s.staff.every(
      (e) =>
        integers(
          e.id,
          e.xp,
          e.pic,
          e.wage,
          e.training,
          e.owed,
          e.minutes,
          e.jobs,
          e.errors,
          e.paid,
          e.carry,
        ) &&
        Number.isInteger(e.role) &&
        e.role >= -1 &&
        e.role <= 4 &&
        e.wage > 0 &&
        e.pic <= 3 &&
        values(e.skill, 10) &&
        strings(e.history) &&
        Number.isFinite(e.earned) &&
        values([e.morale, e.fatigue], 2),
    ),
  );

  check(
    s.v === 1 &&
      Number.isSafeInteger(s.cash) &&
      s.cash >= 0 &&
      Number.isSafeInteger(s.rev) &&
      Number.isFinite(s.clock) &&
      s.bays >= 1 &&
      s.bays <= 4 &&
      s.stock.length === parts.length &&
      s.stock.every((n) => Number.isInteger(n) && n >= 0),
    "Invalid or unsupported save.",
  );
  check(
    [
      s.staff,
      s.market,
      s.cars,
      s.jobs,
      s.news,
      s.ledger,
      s.stars,
      s.knowledge,
    ].every(Array.isArray),
  );
  localMinute(s.clock, s.zone);
  const cars = [...s.cars, ...s.market, ...s.jobs.map((j) => j.car)];
  check(new Set(cars.map((c) => c.id)).size === cars.length);
  for (const c of cars)
    check(
      models[c.m] &&
        (c.fault === -1 || faults[c.fault]) &&
        c.wear.length === 4 &&
        Array.isArray(c.log) &&
        Array.isArray(c.runs) &&
        Object.values(c.mods).every((i) => parts[i]) &&
        c.runs.every((r) => typeof r.name === "string" && r.curve.length > 0),
    );
  for (const j of s.jobs)
    check(j.bay < s.bays && (!j.who || s.staff.some((e) => e.id === j.who)));

  check(s.cars.length ? s.cars.some((c) => c.id === s.active) : s.active === 0);
  for (const c of cars) {
    if (c.bench) validateBench(c.bench);
    if (c.diagnosticTier == null) c.diagnosticTier = 0;
    check(integers(c.diagnosticTier) && c.diagnosticTier < s.bays);
    check(
      integers(c.id, c.m, c.miles, c.spent, c.price, c.minutes, ...c.tried) &&
        Number.isInteger(c.fault) &&
        values(c.wear, 4) &&
        strings(c.log) &&
        typeof c.fixed === "boolean" &&
        typeof c.verified === "boolean" &&
        (c.fixed || c.fault >= 0),
    );
    check(
      Object.entries(c.mods).every(
        ([slot, i]) =>
          integers(i) && parts[i].slot === slot && parts[i].fit.includes(c.m),
      ) && strings(Object.values(c.evidence)),
    );
    for (const r of c.runs)
      check(
        integers(r.id, r.hp, r.tq, r.day) &&
          Number.isFinite(r.acc) &&
          r.curve.every(
            (p) =>
              Number.isFinite(p.rpm) &&
              Number.isFinite(p.h) &&
              Number.isFinite(p.t),
          ),
      );
  }
  const occupied = s.jobs.filter((j) => j.bay >= 0);
  check(new Set(occupied.map((j) => j.bay)).size === occupied.length);
  for (const j of s.jobs)
    check(
      j.car.fault >= 0 &&
        Number.isInteger(j.bay) &&
        j.bay >= -1 &&
        integers(j.book, j.rate, j.who, j.left, j.duration, j.day) &&
        Number.isFinite(j.roll) &&
        Number.isFinite(j.risk) &&
        (!j.who || j.left > 0),
    );
  return s;
}
export function load() {
  const main = localStorage.getItem(key),
    other = localStorage.getItem(backup);
  if (!main && !other) return { s: fresh(), warning: "" };
  for (const raw of [main, other])
    if (raw)
      try {
        return {
          s: decode(raw),
          warning:
            raw === main
              ? ""
              : "Recovered previous checkpoint. Inspect your balance.",
        };
      } catch {}
  throw Error("Save damaged. Import a backup or confirm a fresh start.");
}
export function write(s: State) {
  const old = localStorage.getItem(key);
  if (old) {
    let valid = false;
    try {
      decode(old);
      valid = true;
    } catch {}
    if (valid) localStorage.setItem(backup, old);
  }
  s.rev++;
  localStorage.setItem(key, JSON.stringify(s));
}
