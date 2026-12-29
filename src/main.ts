/// <reference types="vite/client" />
import "@fontsource/montserrat/latin-800.css";
import "@fontsource/montserrat/latin-900-italic.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-700.css";
import "./style.css";
import {
  Warehouse,
  ClipboardList,
  ShoppingCart,
  Wrench,
  Settings,
  ChevronRight,
  ChevronLeft,
  Star,
  Banknote,
  Search,
  CarFront,
  Settings2,
  Gauge,
  Users,
  Store,
  Plus,
  ArrowLeft,
  Check,
  Package,
  ChartSpline,
  Timer,
  Eye,
  Activity,
  Weight,
  PaintBucket,
  X,
  Clock,
  KeyRound,
  Disc3,
  Cog,
  Armchair,
  SlidersHorizontal,
  CalendarDays,
  TriangleAlert,
  History,
  Download,
  Upload,
  Trash2,
  UserPlus,
  BookOpen,
  type IconNode,
} from "lucide";
import * as D from "./data.ts";
import * as E from "./engine.ts";
import { scene } from "./art.ts";
import { load, write, key, decode } from "./store.ts";
import type { Car, State, Job, Tech } from "./engine.ts";
function embed(t: string) {
  const images = (window as Window & { ART?: Record<string, string> }).ART;
  return images
    ? t.replace(/\.\/art\/[cpedm]\d+\.webp/g, (k) => images[k] || k)
    : t;
}
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.querySelector<T>(id)!;
const dialog = $<HTMLDialogElement>("dialog"),
  main = $("main");
