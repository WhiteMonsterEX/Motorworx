// Original procedural workshop effects. No samples or external audio requests.
const names = ["Garage", "Tools & engine", "Interface"];
const key = "motorworks.sound.1";
let mix = [20, 48, 30],
  mute = false;
try {
  const data = JSON.parse(localStorage.getItem(key) || "null");
  if (
    data &&
    data.mix.length === 3 &&
    data.mix.every((v: number) => Number.isFinite(v) && v >= 0 && v <= 100)
  ) {
    mix = data.mix;
    mute = !!data.mute;
  }
} catch {}
let ctx: AudioContext | undefined, noise: AudioBuffer;
const buses: GainNode[] = [];
function levels() {
  buses.forEach((node, i) =>
    node.gain.setTargetAtTime(mute ? 0 : mix[i] / 100, ctx!.currentTime, 0.02),
  );
}
function save() {
  levels();
  try {
    localStorage.setItem(key, JSON.stringify({ mix, mute }));
  } catch {}
}
export function mixer() {
  return names
    .map(
      (n, i) =>
        `<label class="soundrow">${n}<input type="range" min="0" max="100" value="${mix[i]}" class="mix" data-bus="${i}"></label>`,
    )
    .join("");
}
export const muted = () => mute;
export function toggle() {
  mute = !mute;
  save();
  enable();
}
function enable() {
  if (mute || document.hidden || !window.AudioContext) return;
  try {
    if (!ctx) {
      const a = (ctx = new AudioContext());
      for (let i = 0; i < 3; i++) {
        const bus = a.createGain();
        bus.connect(a.destination);
        buses.push(bus);
        bus.gain.value = mix[i] / 100;
      }
      noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1;
      const air = a.createBufferSource(),
        filter = a.createBiquadFilter(),
        bed = a.createGain();
      air.buffer = noise;
      air.loop = true;
      filter.frequency.value = 480;
      bed.gain.value = 0.155;
      air.connect(filter).connect(bed).connect(buses[0]);
      air.start();
      const fan = a.createOscillator(),
        fanLevel = a.createGain();
      fan.frequency.value = 95;
      fanLevel.gain.value = 0.024;
      fan.connect(fanLevel).connect(buses[0]);
      fan.start();
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {}
}
document.addEventListener("pointerdown", enable, { passive: true });
document.addEventListener("keydown", enable);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) void ctx?.suspend().catch(() => {});
  else if (ctx) enable();
});
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.bus) {
    mix[+el.dataset.bus] = +el.value;
    save();
    cue("click");
  }
});
export function cue(fx: string) {
  const a = ctx;
  if (!fx || !a || mute || a.state !== "running" || !noise) return;
  const tone = (
    delay: number,
    duration: number,
    start: number,
    end: number,
    level: number,
    kind: "sine" | "noise" | "triangle" = "sine",
    bus = 1,
  ) => {
    const t = a.currentTime + delay,
      vol = a.createGain();
    vol.gain.setValueAtTime(0, t);
    vol.gain.linearRampToValueAtTime(level, t + 0.007);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    vol.connect(buses[bus]);
    if (kind === "noise") {
      const n = a.createBufferSource(),
        f = a.createBiquadFilter();
      n.buffer = noise;
      n.loop = true;
      f.type = "bandpass";
      f.frequency.value = start;
      f.frequency.exponentialRampToValueAtTime(end, t + duration);
      n.connect(f).connect(vol);
      n.start(t);
      n.stop(t + duration);
    } else {
      const osc = a.createOscillator();
      osc.type = kind;
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + duration);
      osc.connect(vol);
      osc.start(t);
      osc.stop(t + duration);
    }
  };
  if (fx === "click" || fx === "check")
    tone(0, 0.08, fx === "click" ? 820 : 1250, 380, 0.13, "sine", 2);
  if (fx === "impact" || fx === "ratchet") {
    const impact = fx === "impact";
    for (let i = 0; i < 6; i++) {
      const t = i * (impact ? 0.062 : 0.041);
      tone(t, 0.07, impact ? 800 : 3600, 500, 0.52, "noise");
      tone(t, 0.07, impact ? 157 : 1250, 65, 0.16, "triangle");
    }
  }
  if (fx === "drain" || fx === "pour")
    for (let i = 0; i < 11; i++)
      tone(0.1 * i, 0.5, 850 + Math.random() * 600, 400, 0.105, "noise");
  if (fx === "start" || fx === "dyno") {
    const run = fx === "dyno";
    tone(0, 0.45, 420, 1600, 0.4, "noise");
    for (let i = 1; i <= 5; i++)
      tone(
        0.14,
        run ? 3.4 : 1.35,
        42 * i,
        (run ? 260 : 66) * i,
        0.21 / i,
        "triangle",
      );
    if (run) tone(1.84, 1.15, 230, 64, 0.18, "triangle");
  }
}
