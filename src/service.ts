// Simulation-only tolerances and readings. Persistent work is attached to the actual vehicle.
import * as E from "./engine.ts";
import * as D from "./data.ts";
import type { State, Car } from "./engine.ts";
export type Bench = {
  drained: boolean;
  plug: number;
  filter: number;
  grade: number;
  amount: number;
  dipped: boolean;
  checked: number;
  lifted: boolean;
  machined: boolean;
  loose: number;
  last: number;
  retries: number;
};
export const blank = (): Bench => ({
  drained: false,
  plug: -1,
  filter: -1,
  grade: -1,
  amount: 0,
  dipped: false,
  checked: 0,
  lifted: false,
  machined: false,
  loose: -1,
  last: -1,
  retries: 0,
});
export const work = (c: Car) => c.bench ?? blank();
export const oils = ["0W-20", "5W-30", "10W-40"],
  filters = ["F16", "T42", "R88"];
export const spec = (c: Car) => ({
  grade: [1, 0, 2, 1, 2, 0][c.m],
  filter: [0, 1, 0, 2, 1, 2][c.m],
  amount: [37, 46, 42, 51, 62, 55][c.m],
  plug: [28, 32, 24, 34, 30, 26][c.m],
});
export const settingName = (i: number) =>
  [1, 2, 11, 20, 27].includes(i)
    ? "Clip depth"
    : i === 9
      ? "Belt deflection"
      : i === 28
        ? "Rod length"
        : "Torque setting";
export const torque = (i: number) =>
  [
    16, 6, 9, 10, 22, 14, 42, 36, 12, 26, 12, 7, 18, 56, 32, 24, 26, 48, 40, 33,
    8, 22, 9, 12, 30, 12, 38, 8, 21, 15, 46,
  ][i];