const ic = (icon: IconNode, size = 21) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.85" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${icon
    .map(
      ([tag, attrs]) =>
        "<" +
        tag +
        " " +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("")}</svg>`;
const esc = (t: unknown) =>
  String(t)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const usd = (v: number) =>
    (v < 0 ? "−" : "") +
    "$" +
    (Math.abs(v) / 100).toLocaleString("en-US", {
      minimumFractionDigits: v % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    }),
  price = (v: number) => usd(v * 100);
const carName = (c: Car) => D.models[c.m].name;
const mileage = (c: Car) => c.miles.toLocaleString("en-US") + " mi";
const partPic = (i: number) =>
  `<img loading="lazy" alt="" src="./art/p${D.parts[i].img}.webp">`;
const card = (body: string, cls = "") =>
  `<div class="card ${cls}">${body}</div>`;
const row = (left: string, right: string) =>
  `<div class="row"><span>${left}</span><b>${right}</b></div>`;
const sub = (t: string) => `<small>${t}</small>`;
const heading = (t: string) => `<h2>${t}</h2>`;
const chip = (t: string, cls = "") => `<span class="chip ${cls}">${t}</span>`;
const metric = (n: string | number, label: string) =>
  `<div class="metric"><strong>${n}</strong>${sub(label)}</div>`;
const stats = (...m: string[]) =>
  '<div class="metrics">' + m.join("") + "</div>";
const bar = (n: number) =>
  `<div class="bar"><i style="width:${E.cap(n)}%"></i></div>`;
const photo = (c: Car) =>
  `<img loading="lazy" src="./art/c${c.m}.webp" alt="${carName(c)}">`;
let actions: (() => void)[] = [],
  s: State,
  screen = "Garage",
  selected = 0,
  cat = 1,
  filter = -1,
  match = true,
  search = "",
  body = "All vehicles",
  previewId = -1,
  runId = 0,
  busy = false,
  toastTimer = 0,
  broken = false;
let stack: { screen: string; selected: number; y: number }[] = [];
function btn(
  content: string,
  fn: () => void,
  cls = "",
  label = "",
  off = false,
) {
  let id = actions.push(fn) - 1;
  return `<button type="button" data-id="${id}" class="${cls}" ${label ? 'aria-label="' + esc(label) + '"' : ""} ${off ? "disabled" : ""}>${content}</button>`;
}
const primary = (t: string, f: () => void, icon?: IconNode, off = false) =>
  btn((icon ? ic(icon, 23) : "") + t, f, "primary", "", off);
const link = (title: string, detail: string, fn: () => void, icon: IconNode) =>
  btn(
    ic(icon, 25) +
      "<span>" +
      title +
      sub(detail) +
      "</span>" +
      ic(ChevronRight, 18),
    fn,
    "link",
  );
const to =
  (page: string, id = 0) =>
  () =>
    go(page, id);
const act =
  (fn: () => void, msg = "", page = "") =>
  () =>
    commit(fn, msg, page);
let lastAction = 0;
document.addEventListener("click", (ev) => {
  const target = (ev.target as HTMLElement).closest("button");
  if (!target || busy || window.performance.now() - lastAction < 200) return;
  lastAction = window.performance.now();
  actions[+target.dataset.id!]?.();
});
function toast(t: string) {
  clearTimeout(toastTimer);
  $("output").textContent = t;
  $("output").classList.add("show");
  toastTimer = window.setTimeout(
    () => $("output").classList.remove("show"),
    3600,
  );
}
function pop(title: string, html: string) {
  dialog.innerHTML = embed(
    `<div class="row"><h2>${title}</h2>${btn(ic(X), () => dialog.close(), "icon", "Close")}</div>${html}`,
  );
  dialog.setAttribute("aria-label", title);
  dialog.showModal();
  dialog.scrollTop = 0;
}
function ask(title: string, body: string, cta: string, fn: () => void) {
  pop(
    title,
    "<p>" +
      body +
      "</p>" +
      primary(cta, fn) +
      btn("Cancel", () => dialog.close()),
  );
}
function go(page: string, id = 0, tab = false) {
  if (tab) stack = [];
  else if (page !== screen) stack.push({ screen, selected, y: scrollY });
  screen = page;
  selected = id;
  previewId = -1;
  runId = 0;
  draw(true);
}
function back() {
  let last = stack.pop();
  screen = last?.screen || "Garage";
  selected = last?.selected || 0;
  previewId = -1;
  draw();
  window.scrollTo(0, last?.y || 0);
}
function details(title: string) {
  return `<div class="title">${stack.length ? btn(ic(ArrowLeft), back, "icon", "Back") : ""}<h1>${title}</h1></div>`;
}
const wrap = (html: string) => '<div class="pad">' + html + "</div>";
const split = (left: string, right: string) =>
  '<div class="split"><div class="visual">' +
  left +
  "</div>" +
  wrap(right) +
  "</div>";
function hero(c: Car, title: string, large = false) {
  return `<div class="hero ${large ? "large" : ""} ${title === "Used vehicles" ? "outdoors" : ""}"><div class="roof" style="background-image:url(./art/c8.webp)"></div><div class="pose">${title.startsWith("Repair order") ? photo(c).replace("art/c", "art/d") : title === "Used vehicles" ? photo(c).replace("art/c", "art/m") : scene(c)}</div><h1 class="ribbon">${title}</h1><div class="tools">${stack.length ? btn(ic(ArrowLeft), back, "icon", "Back") : ""}${large ? btn(ic(Settings), to("Settings"), "icon", "Settings") : ""}</div></div>`;
}
function switcher(c: Car) {
  return btn(
    "<span>" + carName(c) + "</span>" + ic(Settings2),
    fleet,
    "switch",
    "Select vehicle",
  );
}
function fleet() {
  pop(
    "Your vehicles",
    s.cars
      .map((c) =>
        btn(
          photo(c) +
            "<span>" +
            carName(c) +
            sub(mileage(c)) +
            "</span>" +
            (s.active === c.id ? ic(Check) : ""),
          act(() => {
            s.active = c.id;
            previewId = -1;
          }),
          "fleet",
        ),
      )
      .join("") + btn("Vehicle market", to("Market")),
  );
}
function clocks() {
  return `<div class="row clock"><b>${ic(CalendarDays, 17)} Day ${s.day}</b><span>${E.capacity - s.used} min left · simulated</span></div>${bar((E.capacity - s.used) / 4.8)}`;
}
function garage(c?: Car) {
  let count = s.jobs.filter((j) => j.bay < 0).length;
  return split(
    c
      ? hero(c, "Your garage", true)
      : '<img class="cover" src="./art/c7.webp" alt="Empty bay">',
    (c
      ? `<div class="identity">${switcher(c)}<div>Condition <b>${E.grade(c)} · ${E.condition(c)}%</b></div></div>${primary("Inspect vehicle", to("Inspect"), Search)}`
      : heading("Your garage") +
        primary("Find a vehicle", to("Market"), CarFront) +
        btn("Settings", to("Settings"))) +
      '<div class="quick">' +
      link("Repair orders", count + " available", to("Jobs"), ClipboardList) +
      link("Parts market", "Browse parts", to("Parts"), Disc3) +
      "</div>" +
      link(
        "Shop management",
        "Day " +
          s.day +
          "  ·  " +
          s.bays +
          " bay" +
          (s.bays > 1 ? "s" : "") +
          "  ·  " +
          E.rating(s).toFixed(1) +
          " ★",
        to("Shop"),
        Warehouse,
      ),
  );
}
function empty() {
  return wrap(details("No vehicle") + primary("Browse vehicles", to("Market")));
}
function inspectCar(c: Car) {
  const m = D.models[c.m];
  return split(
    hero(c, "Vehicle inspection"),
    heading(carName(c)) +
      sub(
        mileage(c) + " · " + m.drive + " · " + m.motor + " · " + m.rim + "″",
      ) +
      (!c.fixed
        ? primary("Diagnose complaint", to("Repair"), Activity)
        : primary("Open workshop", to("Workshop"), Wrench)) +
      card(
        c.wear
          .map(
            (n, i) =>
              row(["Engine", "Chassis", "Body", "Interior"][i], n + "%") +
              bar(n),
          )
          .join(""),
      ) +
      card(
        row("Cost basis", usd(E.basis(c))) +
          row("Estimated resale", usd(E.value(c))) +
          row("Net if sold", usd(E.value(c) - E.basis(c))),
      ) +
      btn(
        "Sell vehicle · " + usd(E.value(c)),
        () =>
          ask(
            "Sell " + carName(c) + "?",
            "Installed parts leave with this car. Net after investment " +
              usd(E.value(c) - E.basis(c)) +
              ".",
            "Confirm sale",
            act(() => E.sell(s, c), "Vehicle sold", "Garage"),
          ),
        "outline",
      ) +
      heading("Vehicle history") +
      card(c.log.map((t) => sub(esc(t))).join("")),
  );
}
function advance() {
  ask(
    "End service day " + s.day + "?",
    "Pay up to $25 overhead. New appointments and listings replace unaccepted offers. Open orders stay in their bays. Employee time follows the real clock.",
    "Start day " + (s.day + 1),
    act(() => E.next(s), "New appointments ready", "Jobs"),
  );
}
function jobs() {
  return wrap(
    details("Repair orders") +
      card(
        clocks() +
          row(
            "Shop tier " + E.tier(s),
            E.rating(s).toFixed(2) + " ★ · " + s.done + " closed",
          ),
      ) +
      '<div class="pair">' +
      btn(ic(Users) + "Technicians", to("Team")) +
      btn(ic(Warehouse) + "Shop", to("Shop")) +
      "</div>" +
      '<div class="grid jobs">' +
      s.jobs
        .map((j) => {
          let c = j.car,
            f = E.defect(c),
            e = s.staff.find((e) => e.id === j.who);
          return btn(
            photo(c) +
              "<span>" +
              carName(c) +
              sub(
                f.g
                  ? D.groups[f.g] + " · " + j.book + " min book"
                  : f.name + " · " + j.book + " min book",
              ) +
              chip(
                e
                  ? esc(e.name) + " · " + j.left + "m"
                  : j.bay >= 0
                    ? "Bay " + (j.bay + 1) + " · Open"
                    : E.prepaid(j)
                      ? "Parts supplied"
                      : "Labor " + usd(E.quote(j)),
                "amber",
              ) +
              "</span>" +
              ic(ChevronRight, 17),
            e ? to("Person", e.id) : to("Order", c.id),
            "job",
          );
        })
        .join("") +
      "</div>" +
      (!s.jobs.length
        ? card("Queue cleared. Start a new day for more work.")
        : "") +
      primary("End service day", advance, CalendarDays) +
      btn("Service history", to("History")),
  );
}
function diagnosis(c: Car, j?: Job) {
  const f = E.defect(c),
    locked = j && j.bay < 0,
    pre = E.prepaid(j);
  let info =
    heading(carName(c)) +
    sub(mileage(c) + " · " + D.models[c.m].motor) +
    card(
      '<div class="complaint">' +
        ic(Activity, 32) +
        "<span>" +
        sub("Customer complaint") +
        (f.g ? D.symptoms[f.g] : "Requested service · " + f.name) +
        "</span></div>",
    ) +
    (j
      ? card(
          row(
            "Book " + j.book + " min · " + price(j.rate) + "/h",
            "Labor " + usd(E.quote(j)),
          ) +
            row("Actual " + c.minutes + " min", usd(c.spent) + " spent") +
            sub(
              "Estimated finish · Day " +
                (s.day +
                  Math.floor(
                    (s.used + Math.max(0, j.book - c.minutes)) / 480,
                  )) +
                " · " +
                Math.max(0, j.book - c.minutes) +
                " book minutes left",
            ),
        )
      : card(row(c.minutes + " min spent", usd(c.spent)))) +
    sub(E.capacity - s.used + " simulated minutes left today");
  if (locked)
    return split(
      hero(c, "Repair order #" + c.id),
      info +
        primary(
          "Accept order",
          act(() => E.start(s, j), "Bay reserved"),
          ClipboardList,
        ) +
        btn("Assign technician", () => assignList(j)) +
        sub("Owner work uses simulated minutes. Staff work on real shifts."),
    );
  if (!c.verified) {
    if (f.g)
      info +=
        heading("Diagnostic tests") +
        E.tests(c)
          .map((i) => {
            let t = E.testInfo(i, s, c),
              r = c.evidence[i];
            return btn(
              ic(r ? Check : Activity) +
                "<span>" +
                t.name +
                sub(
                  r
                    ? esc(r)
                    : t.minutes +
                        " min · " +
                        price(t.cost) +
                        (s.levelTools < t.tool
                          ? " · Needs " + D.tools[t.tool]
                          : ""),
                ) +
                "</span>" +
                (!r ? ic(ChevronRight) : ""),
              () =>
                ask(
                  t.name,
                  "Uses " +
                    t.minutes +
                    " simulated minutes and " +
                    price(t.cost) +
                    " in supplies. Results stay on this vehicle.",
                  "Run test",
                  act(() => E.test(s, c, i), "Observation recorded"),
                ),
              "link observed",
              "",
              !!r || s.levelTools < t.tool,
            );
          })
          .join("");
    if (c.tried.length)
      info += card(
        c.log
          .slice(0, c.tried.length * 2)
          .map((t) => sub(esc(t)))
          .join(""),
      );
    if (c.log[0]?.startsWith("Fitted"))
      info += primary(
        "Verify repair · 6 min",
        act(() => E.verify(s, c)),
        Check,
      );
    if (!f.g || Object.keys(c.evidence).length)
      info += btn(
        f.g ? "Propose repair" : "Perform " + f.name,
        () => {
          pop(
            "Repair proposal",
            E.tests(c)
              .filter((i) => i >= 0 && (f.g || i === c.fault))
              .map((i) => {
                let p = D.faults[i],
                  source = pre
                    ? "Customer supplied"
                    : s.stock[D.service + i]
                      ? "In stock · " + price(p.cost) + " basis"
                      : price(p.cost);
                if (
                  c.tried.includes(i) ||
                  s.levelTools < p.level ||
                  s.bays <= p.level
                )
                  return card(
                    row(
                      p.name,
                      c.tried.includes(i)
                        ? "Already fitted"
                        : "Requires " +
                            D.bays[p.level] +
                            " bay & " +
                            D.tools[p.level],
                    ),
                  );
                return link(
                  p.name,
                  source + " · " + p.mins + " min",
                  () =>
                    ask(
                      "Fit " + p.name + "?",
                      source +
                        " · " +
                        p.mins +
                        " min. " +
                        (j
                          ? "Agreed labor " +
                            usd(E.quote(j)) +
                            ". Only the necessary part is billable. "
                          : "") +
                        "Incorrect work is at your expense.",
                      "Fit part",
                      act(() => E.repair(s, c, i), "Part installed"),
                    ),
                  Wrench,
                );
              })
              .join(""),
          );
        },
        c.log[0]?.startsWith("Fitted") ? "" : "primary",
      );
  } else {
    info += card(
      '<b class="green">Verified · complaint resolved</b>' +
        sub(f.name + " · " + c.minutes + " min actual") +
        (j
          ? row("Labor", usd(E.quote(j))) +
            row("Parts", usd(E.invoice(j) - E.quote(j))) +
            row("Margin before payroll", usd(E.invoice(j) - c.spent))
          : ""),
    );
    info += j
      ? primary(
          "Close invoice · " + usd(E.invoice(j)),
          act(() => E.close(s, j, true), "", "Jobs"),
          Check,
        )
      : primary("Back to garage", () => go("Garage", 0, true));
  }
  if (j && !c.verified)
    info += btn(
      "Close unresolved",
      () =>
        ask(
          "Return vehicle unresolved?",
          "No payout or XP. The customer will leave a one-star review.",
          "Return vehicle",
          act(() => E.close(s, j, false), "", "Jobs"),
        ),
      "quiet",
    );
  return split(
    hero(c, j ? "Repair order #" + c.id : "Project diagnostics"),
    info,
  );
}
function market(parts = false) {
  return (
    details(parts ? "Parts market" : "Vehicle market") +
    '<div class="tabs">' +
    btn(ic(CarFront) + "Vehicles", to("Market"), parts ? "" : "on") +
    btn(ic(Wrench) + "Parts", to("Parts"), parts ? "on" : "") +
    "</div>"
  );
}
function dropdown(id: string, items: string[], value: string, label: string) {
  return `<select aria-label="${label}" id="${id}">${items.map((t) => "<option " + (value === t ? "selected" : "") + ">" + t + "</option>").join("")}</select>`;
}
function lot() {
  let cars = s.market.filter(
    (c) => body === "All vehicles" || D.models[c.m].body === body,
  );
  return wrap(
    market() +
      dropdown(
        "body",
        ["All vehicles", ...new Set(s.market.map((c) => D.models[c.m].body))],
        body,
        "Body style",
      ) +
      '<div class="grid">' +
      cars
        .map((c) =>
          card(
            photo(c).replace("art/c", "art/m") +
              wrap(
                heading(carName(c)) +
                  row(
                    ic(Gauge, 16) + " " + mileage(c) + " " + chip(E.grade(c)),
                    usd(c.price),
                  ) +
                  btn(
                    "View vehicle" + ic(ChevronRight),
                    to("Listing", c.id),
                    "outline",
                  ),
              ),
            "listing",
          ),
        )
        .join("") +
      "</div>" +
      (!cars.length
        ? card("No matching vehicles. Listings rotate each service day.")
        : "") +
      sub("Day " + s.day + " · Listings rotate when you end the day in Jobs."),
  );
}
function listing(c: Car) {
  let m = D.models[c.m];
  return split(
    hero(c, "Used vehicles"),
    heading(carName(c)) +
      sub(mileage(c) + " · " + m.drive + " · " + m.motor) +
      card(
        row("Visible condition", E.grade(c) + " · " + E.condition(c) + "%") +
          row("Asking price", usd(c.price)),
      ) +
      (c.spent
        ? card(
            sub("Inspection · " + D.symptoms[E.defect(c).g]) +
              esc(c.evidence[-1]),
          )
        : btn(
            "Inspect · $35 · 12 min",
            act(() => E.inspect(s, c), "Inspection recorded"),
          )) +
      primary(
        "Buy vehicle · " + usd(c.price),
        () =>
          ask(
            "Buy this vehicle?",
            "Sold as is. Remaining balance " + usd(s.cash - c.price) + ".",
            "Confirm purchase",
            act(() => E.buy(s, c), "Project added", "Garage"),
          ),
        KeyRound,
      ) +
      sub("A scan can reveal symptoms. Diagnose the cause in your garage."),
  );
}
function goods(c: Car) {
  return (
    D.parts
      .map((p, i) => ({ p, i }))
      .filter(
        ({ p, i }) =>
          (filter < 0 || filter === p.cat) &&
          (!match || p.fit.includes(c.m)) &&
          p.name.toLowerCase().includes(search.toLowerCase()),
      )
      .map(({ p, i }) =>
        btn(
          partPic(i) +
            "<span><b>" +
            p.name +
            "</b>" +
            row(esc(E.fit(c, i) || D.cats[p.cat]), price(p.cost)) +
            "</span>",
          () => partDetails(c, i),
          "product",
        ),
      )
      .join("") || card("No matching parts.")
  );
}
function partDetails(c: Car, i: number) {
  let p = D.parts[i],
    reason = E.fit(c, i);
  pop(
    p.name,
    '<div class="partpic">' +
      partPic(i) +
      "</div>" +
      card(
        p.note +
          sub(
            carName(c) +
              " · " +
              (reason || "Fits") +
              " · " +
              s.stock[i] +
              " in stock",
          ),
      ) +
      (reason
        ? ""
        : primary(
            "Buy for inventory · " + price(p.cost),
            act(() => E.purchase(s, i), "Added to stock"),
            Package,
          )) +
      (p.cat !== 4 && !reason
        ? btn("Preview in workshop", () => {
            cat = p.cat;
            go("Workshop");
            previewId = i;
            draw();
          })
        : "") +
      (p.cat === 4
        ? sub(
            "Service stock is consumed automatically during matching repairs.",
          )
        : ""),
  );
}
function partsMarket(c: Car) {
  return wrap(
    market(true) +
      '<div class="pair">' +
      btn(carName(c) + ic(Settings2, 16), fleet) +
      btn(
        ic(Check, 16) + "Compatible",
        () => {
          match = !match;
          draw();
        },
        match ? "enabled" : "",
      ) +
      '</div><div class="pair">' +
      dropdown(
        "category",
        ["All categories", ...D.cats],
        D.cats[filter] || "All categories",
        "Category",
      ) +
      `<input type="search" id="search" aria-label="Search parts" placeholder="Search parts" value="${esc(search)}"></div><div class="products">${goods(c)}</div>`,
  );
}
function performance(c: Car) {
  let v = E.stats(c);
  return (
    '<div class="spec">' +
    ic(Gauge, 18) +
    v.hp +
    " whp <i></i>" +
    ic(Weight, 18) +
    v.weight +
    " kg <i></i>" +
    ic(Timer, 18) +
    v.acc +
    "s 0–60</div>"
  );
}
function workshop(c: Car) {
  let i = previewId,
    p = D.parts[i],
    view = p ? E.preview(c, i) : c,
    v = E.stats(view);
  let worn = p && c.mods[p.slot] === i;
  let option = p
    ? card(
        row(p.name, price(p.cost)) +
          sub(p.note + " · " + s.stock[i] + " stored") +
          sub(
            "Reliability " +
              v.rel +
              "% · Grip " +
              v.grip.toFixed(2) +
              " · " +
              v.speed +
              " mph est.",
          ) +
          (worn
            ? btn(
                "Remove to inventory",
                act(() => {
                  E.install(s, i, true);
                  previewId = -1;
                }, "Stock configuration restored"),
              )
            : E.fit(c, i)
              ? sub(E.fit(c, i))
              : primary(
                  "Install · " + (s.stock[i] ? "from stock" : price(p.cost)),
                  act(() => {
                    E.install(s, i);
                    previewId = -1;
                  }, "Part installed"),
                  Wrench,
                )) +
          btn(
            "Cancel preview",
            () => {
              previewId = -1;
              draw();
            },
            "quiet",
          ),
        "focus",
      )
    : "";
  return split(
    hero(view, p && !worn ? "Preview · " + p.name : "Workshop"),
    switcher(c) +
      performance(view) +
      '<div class="pair">' +
      btn(ic(ChartSpline) + "Dyno", to("Dyno")) +
      btn(ic(Package) + "Inventory", to("Stock")) +
      "</div>" +
      '<div class="tabs cats">' +
      D.cats
        .slice(0, 4)
        .map((t, k) =>
          btn(
            ic([Cog, Disc3, PaintBucket, Armchair][k], 16) + t,
            () => {
              cat = k;
              previewId = -1;
              draw();
            },
            cat === k ? "on" : "",
          ),
        )
        .join("") +
      "</div>" +
      option +
      D.parts
        .map((q, k) =>
          q.cat === cat && q.fit.includes(c.m)
            ? btn(
                partPic(k) +
                  "<span>" +
                  q.name +
                  sub(price(q.cost) + " · " + q.note) +
                  "</span>" +
                  chip(
                    c.mods[q.slot] === k
                      ? "Fitted"
                      : i === k
                        ? "Preview"
                        : s.stock[k]
                          ? "In stock"
                          : "View",
                    c.mods[q.slot] === k ? "green" : "amber",
                  ),
                () => {
                  previewId = k;
                  draw();
                  window.scrollTo({ top: 0 });
                },
                "piece " + (k === i ? "chosen" : ""),
              )
            : "",
        )
        .join(""),
  );
}
function stock(c: Car) {
  return wrap(
    details("Inventory") +
      switcher(c) +
      heading("Installed") +
      (Object.values(c.mods)
        .map((i) =>
          link(
            D.parts[i].name,
            "View or remove",
            () => {
              cat = D.parts[i].cat;
              go("Workshop");
              previewId = i;
              draw();
            },
            Wrench,
          ),
        )
        .join("") || card("Factory configuration")) +
      heading("In storage") +
      (s.stock
        .map((n, i) =>
          n
            ? btn(
                partPic(i) +
                  "<span>" +
                  D.parts[i].name +
                  " × " +
                  n +
                  sub(D.parts[i].note) +
                  "</span>" +
                  ic(ChevronRight),
                () => partDetails(c, i),
                "piece",
              )
            : "",
        )
        .join("") ||
        card("No stored parts. Removed upgrades come back here.")) +
      btn("Parts market", to("Parts")),
  );
}
function dyno(c: Car) {
  const index = Math.max(
      0,
      c.runs.findIndex((r) => r.id === runId),
    ),
    run = c.runs[index],
    prev = c.runs[index + 1],
    v = run || E.stats(c),
    last = v.curve.at(-1)!.rpm;
  const max =
    Math.ceil(Math.max(v.hp, v.tq, prev?.hp || 0, prev?.tq || 0) / 40) * 40;
  const x = (r: number) => 38 + ((r - 1500) / (last - 1500)) * 302,
    y = (n: number) => 158 - (145 * n) / max;
  const lines = (curve: E.Point[], opacity: number) =>
    ["h", "t"]
      .map(
        (k, i) =>
          `<polyline fill="none" opacity="${opacity}" stroke="${i ? "#efe6d8" : "#ffb226"}" stroke-width="2.5" points="${curve.map((a) => x(a.rpm) + "," + y(k === "h" ? a.h : a.t)).join(" ")}"/>`,
      )
      .join("");
  const graph = `<svg class="graph" viewBox="0 0 360 190" aria-label="Wheel torque and power by RPM" role="img">${[0, 1, 2, 3, 4].map((n) => `<path d="M38 ${y((n * max) / 4)}H340 M${38 + n * 75.5} 13V158" stroke="#454545"/><text x="30" y="${y((n * max) / 4) + 4}" text-anchor="end">${(max * n) / 4}</text><text x="${38 + n * 75.5}" y="177" text-anchor="middle">${Math.round(1500 + ((last - 1500) * n) / 4)}</text>`).join("")}${prev ? lines(prev.curve, 0.28) : ""}${lines(v.curve, 1)}</svg>`;
  return split(
    '<div class="dyno">' + hero(c, "Dyno testing") + "</div>",
    heading(carName(c)) +
      sub(
        run
          ? esc(run.name) + " · simulated pull"
          : "Estimated baseline · no pulls yet",
      ) +
      stats(
        metric(v.hp + " whp", "Wheel power"),
        metric(v.tq + " lb-ft", "Wheel torque"),
      ) +
      card(graph + '<div class="legend"><b>Power</b> Torque · RPM</div>') +
      (prev
        ? chip(
            (v.hp >= prev.hp ? "+" : "") +
              (v.hp - prev.hp) +
              " whp vs prior pull",
            "green",
          )
        : "") +
      primary(
        "Run dyno test · $75",
        act(() => {
          E.run(s);
          runId = 0;
        }, "Pull recorded"),
        ChartSpline,
      ) +
      sub(
        "Est. 0–60 mph in " +
          v.acc +
          "s on dry pavement. Power = wheel torque × RPM / 5252. Pulls add 3 miles and tire wear.",
      ) +
      c.runs
        .map((r) =>
          btn(
            esc(r.name) + " · " + r.hp + " whp",
            () => {
              runId = r.id;
              draw(true);
            },
            r.id === run?.id ? "outline" : "",
          ),
        )
        .join("") +
      (run
        ? btn("Rename selected run", () =>
            pop(
              "Rename pull",
              `<input id="rename" aria-label="Pull name" maxlength="32" value="${esc(run.name)}">` +
                primary(
                  "Save name",
                  act(() => {
                    run.name =
                      $<HTMLInputElement>("#rename")
                        .value.trim()
                        .slice(0, 32) || run.name;
                  }),
                ),
            ),
          )
        : ""),
  );
}
function shop() {
  const day = s.ledger.filter((l) => l.day === s.day);
  const sum = (a: State["ledger"]) => a.reduce((v, l) => v + l.amount, 0);
  const next = s.bays,
    kit = s.levelTools + 1;
  return split(
    '<img src="./art/c6.webp" class="cover" alt="Service bays">',
    details("Shop management") +
      stats(
        metric(
          s.jobs.filter((j) => j.bay >= 0).length + "/" + s.bays,
          "Occupied",
        ),
        metric(day.filter((l) => l.type === "work").length, "Jobs today"),
        metric(usd(sum(day)), "Net cash"),
      ) +
      card(
        clocks() +
          row("Revenue & sales", usd(sum(day.filter((l) => l.amount > 0)))) +
          row(
            "Expenses & purchases",
            usd(-sum(day.filter((l) => l.amount < 0))),
          ) +
          row(
            "Payroll included",
            usd(-sum(day.filter((l) => l.type === "payroll"))),
          ),
      ) +
      D.bays
        .slice(0, s.bays)
        .map((b, k) => {
          let j = s.jobs.find((j) => j.bay === k);
          return link(
            "Bay " + (k + 1) + " · " + b,
            j
              ? carName(j.car) + " · " + (j.who ? j.left + " min" : "Owner")
              : "Available",
            j
              ? j.who
                ? to("Person", j.who)
                : to("Order", j.car.id)
              : to("Jobs"),
            Wrench,
          );
        })
        .join("") +
      primary("Technicians", to("Team"), Users) +
      link(
        "Customer queue",
        s.jobs.filter((j) => j.bay < 0).length + " waiting",
        to("Jobs"),
        ClipboardList,
      ) +
      heading("Expansion") +
      sub(
        "Shop tier " +
          E.tier(s) +
          " · " +
          D.tools[s.levelTools] +
          " · Advanced cases require both bay and tools.",
      ) +
      (next < 4
        ? link(
            "Add " + D.bays[next] + " bay",
            "Tier " + (next + 1) + " · " + price(D.bayPrices[next]),
            act(() => E.upgrade(s, false), "Bay added"),
            Plus,
          )
        : "") +
      (kit < 4
        ? link(
            D.tools[kit],
            "Tier " + (kit + 1) + " · " + price(D.toolPrices[kit]),
            act(() => E.upgrade(s, true), "Equipment ready"),
            Settings2,
          )
        : "") +
      btn("Ledger & history", to("History")),
  );
}
const shift = () =>
  chip(
    (E.onShift(s) ? "On shift" : "Off shift") +
      " · " +
      s.start +
      ":00–" +
      s.end +
      ":00 · " +
      s.zone,
    "amber",
  );
