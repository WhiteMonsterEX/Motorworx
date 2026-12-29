import fs from "node:fs";
import { createHash } from "node:crypto";
const files = fs
  .readdirSync("dist", { recursive: true })
  .filter((f) => fs.statSync("dist/" + f).isFile())
  .map((f) => "./" + f.replaceAll("\\", "/"));
const read = (f) => fs.readFileSync("dist/" + f);
const cache =
  "mw-" +
  createHash("sha256")
    .update(Buffer.concat(files.map(read)))
    .digest("hex")
    .slice(0, 12);
fs.writeFileSync(
  "dist/sw.js",
  `const key='${cache}',files=${JSON.stringify(files)};
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mw-')&&k!==key).map(k=>caches.delete(k)))).then(()=>clients.claim()));
self.onfetch=e=>{if(e.request.method==='GET')e.respondWith(caches.open(key).then(c=>c.match(e.request.mode==='navigate'?'./index.html':e.request)).then(hit=>hit||fetch(e.request)))}
`,
);
const data = (f, t) => "data:" + t + ";base64," + read(f).toString("base64");
const font = (f) =>
  data("./assets/" + f, f.endsWith("woff2") ? "font/woff2" : "font/woff");
const css = read(files.find((f) => f.endsWith(".css")))
  .toString()
  .replace(
    /url\((?:\.\/)?([^()\/]+\.woff2?)\)/g,
    (_, f) => "url(" + font(f) + ")",
  );
const imgs = Object.fromEntries(
  files
    .filter((f) => f.endsWith(".webp"))
    .map((f) => [f, data(f, "image/webp")]),
);
const js = read(
  files.find((f) => f.endsWith(".js") && !f.endsWith("sw.js")),
).toString();
const html = read("index.html")
  .toString()
  .replace(/<link [^>]*>/g, "")
  .replace(/<script .*?<\/script>/g, "")
  .replace("</head>", () => "<style>" + css + "</style></head>")
  .replace(
    "</body>",
    () =>
      "<script>window.ART=" +
      JSON.stringify(imgs) +
      '</script><script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
fs.writeFileSync("Motorworks-v1.1-Staging.html", html);
