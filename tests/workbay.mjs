import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../src/service.ts";
import * as E from "../src/engine.ts";
import { decode } from "../src/store.ts";
function rig(id, full = false) {
  const s = E.fresh(Date.now(), 642);
  let j = s.jobs[0],
    c = j.car;
  c.fault = id;
  if (full) {
    s.bays = 4;
    s.levelTools = 3;
    s.cash = 500000;
  }
  E.start(s, j);
  return { s, j, c };
}
test("oil • dry start blocked, metered refill, leak check, single kit and original 26 minutes", () => {
  let { s, j, c } = rig(0),
    p = B.spec(c);
  assert.throws(() => B.oil(s, c, "run"));
  B.oil(s, c, "drain");
  assert.equal(s.cash, 233100);
  s = decode(JSON.stringify(s));
  j = s.jobs[0];
  c = j.car;
  assert.throws(() => B.oil(s, c, "drain"));
  B.oil(s, c, "plug", p.plug);
  B.oil(s, c, "filter", p.filter);
  B.oil(s, c, "fill", p.grade, p.amount);
  B.oil(s, c, "dip");
  B.oil(s, c, "light", 1);
  assert.throws(() => B.oil(s, c, "run"));
  B.oil(s, c, "light", 2);
  B.oil(s, c, "run");
  assert(c.verified);
  assert.equal(s.used, 26);
  E.close(s, j, true);
  assert.equal(s.cash, 239485);
});
test("oil • incorrect material, seal, grade and fill require actual correction and incur costs", () => {
  let { s, c } = rig(0),
    p = B.spec(c);
  for (let cmd of [
    ["drain"],
    ["plug", 50],
    ["filter", 1],
    ["fill", 0, 50],
    ["dip"],
    ["light", 1],
    ["light", 2],
  ])
    B.oil(s, c, ...cmd);
  assert.throws(() => B.oil(s, c, "run"));
  B.oil(s, c, "drain");
  B.oil(s, c, "plug", p.plug);
  B.oil(s, c, "filter", p.filter);
  B.oil(s, c, "fill", p.grade, 11);
  B.oil(s, c, "dip");
  assert.throws(() => B.oil(s, c, "run"));
  B.oil(s, c, "fill", p.grade, p.amount);
  assert(!c.bench.dipped);
  assert(c.spent > 1900);
});
test("brakes • machining uses thickness, no rotor inventory charge, bad adjustment needs rework", () => {
  let { s, c, j } = rig(13);
  c.miles = 122100;
  B.wheel(s, c);
  E.test(s, c, 13);
  assert.throws(() => B.fitService(s, c, 13, 56, true));
  c.miles++;
  assert.equal(B.reading(c, 13).n, "0.18");
  B.fitService(s, c, 13, 18, true);
  assert.equal(c.spent, 1200);
  assert.throws(() => B.confirmWork(s, c));
  B.fitService(s, c, 13, 56);
  B.confirmWork(s, c);
  assert.equal(c.spent, 1200);
  assert.equal(E.invoice(j), E.quote(j) + 1800);
  assert.equal(B.reading(c, 13).n, "0.03");
});
test("engine • code not conclusive, wrong repair remains measurable, fix and retest", () => {
  const { s, c } = rig(4);
  E.test(s, c, -1);
  E.test(s, c, 3);
  assert.equal(B.reading(c, 3).n, "2");
  B.fitService(s, c, 3, 10);
  B.confirmWork(s, c);
  assert(!c.verified && B.scan(c).misfires > 0);
  E.test(s, c, 4);
  B.fitService(s, c, 4, 22);
  B.confirmWork(s, c);
  assert(c.verified && B.scan(c).misfires === 0);
});
import * as D from "../src/data.ts";
test("catalog · every measurement, reference, instrument and procedure, before and after save", () => {
  for (let i = 1; i < D.faults.length; i++) {
    const { s, c } = rig(i, true);
    s.bays = 4;
    s.levelTools = 3;
    s.cash = 500000;
    if ([4, 5].includes(E.defect(c).g)) B.wheel(s, c);
    assert.ok(
      B.tools[B.instruments[i]] && B.functions[i] && B.reading(c, i).ref,
    );
    E.test(s, c, i);
    const before = B.reading(c, i);
    B.fitService(s, c, i, B.torque(i));
    const again = decode(JSON.stringify(s)),
      car = again.jobs[0].car;
    B.confirmWork(again, car);
    assert(car.verified);
    assert.notEqual(before.n, B.reading(car, i).n);
    E.close(again, again.jobs[0], true);
    assert.equal(again.done, 1);
  }
});
test("v1 fitted project can retest even after an upgrade log entry", () => {
  const { s, c } = rig(3);
  E.test(s, c, 3);
  E.repair(s, c, 3);
  c.log.unshift("Installed Forged wheels");
  assert(B.pending(c));
  B.confirmWork(s, c);
  assert(c.verified);
});
test("partial oil and seal state survives rollover and rejects inconsistent imports", () => {
  const { s, c } = rig(0);
  B.oil(s, c, "drain");
  E.next(s);
  const again = decode(JSON.stringify(s));
  assert(again.jobs[0].car.bench.drained);
  again.jobs[0].car.bench.dipped = true;
  assert.throws(() => decode(JSON.stringify(again)));
});