function portrait(e: Tech) {
  return `<img src="./art/e${e.pic}.webp" alt="">`;
}
function status(e: Tech) {
  const j = E.assignment(s, e);
  return e.role < 0
    ? "Resigned"
    : e.owed
      ? "Unpaid · suspended"
      : !e.on
        ? "On break"
        : (E.onShift(s) ? "" : "Off shift · ") +
          (j
            ? "#" + j.car.id + " · " + j.left + " real min left"
            : "Available");
}
function team() {
  return wrap(
    details("Technicians") +
      shift() +
      sub(
        "Real local hours. Scheduled staff earn wages even while idle. Breaks pause pay and work.",
      ) +
      (s.staff
        .map((e) =>
          btn(
            portrait(e) +
              "<span>" +
              esc(e.name) +
              sub(D.roles[e.role] || "Former employee") +
              sub(status(e)) +
              bar((e.xp / (D.gates[e.role + 1] || 500)) * 100) +
              sub(e.xp + " XP · " + price(e.wage) + "/h") +
              "</span>" +
              ic(ChevronRight),
            to("Person", e.id),
            "tech",
          ),
        )
        .join("") ||
        card(
          "You’re running the shop solo. Hire your first lube technician at tier 2.",
        )) +
      primary(
        "Assign job",
        () =>
          pop(
            "Assign a customer",
            s.jobs
              .filter((j) => j.bay < 0)
              .map((j) =>
                link(
                  carName(j.car),
                  D.groups[E.defect(j.car).g],
                  () => assignList(j),
                  ClipboardList,
                ),
              )
              .join("") || card("No waiting customers."),
          ),
        ClipboardList,
      ) +
      btn(ic(UserPlus) + "Hire technician", to("Hire"), "outline") +
      btn("Shift settings", to("Settings")) +
      btn("Shop management", to("Shop")),
  );
}
function hire() {
  return wrap(
    details("Hire technician") +
      sub(
        "Tier " +
          E.tier(s) +
          " · " +
          s.staff.length +
          "/" +
          s.bays +
          " staff positions",
      ) +
      D.roles
        .map((role, i) => {
          let e = E.recruit(s, i);
          return btn(
            portrait(e) +
              "<span>" +
              e.name +
              sub(role + " · " + D.groups[E.specialty(i)]) +
              sub(price(e.wage) + "/h · " + e.xp + " XP") +
              chip("Tier " + (i + 2) + " · " + price(120 + i * 150), "amber") +
              "</span>",
            () =>
              ask(
                "Hire " + e.name + "?",
                price(120 + i * 150) +
                  " signing cost and " +
                  price(e.wage) +
                  "/hour during real shifts, starting immediately.",
                "Hire technician",
                act(() => E.hire(s, i), "Hired", "Team"),
              ),
            "tech",
          );
        })
        .join(""),
  );
}
function assignList(j: Job) {
  pop(
    "Assign order #" + j.car.id,
    sub(
      "Locks one bay and reserves repair stock now. Payroll accrues during real shifts.",
    ) +
      (s.staff
        .map((e) => {
          let reason = E.eligibility(s, e, j);
          return btn(
            esc(e.name) +
              sub(
                reason ||
                  E.estimate(e, j) + " real min · " + price(e.wage) + "/h",
              ),
            act(() => E.assign(s, e, j), "Order reserved", "Team"),
            "stack",
            "",
            !!reason,
          );
        })
        .join("") ||
        link("Hire technician", "No employees", to("Hire"), UserPlus)),
  );
}
function person(e: Tech) {
  const j = E.assignment(s, e),
    r = e.role;
  return wrap(
    details(esc(e.name)) +
      shift() +
      card(
        portrait(e) +
          "<span>" +
          (D.roles[r] || "Resigned") +
          sub(status(e)) +
          sub(price(e.wage) + "/h · " + e.xp + " XP") +
          "</span>",
        "tech",
      ) +
      (e.owed
        ? btn(
            "Settle arrears · " + usd(e.owed),
            act(
              () => {
                E.money(s, -e.owed, "Arrears", "payroll");
                e.paid += e.owed;
                e.owed = 0;
                if (r < 0) E.dismiss(s, e);
              },
              "Settled",
              "Team",
            ),
            "outline",
          )
        : "") +
      (r < 0
        ? ""
        : stats(
            metric(Math.round(e.morale) + "%", "Morale"),
            metric(Math.round(e.fatigue) + "%", "Fatigue"),
            metric(e.jobs, "Jobs"),
          ) +
          (e.stress
            ? card("Requests relief · review pay or offer a break.")
            : "") +
          (j
            ? card(
                carName(j.car) +
                  sub("Reserved · " + j.left + " real min left") +
                  bar(100 * (1 - j.left / j.duration)),
              )
            : btn("Assign job", () =>
                pop(
                  "Waiting orders",
                  s.jobs
                    .filter((a) => a.bay < 0)
                    .map((a) => {
                      let why = E.eligibility(s, e, a);
                      return btn(
                        carName(a.car) +
                          sub(
                            why ||
                              D.groups[E.defect(a.car).g] +
                                " · " +
                                E.estimate(e, a) +
                                " min",
                          ),
                        act(() => E.assign(s, e, a), "Order assigned"),
                        "stack",
                        "",
                        !!why,
                      );
                    })
                    .join("") || card("No orders waiting."),
                ),
              )) +
          '<div class="pair">' +
          btn(
            e.on ? "Unpaid break" : "Resume shift",
            act(() => {
              e.on = !e.on;
            }),
          ) +
          btn(
            "Raise +$1/h",
            act(() => E.raise(e), "Raise applied"),
          ) +
          "</div>" +
          card(
            row("Expected wage", price(E.expected(e)) + "/h") +
              row("Paid · " + e.minutes + " min", usd(e.paid)) +
              row("Work margin", usd(e.earned)) +
              row(
                "Success rate",
                e.jobs
                  ? Math.round(((e.jobs - e.errors) * 100) / e.jobs) + "%"
                  : "No history",
              ) +
              row("Margin after wages", usd(e.earned - e.paid)) +
              row("Errors", String(e.errors)),
          ) +
          heading("Competency") +
          card(e.skill.map((n, i) => row(D.groups[i], n + "%")).join("")) +
          (r < 4
            ? sub(
                "Next · " +
                  D.roles[r + 1] +
                  " · " +
                  D.gates[r + 1] +
                  " XP · Tier " +
                  (r + 3) +
                  " · Best skill " +
                  (50 + r * 6) +
                  "%",
              ) +
              (e.training === r
                ? btn(
                    "Train · $150",
                    act(() => E.train(s, e), "Training complete"),
                  )
                : btn(
                    "Promote",
                    act(() => E.promote(s, e), "Promoted"),
                  ))
            : "") +
          btn(
            "Dismiss technician",
            () =>
              ask(
                "Dismiss technician?",
                "Experience is lost. Any reserved parts return to storage.",
                "Dismiss",
                act(() => E.dismiss(s, e), "Dismissed", "Team"),
              ),
            "quiet",
          )) +
      e.history.map((h) => card(esc(h))).join(""),
  );
}
function historyPage() {
  return wrap(
    details("Shop history") +
      card(
        row("Owner knowledge", "Verified cases") +
          D.groups.map((g, i) => row(g, String(s.knowledge[i]))).join(""),
      ) +
      heading("Recent outcomes") +
      (s.news.map((n) => card(esc(n))).join("") || sub("No closed orders.")) +
      heading("Cash ledger") +
      card(
        s.ledger
          .slice(0, 80)
          .map((l) => row("D" + l.day + " · " + esc(l.note), usd(l.amount)))
          .join("") || "No transactions.",
      ),
  );
}
const restore = $<HTMLInputElement>("#restore");
function settings() {
  const lv = E.level(s);
  return wrap(
    details("Settings") +
      card(
        row("Available funds", usd(s.cash)) +
          row("Shop level " + lv, s.xp + " XP") +
          sub(
            "Next level " +
              (D.xpLevels[lv] || "MAX") +
              " · Tier " +
              E.tier(s) +
              " · " +
              E.rating(s).toFixed(2) +
              " ★",
          ) +
          sub("Tiers 2, 3 and 4+ require ratings of 3.0, 3.8 and 4.1."),
      ) +
      heading("Employee schedule") +
      shift() +
      sub("Choose a daily eight-hour shift. Changes apply from now on.") +
      dropdown(
        "shift",
        Array.from({ length: 16 }, (_, i) => i + ":00 – " + (i + 8) + ":00"),
        s.start + ":00 – " + s.end + ":00",
        "Start of shift",
      ) +
      heading("Local save") +
      link("Export save", "Download JSON", exportSave, Download) +
      link(
        "Import save",
        "Replace with a saved checkpoint",
        () => restore.click(),
        Upload,
      ) +
      link("Reset garage", "Erase current progress", reset, Trash2) +
      heading("How to play") +
      card(
        "Start in Jobs. Accept a service order, fit the requested part, verify, then invoice. On diagnostic work, compare observations before buying parts." +
          sub(
            "Each day gives you 480 simulated minutes. End the day in Jobs for new customers. A supplied filter job offers recovery on a tight budget.",
          ) +
          sub(
            "Staff need real shift time and wages. Send idle staff on break to save cash. The schedule uses your original local time zone.",
          ) +
          sub(
            "Used cars can hide faults. Inspect before buying. Compare resale to invested costs and use Workshop to modify a project.",
          ) +
          sub(
            "Simplified simulation for play only. No real vehicle service guidance.",
          ),
      ) +
      sub("MOTORWORKS · 1.0 staging · local autosave"),
  );
}
function page() {
  const c = E.current(s),
    j = s.jobs.find((j) => j.car.id === selected),
    listingCar = s.market.find((a) => a.id === selected),
    e = s.staff.find((a) => a.id === selected);
  switch (screen) {
    case "Jobs":
      return jobs();
    case "Shop":
      return shop();
    case "Team":
      return team();
    case "Hire":
      return hire();
    case "Person":
      return e ? person(e) : team();
    case "Order":
      return j && !j.who ? diagnosis(j.car, j) : jobs();
    case "Listing":
      return listingCar ? listing(listingCar) : lot();
    case "Market":
      return lot();
    case "Settings":
      return settings();
    case "History":
      return historyPage();
    case "Inspect":
      return c ? inspectCar(c) : empty();
    case "Repair":
      return c ? diagnosis(c) : empty();
    case "Workshop":
      return c ? workshop(c) : empty();
    case "Dyno":
      return c ? dyno(c) : empty();
    case "Parts":
      return c ? partsMarket(c) : empty();
    case "Stock":
      return c ? stock(c) : empty();
    default:
      return garage(c);
  }
}
const tabs = ["Garage", "Jobs", "Market", "Workshop"];
function draw(top = false) {
  dialog.close();
  $("output").classList.remove("show");
  actions = [];
  let lv = E.level(s),
    next = D.xpLevels[lv],
    base = D.xpLevels[lv - 1];
  $("header").innerHTML =
    '<div><div class="logo"><i></i>MOTORWORKS</div><div class="money">' +
    ic(Banknote, 19) +
    usd(Math.floor(s.cash / 100) * 100) +
    "</div>" +
    btn(
      "<span>" +
        ic(Star, 16) +
        " Lv. " +
        lv +
        "</span>" +
        bar(next ? (100 * (s.xp - base)) / (next - base) : 100),
      to("Settings"),
      "level",
      "Settings and level",
    ) +
    "</div>";
  main.innerHTML = embed(page());
  document.title = "MOTORWORKS · " + screen;
  let section = tabs.includes(screen)
    ? screen
    : ["Team", "Hire", "Person", "Order"].includes(screen)
      ? "Jobs"
      : ["Parts", "Listing"].includes(screen)
        ? "Market"
        : ["Dyno", "Stock"].includes(screen)
          ? "Workshop"
          : "Garage";
  $("nav").innerHTML =
    "<div>" +
    tabs
      .map((t, i) =>
        btn(
          ic([Warehouse, ClipboardList, ShoppingCart, Wrench][i], 25) + t,
          () => go(t, 0, true),
          section === t ? "active" : "",
        ),
      )
      .join("") +
    "</div>";
  if (top) window.scrollTo(0, 0);
}
function exportSave() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(s)], { type: "application/json" }),
  );
  a.download = "Motorworks-Day-" + s.day + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function reset() {
  ask(
    "Reset your garage?",
    "This replaces your cars, money, orders and staff. Export first to keep them.",
    "Erase and restart",
    () => commit(undefined, "New garage", "Garage", E.fresh()),
  );
}
restore.onchange = async () => {
  const file = restore.files?.[0];
  restore.value = "";
  if (!file) return;
  try {
    const data = decode(await file.text());
    ask(
      "Restore day " + data.day + "?",
      usd(data.cash) +
        " · " +
        data.cars.length +
        " vehicles. This replaces your current save.",
      "Restore",
      () => commit(undefined, "Save restored", "Garage", data),
    );
  } catch {
    toast("Invalid save. Your current game is unchanged.");
  }
};
document.oninput = (ev) => {
  let el = ev.target as HTMLInputElement;
  if (el.id === "search") {
    search = el.value;
    $(".products").innerHTML = embed(goods(E.current(s)!));
  }
};
document.onchange = (ev) => {
  let el = ev.target as HTMLSelectElement;
  if (el.id === "body") {
    body = el.value;
    draw();
  }
  if (el.id === "category") {
    filter = el.selectedIndex - 1;
    draw();
  }
  if (el.id === "shift")
    commit(() => {
      s.start = el.selectedIndex;
      s.end = s.start + 8;
    }, "Schedule updated");
};
const exclusive = (fn: () => void) =>
  navigator.locks ? navigator.locks.request(key, fn) : Promise.resolve(fn());
