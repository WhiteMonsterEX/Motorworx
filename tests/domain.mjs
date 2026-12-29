import test from "node:test";
import assert from "node:assert/strict";
import * as E from "../src/engine.ts";
import * as D from "../src/data.ts";
import { decode } from "../src/store.ts";
const time = (t) => Date.parse("2026-03-" + t + ":00Z");
const game = (at = "07T08:00", zone = "UTC") => E.fresh(time(at), 314, zone);
const staff = (at, zone) => {
  let s = game(at, zone);
  s.xp = 100;
  E.hire(s, 0);
  return [s, s.staff[0], s.jobs[0]];
};
function complete(s, j) {
  E.start(s, j);
  let c = j.car;
  if (E.defect(c).g) E.test(s, c, c.fault);
  E.repair(s, c, c.fault);
  E.verify(s, c);
  assert(c.verified);
  E.close(s, j, true);
}
test("fresh opening, three real invoices, one payout each, rating and growth", () => {
  const s = game(),
    cash = s.cash;
  assert.deepEqual([s.bays, s.jobs.length, s.staff.length], [1, 3, 0]);
  assert.deepEqual(
    s.jobs.map((j) => E.defect(j.car).g),
    [0, 1, 4],
  );
  assert.throws(() => E.next(s));
  for (const j of [...s.jobs]) {
    let old = s.cash;
    complete(s, j);
    assert(s.cash > old);
    assert.throws(() => E.close(s, j, true));
  }
  assert.equal(s.done, 3);
  assert(s.cash - cash < 40000);
  assert(s.used < 220);
  assert.throws(() => E.upgrade(s, false));
  E.next(s);
  complete(s, s.jobs[0]);
  assert.equal(E.level(s), 2);
  E.upgrade(s, false);
  E.upgrade(s, true);
  E.next(s);
  assert(s.jobs.length > 3);
});
test("same scan, stable observations, costly rework, failure and recovery", () => {
  const a = game(),
    b = game();
  b.jobs[1].car.fault = 3;
  a.jobs[1].car.fault = 4;
  for (let s of [a, b]) {
    let j = s.jobs[1],
      c = j.car;
    E.start(s, j);
    E.test(s, c, -1);
    E.test(s, c, 3);
    assert.throws(() => E.test(s, c, 3));
  }
  let j = a.jobs[1],
    c = j.car;
  assert.equal(c.evidence[-1], b.jobs[1].car.evidence[-1]);
  assert.notEqual(c.evidence[3], b.jobs[1].car.evidence[3]);
  let old = a.cash;
  E.repair(a, c, 3);
  E.verify(a, c);
  assert(!c.verified && a.cash < old);
  assert.throws(() => E.close(a, j, true));
  assert.throws(() => E.verify(a, c));
  E.repair(a, c, 4);
  E.verify(a, c);
  E.close(a, j, true);
  assert(a.stars[0] < 5);
  E.close(b, b.jobs[1], false);
  assert.equal(b.xp, 0);
  b.cash = 0;
  E.next(b);
  complete(b, b.jobs[0]);
  assert(b.cash > 2500);
});
test("all templates usable with required tools and compatible model", () => {
  D.faults.forEach((f, i) => {
    let s = game(),
      j = s.jobs[1];
    j.car.fault = i;
    s.bays = 4;
    s.levelTools = 3;
    complete(s, j);
    assert.equal(s.knowledge[f.g], 1);
  });
});
test("service minutes cap and next day resume, no unlocked advanced work early", () => {
  let s = game(),
    j = s.jobs[1];
  j.car.fault = 9;
  assert.throws(() => E.start(s, j));
  s.levelTools = 1;
  s.bays = 2;
  E.start(s, j);
  s.used = 479;
  assert.throws(() => E.test(s, j.car, -1));
  E.next(s);
  E.test(s, j.car, -1);
  assert.equal(s.used, 5);
});
test("market and project accounting with single purchase and sale", () => {
  const s = game(),
    old = s.cash,
    c = s.market[2];
  E.inspect(s, c);
  assert.throws(() => E.inspect(s, c));
  E.buy(s, c);
  assert.throws(() => E.buy(s, c));
  E.test(s, c, c.fault);
  E.repair(s, c, c.fault);
  E.verify(s, c);
  E.install(s, 2);
  let delta = E.value(c) - E.basis(c);
  E.sell(s, c);
  assert.equal(s.cash - old, delta);
  assert.throws(() => E.sell(s, c));
});
test("parts, compound stats, dyno relationship, preview, persistence", () => {
  const s = game(),
    c = E.current(s);
  E.run(s);
  E.purchase(s, 0);
  E.install(s, 0);
  assert.equal(s.stock[0], 0);
  assert.throws(() => E.install(s, 0));
  E.install(s, 0, true);
  assert.equal(s.stock[0], 1);
  assert.throws(() => E.install(s, 0, true));
  assert.throws(() => E.purchase(s, 4));
  E.preview(c, 11);
  assert.equal(c.mods.paint, undefined);
  E.install(s, 11);
  E.install(s, 2);
  E.run(s);
  let copy = decode(JSON.stringify(s)),
    r = copy.cars[0].runs;
  assert.equal(copy.cars[0].mods.paint, 11);
  assert(r[0].hp > r[1].hp);
  for (let p of r[0].curve) assert.equal((p.t * p.rpm) / 5252, p.h);
  c.m = 1;
  assert.throws(() => E.install(s, 4));
  s.cash = 500000;
  E.install(s, 5);
  E.install(s, 4);
  assert.throws(() => E.install(s, 5, true));
});
test("employee qualification, reservation, payroll and XP, reopen and rollback", () => {
  let [s, e, j] = staff();
  assert.throws(() => E.assign(s, e, s.jobs[1]));
  s.stock[D.service] = 1;
  j.roll = 0.99;
  E.assign(s, e, j);
  assert.equal(s.stock[D.service], 0);
  assert.throws(() => E.start(s, j));
  assert.throws(() => E.assign(s, e, j));
  assert.throws(() => E.repair(s, j.car, 0));
  E.catchup(s, time("07T10:00"));
  assert.equal(e.minutes, 60);
  assert.equal(s.done, 1);
  assert.equal(e.xp, 20);
  E.catchup(s, time("07T18:00"));
  assert.equal(e.minutes, 480);
  assert.equal(e.paid, 11200);
  assert.equal(s.done, 1);
  let cash = s.cash;
  E.catchup(s, time("07T18:00"));
  E.catchup(s, time("06T10:00"));
  assert.equal(s.cash, cash);
  assert.throws(() => E.train(s, e));
  let skills = e.skill.slice();
  E.raise(e);
  assert.deepEqual(e.skill, skills);
  assert(e.morale > 82);
  e.xp = 40;
  E.train(s, e);
  assert.throws(() => E.promote(s, e));
  s.xp = 300;
  E.promote(s, e);
  assert.equal(e.role, 1);
});
test("overnight carry, no simulated day credit, off-duty pause and seeded error", () => {
  let [s, e, j] = staff("07T16:58");
  j.roll = 0;
  e.fatigue = 90;
  E.assign(s, e, j);
  let copy = decode(JSON.stringify(s));
  E.next(s);
  assert.equal(j.left, j.duration);
  E.catchup(s, time("08T08:00"));
  assert.equal(j.left, j.duration - 2);
  e.on = false;
  E.catchup(s, time("08T09:15"));
  assert.equal(j.left, j.duration - 2);
  e.on = true;
  E.catchup(s, time("08T10:00"));
  E.catchup(copy, time("08T10:00"));
  assert.equal(e.errors, 1);
  assert.equal(copy.staff[0].errors, 1);
  assert(s.stars[0] === 1 && e.earned < 0);
});
test("central zone DST, multi-day idle, host timezone independent", () => {
  let [s, e] = staff("07T08:00", "America/Chicago");
  E.catchup(s, time("09T23:00"));
  assert.equal(e.minutes, 1440);
  assert.equal(s.done, 0);
  const [a, b] = staff("08T06:00", "America/Chicago");
  a.start = 0;
  a.end = 8;
  E.catchup(a, time("08T15:00"));
  assert.equal(b.minutes, 420);
  const [d, g] = staff("07T08:00", "America/Chicago");
  d.clock = Date.parse("2026-11-01T05:00:00Z");
  d.start = 0;
  d.end = 8;
  E.catchup(d, Date.parse("2026-11-01T14:00:00Z"));
  assert.equal(g.minutes, 540);
});
test("unpaid or underpaid workers warn and resign, no free labor", () => {
  let [s, e, j] = staff();
  E.assign(s, e, j);
  s.cash = 0;
  E.catchup(s, time("07T18:00"));
  assert(e.owed > 0 && s.news.some((n) => n.includes("unpaid")));
  E.catchup(s, time("09T18:00"));
  assert.equal(e.role, -1);
  assert(!j.who && s.done === 0);
  assert.throws(() => E.assign(s, e, j));
  let [b, u] = staff();
  u.wage = 10;
  E.catchup(b, time("07T18:00"));
  assert(u.stress);
  E.catchup(b, time("10T18:00"));
  assert(!b.staff.length);
});
test("late shop can earn through limited appointments, finite time and reserved orders", () => {
  let s = game();
  s.xp = 3500;
  s.levelTools = 3;
  s.bays = 4;
  s.used = 10;
  E.next(s);
  let cash = s.cash;
  assert(s.jobs.length <= 10 && s.market.length === 6);
  for (let j of [...s.jobs]) {
    if (s.used + 200 > 480) break;
    complete(s, j);
  }
  assert(s.cash > cash && s.used <= 480);
});
test("corruption and unsupported save versions rejected before replacement", () => {
  const s = game();
  for (let bad of [
    { v: 2 },
    { jobs: [{}] },
    { cash: -10 },
    { staff: [{ role: 0 }] },
    { zone: "bad zone" },
    { active: 999 },
    { start: 11 },
    { xp: "a" },
  ])
    assert.throws(() => decode(JSON.stringify({ ...s, ...bad })));
});
test("qualifications and task cost cannot be bypassed through a day change", () => {
  const [s, e, j] = staff();
  E.assign(s, e, j);
  const cash = s.cash;
  E.next(s);
  assert.equal(s.cash, cash - 2500);
  assert.equal(E.assignment(s, e).car.id, j.car.id);
  assert.throws(() => E.start(s, s.jobs[1]));
  const before = j.left;
  E.catchup(s, time("07T08:59"));
  assert.equal(j.left, before);
  E.catchup(s, time("07T09:01"));
  assert.equal(j.left, before - 1);
});
test("initial v1 export loads after diagnostic tier field was added", () => {
  const old = game();
  for (const c of [...old.market, ...old.cars, ...old.jobs.map((j) => j.car)])
    delete c.diagnosticTier;
  const restored = decode(JSON.stringify(old));
  assert.equal(restored.cars[0].diagnosticTier, 0);
  assert.equal(restored.jobs[1].car.fault, old.jobs[1].car.fault);
});