export function clampWork(s: State, c: Car) {
  E.check(!c.fixed, "Already verified.");
  E.authorize(s, c);
  return (c.bench ??= blank());
}
function waste(s: State, c: Car, cost: number, minutes: number, why: string) {
  E.labor(s, c, minutes);
  if (cost) E.money(s, -cost * 100, why, "parts");
  c.spent += cost * 100;
  const b = work(c);
  b.retries++;
}
export function oil(
  s: State,
  c: Car,
  action: "drain" | "plug" | "filter" | "fill" | "dip" | "light" | "run",
  setting = 0,
  value = 0,
) {
  const b = clampWork(s, c),
    p = spec(c);
  E.check(c.fault === 0 && !c.tried.length);
  switch (action) {
    case "drain":
      E.check(!b.drained || b.amount > 0);
      if (!b.drained) {
        E.reserve(s, c, 0, E.authorize(s, c));
        E.labor(s, c, 6);
      } else waste(s, c, 12, 6, "Discarded refill");
      b.drained = true;
      b.plug = -1;
      b.amount = 0;
      b.grade = -1;
      b.dipped = false;
      b.checked = 0;
      break;
    case "plug":
      E.check(
        b.drained && Number.isInteger(setting) && setting >= 0 && setting <= 60,
      );
      if (b.plug !== -1)
        waste(s, c, b.plug > p.plug + 2 ? 3 : 0, 2, "Drain seal rework");
      else E.labor(s, c, 2);
      b.plug = setting;
      b.checked = 0;
      break;
    case "filter":
      E.check(b.drained && filters[setting] && b.filter !== setting);
      if (b.filter !== -1) waste(s, c, 7, 4, "Filter exchange");
      else E.labor(s, c, 4);
      b.filter = setting;
      b.checked = 0;
      break;
    case "fill":
      E.check(
        b.plug >= 0 &&
          b.filter >= 0 &&
          oils[setting] &&
          Number.isInteger(value) &&
          value > 0 &&
          value <= 75,
        "Seal the sump and fit a filter first.",
      );
      E.check(
        b.grade === -1 || b.grade === setting,
        "Drain before changing grades.",
      );
      E.check(value !== b.amount, "Select a different level.");
      if (!b.amount) E.labor(s, c, 5);
      else waste(s, c, value < b.amount ? 2 : 0, 2, "Excess oil recovered");
      b.amount = value;
      b.grade = setting;
      b.dipped = false;
      b.checked = 0;
      break;
    case "dip":
      E.check(b.amount > 0 && !b.dipped);
      E.labor(s, c, 1);
      b.dipped = true;
      break;
    case "light":
      E.check(
        b.dipped && (setting === 1 || setting === 2) && !(b.checked & setting),
      );
      b.checked |= setting;
      E.labor(s, c, 1);
      break;
    case "run":
      E.check(
        b.dipped &&
          b.checked === 3 &&
          b.amount === p.amount &&
          b.grade === p.grade &&
          b.filter === p.filter &&
          Math.abs(b.plug - p.plug) <= 2,
        "Resolve fluid and seal checks before running.",
      );
      c.tried.push(0);
      c.log.unshift("Fitted oil & filter");
      E.verify(s, c);
      break;
  }
}
export function wheel(s: State, c: Car) {
  let b = clampWork(s, c);
  E.check([4, 5].includes(E.defect(c).g) && !b.lifted);
  b.lifted = true;
}
export const rotorThickness = (c: Car) => (c.miles % 3 === 0 ? 22.3 : 24.2);
export const canCut = (c: Car) => rotorThickness(c) - 0.6 >= 22;
export const pending = E.installationDue;
export function fitService(
  s: State,
  c: Car,
  i: number,
  setting: number,
  cut = false,
) {
  const b = clampWork(s, c);
  E.check(
    i > 0 &&
      D.faults[i] &&
      Number.isInteger(setting) &&
      setting >= 0 &&
      setting <= 70,
  );
  E.check(
    ![4, 5].includes(E.defect(c).g) || b.lifted,
    "Remove the wheel first.",
  );
  E.check(E.defect(c).g !== 0 || i in c.evidence, "Inspect the part first.");
  if (b.loose !== -1) {
    E.check(b.loose === i);
    waste(s, c, 0, 3, "Adjust mounting");
  } else {
    E.check(!pending(c), "Check the previous installation first.");
    if (cut) {
      E.check(
        i === 13 &&
          E.defect(c).g === 4 &&
          13 in c.evidence &&
          !c.tried.includes(13) &&
          canCut(c),
        "Insufficient thickness or missing dial reading.",
      );
      E.labor(s, c, 44);
      E.money(s, -1200, "Rotor resurfacing", "parts");
      c.spent += 1200;
      b.machined = true;
      c.tried.push(13);
      c.log.unshift("Fitted resurfaced rotors");
    } else E.repair(s, c, i);
  }
  b.loose = Math.abs(setting - torque(i)) > 2 ? i : -1;
  b.last = i;
}
export function confirmWork(s: State, c: Car) {
  const b = clampWork(s, c);
  E.check(b.loose === -1, "Correct the mounting load before testing.");
  E.verify(s, c);
}
export function validateBench(b: Bench) {
  const z = blank();
  E.check(
    Object.keys(z).every((k) =>
      typeof z[k as keyof Bench] === "boolean"
        ? typeof b[k as keyof Bench] === "boolean"
        : Number.isSafeInteger(b[k as keyof Bench]),
    ),
  );
  E.check(
    b.plug >= -1 &&
      b.plug <= 60 &&
      b.retries >= 0 &&
      (!b.dipped || b.amount > 0) &&
      (!b.checked || b.dipped) &&
      (!b.amount || (b.drained && b.grade >= 0)),
  );
  E.check(
    b.amount >= 0 &&
      b.amount <= 75 &&
      b.grade >= -1 &&
      b.grade < 3 &&
      b.filter >= -1 &&
      b.filter < 3 &&
      b.checked >= 0 &&
      b.checked <= 3 &&
      b.loose >= -1 &&
      b.loose < D.faults.length &&
      b.last >= -1 &&
      b.last < D.faults.length,
  );
}
export const tools = [
  "Ratchet",
  "Filter strap",
  "Oil supply",
  "Lamp",
  "Pad gauge",
  "Dial gauge",
  "Grip tool",
  "Impact",
  "Scanner",
  "Meter",
  "Pressure",
  "Plug socket",
  "Torque",
  "Filter",
  "Mirror",
  "Funnel",
];
export const instruments = [
  3, 3, 3, 6, 11, 10, 10, 9, 9, 3, 8, 9, 10, 5, 4, 6, 6, 3, 6, 10, 8, 3, 8, 14,
  10, 9, 9, 9, 6, 10, 5,
];
export const functions = [
  "The sump collects the engine oil. The plug seals its lowest point.",
  "The pleated medium traps dust before air reaches the engine.",
  "The flexible blade must keep even contact across the glass.",
  "Each coil supplies the energy for one plug. A fault that follows a swapped coil travels with that component.",
  "A plug fires the mixture. An uneven gap or damaged insulator can disrupt combustion.",
  "An injector delivers fuel. Compare the pressure change with the other cylinders.",
  "Valves seal the cylinder. Low pressure with exhaust leakage points to a mechanical loss.",
  "The alternator replenishes the battery. Watch output under electrical load.",
  "The ground strap returns current. Resistance appears as excess voltage drop.",
  "The belt transfers rotation. Slip reduces driven accessory speed.",
  "The thermostat opens a coolant path. Cold downstream flow during a hot cycle suggests restriction.",
  "A relay provides power on command. Compare its input with the switched output.",
  "The radiator sheds heat. Pressure decay and a wet seam suggest a leak.",
  "The rotor should turn in one plane. A dial measures lateral variation. A cut removes 0.60 mm. The disc must retain at least 22.00 mm.",
  "The pad transfers friction to the rotor. Measure lining only. Thin material or glazing can change braking feel.",
  "The floating caliper centers on two pins. A short, rough stroke can leave a pad dragging.",
  "The link transfers load to the sway bar. Extra movement in the joint allows it to knock.",
  "The rubber bushing locates the arm. Separation lets the wheel move under load.",
  "The mount supports the strut as it turns. A sticking bearing needs more force to turn.",
  "The compressor creates a difference between high and low side pressure.",
  "The blend door controls the proportion of hot and cold air. Compare its position to the requested sweep.",
  "The condenser releases heat. Tracer dye accumulates at leaking seams.",
  "The sensor should register more air as the throttle opens. Compare the change in flow.",
  "The boot carries metered air. Escaping test smoke reveals an opening.",
  "The pump must maintain supply pressure as fuel demand increases.",
  "Battery voltage can look normal at rest and collapse when loaded.",
  "A stalled starter can draw very high current with no rotation.",
  "The relay switches the starter control circuit. Intermittent contact causes missed commands.",
  "The wastegate diverts exhaust gas. A partially open gate reduces boost.",
  "The charge pipe carries pressurized air. A falling test pressure points to a leak.",
  "The turbo shaft should turn with little lateral play. Wheel contact indicates lost clearance.",
];
export type Measure = [string, string, string, string];
const measures: Measure[] = [
  ["0", "100", "%", "Oil life"],
  ["81", "7", "%", "Intake restriction"],
  ["34", "0", "%", "Unswept area"],
  ["3", "2", "CYL", "Misfire after coil swap"],
  ["1.8", "0.9", "mm", "Plug gap"],
  ["0", "22", "kPa", "Pressure change"],
  ["74", "171", "psi", "Cylinder 2"],
  ["11.8", "14.1", "V", "Loaded output"],
  ["1.1", "0.08", "V", "Ground drop"],
  ["19", "1", "%", "Belt slip"],
  ["32", "88", "°C", "Outlet at 102 °C"],
  ["0", "12.5", "V", "Switched output"],
  ["24", "1", "kPa", "Pressure loss"],
  ["0.18", "0.03", "mm", "Lateral runout"],
  ["1.6", "8.4", "mm", "Friction lining"],
  ["1.2", "11.8", "mm", "Caliper travel"],
  ["4.6", "0.2", "mm", "Link play"],
  ["9", "1", "mm", "Bushing deflection"],
  ["14", "3", "Nm", "Turning effort"],
  ["24", "910", "kPa", "High / low split"],
  ["12", "99", "%", "Door sweep"],
  ["8", "0", "spots", "UV tracer"],
  ["0", "29", "g/s", "Airflow increase"],
  ["3", "0", "plumes", "Smoke escape"],
  ["118", "325", "kPa", "Rail under load"],
  ["8.1", "10.8", "V", "Battery under load"],
  ["410", "155", "A", "Cranking draw"],
  ["6", "10", "/10", "Relay response"],
  ["48", "100", "%", "Gate travel"],
  ["23", "1", "kPa", "Boost pressure loss"],
  ["0.9", "0.07", "mm", "Shaft play"],
];
export const refs = [
  "Interval due",
  "Max 15%",
  "Full sweep",
  "Original • CYL 2",
  "0.8–1.0 mm",
  "18–26 kPa",
  "160–185 psi",
  "13.5–14.6 V",
  "Max 0.2 V",
  "Max 3%",
  "80–98 °C",
  "12–14 V",
  "Max 3 kPa",
  "Max 0.08 mm",
  "Min 3.0 mm",
  "10–14 mm",
  "Max 0.5 mm",
  "Max 2 mm",
  "2–5 Nm",
  "800–1050 kPa",
  "95–100%",
  "No dye spots",
  "25–35 g/s",
  "No visible smoke",
  "300–350 kPa",
  "Min 9.6 V",
  "110–210 A",
  "10/10",
  "95–100%",
  "Max 3 kPa",
  "Max 0.12 mm",
];
export function reading(c: Car, i: number) {
  const worn = i === c.fault && !c.tried.includes(i);
  const [bad, normal, unit, label] = measures[i];
  return {
    n: worn ? bad : normal,
    unit,
    label,
    ref: refs[i],
    detail: worn ? D.faults[i].positive : D.faults[i].negative,
  };
}
export function scan(c: Car) {
  const mis = E.defect(c).g === 1,
    ok = c.tried.includes(c.fault),
    g = E.defect(c).g;
  const rpm = ok ? 790 : mis ? 642 : g === 8 ? 0 : 842;
  return {
    code: ok ? "No active codes" : D.scans[g],
    rpm,
    misfires: mis && !ok ? 27 : 0,
    volts: !ok && g === 2 ? 11.8 : !ok && g === 8 ? 12.1 : 14.1,
    trim: !ok && g === 7 ? 22 : mis && !ok ? 8 : 2,
  };
}
export const purpose = [
  "Turns a hex fastener by hand.",
  "Grips a round filter housing.",
  "Dispenses fresh oil.",
  "Illuminates a surface.",
  "Measures friction material thickness.",
  "Tracks sideways motion or play.",
  "Moves a linkage or swaps a coil.",
  "Releases heavy lug nuts.",
  "Reads controller signals.",
  "Checks electrical circuits.",
  "Compares fluid or cylinder pressure.",
  "Reaches a recessed plug.",
  "Sets a mounting load.",
  "Traps oil contaminants.",
  "Reveals hidden surfaces.",
  "Guides a refill.",
];