async function commit(
  fn?: () => void,
  msg = "",
  target = "",
  replacement?: State,
  tick = false,
) {
  if (busy) return;
  busy = true;
  try {
    await exclusive(() => {
      const cur = broken ? null : load();
      if (cur && cur.s.rev !== s.rev) {
        s = cur.s;
        draw();
        if (!tick) toast("Save updated in another tab. Try again.");
        return;
      }
      let before = s.news[0];
      if (replacement) {
        replacement.rev = s?.rev || 0;
        s = replacement;
      }
      let report = E.catchup(s, Date.now());
      if (tick && !report) return;
      fn?.();
      write(s);
      broken = false;
      if (target) {
        go(target, 0, true);
      } else draw();
      if (msg || before !== s.news[0]) toast(msg || s.news[0]);
      if (
        report &&
        (report.done || (report.minutes >= 5 && (report.pay || report.latest)))
      )
        showReport(report);
    });
  } catch (err) {
    try {
      s = load().s;
      draw();
    } catch {
      recovery();
    }
    toast((err as Error).message || "Could not save action.");
  } finally {
    busy = false;
  }
}
function showReport(a: NonNullable<ReturnType<typeof E.catchup>>) {
  pop(
    "Shift report",
    stats(
      metric(a.done, "Completed"),
      metric(a.errors, "Errors"),
      metric("+" + a.xp, "XP"),
    ) +
      card(
        row("Payroll paid", usd(a.pay)) +
          row("Other net", usd(a.net + a.pay)) +
          row("Net cash", usd(a.net)) +
          sub(esc(a.latest || "No new outcomes.")),
      ) +
      primary("Continue", () => dialog.close()),
  );
}
function recovery() {
  broken = true;
  dialog.close();
  $("header").innerHTML = "";
  $("nav").innerHTML = "";
  main.innerHTML = wrap(
    heading("Save recovery") +
      card(
        "Unable to read your save. Check browser storage access or restore an export.",
      ) +
      btn("Import file", () => restore.click()) +
      btn("Reset garage", reset),
  );
}
async function init() {
  await exclusive(() => {
    try {
      const data = load();
      s = data.s;
      let a = E.catchup(s, Date.now());
      if (a || data.warning || !localStorage.getItem(key)) write(s);
      draw();
      if (data.warning) toast(data.warning);
      if (a && (a.done || a.pay || a.latest)) showReport(a);
    } catch (err) {
      console.error(err);
      recovery();
    }
  });
}
setInterval(() => {
  if (
    s &&
    !busy &&
    !broken &&
    !document.hidden &&
    !dialog.open &&
    !["INPUT", "SELECT"].includes(document.activeElement?.tagName || "") &&
    s.staff.length
  )
    commit(undefined, "", "", undefined, true);
}, 12000);
document.addEventListener("visibilitychange", () => {
  if (s && !document.hidden && !broken && !dialog.open)
    commit(undefined, "", "", undefined, true);
});
window.addEventListener("storage", (ev) => {
  if (ev.key === key && !busy) init();
});
window.addEventListener("offline", () =>
  toast("Offline · progress stays on this device"),
);
if (
  "serviceWorker" in navigator &&
  location.protocol !== "file:" &&
  import.meta.env.PROD
)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => toast("Offline cache unavailable. Keep this tab open."));
init();
