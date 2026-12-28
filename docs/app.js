const repo = "https://github.com/elychloenewton-boop/gameboost-updater";
const api = "https://api.github.com/repos/elychloenewton-boop/gameboost-updater/releases?per_page=100";

// ---- The newest version ----
const isVersion = (r) => /^v\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(r?.tag_name) && !r.draft && Array.isArray(r.assets);
const sizeOf = (r, file) => r.assets.find((a) => a.name === file && a.size > 0)?.size || 0;
const megabytes = (bytes) => (bytes / 1e6).toFixed(1) + " MB";
const newerFirst = (a, b) => {
  const [x, y] = [a, b].map((r) => r.tag_name.slice(1).split(".").map(Number));
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
};
function linesOf(r) {
  return String(r.body || "")
    .split(/\*\*Which file/i)[0]
    .split(/\r?\n/)
    .map((v) => v.trim().replace(/^[-*+] /, "").replace(/[*_`]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"))
    .filter((v) => v.length > 12 && !v.startsWith("#"))
    .slice(0, 4)
    .map((v) => v.slice(0, 500));
}
const node = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
// The page already shows the version it was made for. This only changes it when there is a newer one.
function display(r) {
  const [full, small] = [sizeOf(r, "UltraRocket.exe"), sizeOf(r, "UltraRocket-small.exe")],
    version = r.tag_name.slice(1),
    made = new Date(r.published_at);
  sums(r);
  document.documentElement.dataset.version = version; // Words about a version show themselves with it, see style.css.
  $("#version").textContent = $("#release").textContent = version;
  $("#release").href = repo + "/releases/tag/" + r.tag_name;
  if (!isNaN(made)) {
    const day = made.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
    for (const time of ["#heroDate", "#released time"].map($)) {
      time.textContent = day;
      time.dateTime = r.published_at;
    }
  }
  $("#changes").replaceChildren(...linesOf(r).map((text) => node("li", text)));
  if (full) $("#heroSize").textContent = megabytes(full);
  $("#heroFull").textContent = full ? `${version}, ${megabytes(full)}.` : "";
  $("#bothSizes").textContent = full && small ? `${megabytes(full)}, or ${megabytes(small)} without the .NET runtime` : full ? megabytes(full) : "";
  for (const [bytes, file, links, note] of [
    [full, "UltraRocket.exe", ".full", "#fullSize"],
    [small, "UltraRocket-small.exe", ".compact", "#smallSize"],
  ]) {
    $(note).textContent = bytes ? `${version}, ${megabytes(bytes)}` : "Not in this version";
    all(links).forEach((a) => {
      a.href = repo + "/releases/latest" + (bytes ? "/download/" + file : "");
      a.querySelector("span").textContent = !bytes ? "See all versions" : a.matches(".primary") ? "Download for Windows" : file;
    });
  }
}
// The fingerprints of the files, from the same place as the version. Hidden when there are none.
function sums(r) {
  const found = ["UltraRocket.exe", "UltraRocket-small.exe"].flatMap((name) => {
    const [, sum] = /^sha256:([0-9a-f]{64})$/i.exec(r.assets.find((a) => a.name === name)?.digest || "") || [];
    return sum ? [node("dt", `${name} ${r.tag_name.slice(1)}`), node("dd", sum.toUpperCase())] : [];
  });
  $("#sums dl").replaceChildren(...found);
  $("#sums").hidden = !found.length;
}
// The versions before the newest one, each folded shut.
function showOlder(older) {
  $("#older").replaceChildren(
    ...older.slice(0, 4).map(({ version, lines }) => {
      const box = document.createElement("details");
      box.append(node("summary", "Version " + version), ...lines.map((text) => node("p", text)));
      return box;
    }),
  );
}
// How often UltraRocket was downloaded. GitHub counts that itself.
const isApp = (a) => /^(UltraRocket|GameBoost)(-small)?\.exe$/.test(a.name);
function showCounts({ downloads, versions, when }) {
  if (!(downloads > 0 && versions > 0)) return;
  $("#downloads").textContent = downloads.toLocaleString("en");
  $("#versions").textContent = versions;
  const day = new Date(when ?? NaN);
  $("#counted").textContent = isNaN(day) ? "" : ` on ${day.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
  $("#live").hidden = false;
}
function showAll({ stable, older, counts }) {
  display(stable);
  showOlder(older);
  showCounts(counts);
  showPulse();
}
// One question to GitHub brings everything. It answers 60 an hour for one connection, so an answer counts for ten minutes,
// also in other tabs and after a reload.
const FRESH = 10 * 60 * 1000;
function remembered() {
  try {
    const kept = JSON.parse(remember.get("releases.5"));
    return isVersion(kept.stable) && Array.isArray(kept.older) ? kept : null;
  } catch {
    return null;
  }
}
async function askGitHub(known) {
  const response = await fetch(api, { signal: AbortSignal.timeout(9500) });
  if (!response.ok) throw Error("GitHub: " + response.status);
  const releases = await response.json();
  if (!Array.isArray(releases)) throw Error("GitHub: not a list");
  const good = releases.filter(isVersion).sort(newerFirst),
    stable = good.filter((r) => !r.prerelease),
    first = stable[0];
  if (!first) throw Error("No version");
  return {
    when: Date.now(),
    stable: {
      tag_name: first.tag_name,
      published_at: first.published_at,
      body: first.body,
      assets: first.assets.map(({ name, size, digest }) => ({ name, size, digest })),
    },
    older: stable.slice(1, 5).map((r) => ({ version: r.tag_name.slice(1), lines: linesOf(r) })),
    counts: countOf(stable, releases.length === MOST ? known : null),
  };
}
// One answer holds the newest 100 versions. When there are more, the older ones are only in the count made with the last version:
// then the higher of the two is shown, which is never too much.
const MOST = 100;
function countOf(stable, known) {
  const downloads = stable.reduce((sum, r) => sum + r.assets.filter(isApp).reduce((all, a) => all + (Number(a.download_count) || 0), 0), 0);
  return known?.downloads > downloads ? known : { downloads, versions: Math.max(stable.length, known?.versions ?? 0), when: Date.now() };
}
// release.json goes online with every version, for when GitHub does not answer.
async function fromHere() {
  const r = await (await fetch("release.json", { cache: "no-cache" })).json();
  if (!isVersion(r)) throw Error("release.json");
  return { stable: r, older: r.older ?? [], counts: { ...r.counts, when: r.published_at } };
}
let isAsking = false,
  here = null;
// An answer from before the version in release.json came out is too old, however fresh it is.
const isFresh = (kept) => kept && Date.now() - kept.when < FRESH && !(here && Date.parse(here.stable.published_at) > kept.when);
async function refresh() {
  if (isAsking || document.hidden || isFresh(remembered())) return;
  isAsking = true;
  try {
    const now = await askGitHub(here?.counts);
    remember.set("releases.5", JSON.stringify(now));
    showAll(now);
    $("#status").textContent = "";
  } catch {
    $("#status").textContent = navigator.onLine ? "GitHub did not answer just now. This is the newest version this page knows of." : "You are offline. GitHub did not answer, so this is the newest version this page knows of.";
  } finally {
    isAsking = false;
  }
}
// ---- Live numbers ----
// Totals our own service counts for the website, the app and Discord alike. Asked every minute while the page is in view.
// A number nobody knows is a dash, never a zero, and an old answer says how old it is.
const STATS = "https://ujwtfmkosqjxbylnjayu.supabase.co/functions/v1/stats";
const WORDS = { online: "Online", degraded: "Degraded", offline: "Offline", unknown: "Incomplete information" };
// All of it has to be known to be online before we say so. One part that is down or slow is said at once.
const healthOf = (parts) =>
  parts.includes("offline") ? "offline" : parts.includes("degraded") ? "degraded" : parts.every((part) => part === "online") ? "online" : "unknown";
let pulse = null,
  pulseFailed = false,
  isCounting = false;
function showPulse() {
  const at = Date.parse(pulse?.at),
    age = Date.now() - at,
    // Not older than ten minutes, and not from the future by more than a clock is usually wrong.
    usable = age < 10 * 60 * 1000 && age > -5 * 60 * 1000,
    time = usable ? new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "";
  if (!pulse && !pulseFailed) return;
  for (const item of all("#pulse [data-number]")) {
    const name = item.dataset.number,
      value = usable ? pulse.numbers?.[name] : null;
    // Left out of the answer means switched off; null means not known just now.
    item.hidden = usable && !(name in (pulse.numbers ?? {}));
    item.querySelector("dd").textContent = typeof value === "number" ? value.toLocaleString("en") : value || "—";
  }
  const state = healthOf(usable ? [pulse.website, pulse.services] : [undefined]);
  $("#health").dataset.state = state;
  $("#health span").textContent = WORDS[state];
  $("#pulseNote").textContent = !usable ? "The live numbers are not available right now." : pulseFailed || age > 3 * 60 * 1000 ? `These numbers are from ${time}.` : `Last updated ${time}.`;
  // One download count on the whole page.
  const downloads = usable ? pulse.numbers?.downloads : null;
  if (downloads > 0 && !$("#live").hidden) $("#downloads").textContent = downloads.toLocaleString("en");
}
async function countNow() {
  if (isCounting || document.hidden) return;
  isCounting = true;
  try {
    const response = await fetch(STATS, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw Error("stats: " + response.status);
    const now = await response.json();
    if (!now?.numbers) throw Error("stats: no numbers");
    pulse = now;
    pulseFailed = false;
  } catch {
    pulseFailed = true;
  } finally {
    isCounting = false;
    showPulse();
  }
}

(async () => {
  const kept = remembered();
  here = await fromHere().catch(() => null);
  // What GitHub said a moment ago counts. Otherwise the newest version anyone knows of.
  const best = isFresh(kept) ? kept : [kept, here].filter(Boolean).sort((a, b) => newerFirst(a.stable, b.stable))[0];
  if (best) showAll(best);
  await refresh();
})();
countNow();
setInterval(countNow, 60 * 1000);
document.addEventListener("visibilitychange", countNow);
setInterval(refresh, FRESH);
document.addEventListener("visibilitychange", refresh);

// ---- Snow ----
const snowfall = new Snowfall($(".snowfall"));
let stageCold = 0; // How light the tour's background is right now.
snowfall.quiet = all(".hero h1, .get, .caption h2, .boost h2, .features h2, .download h2, .news h2, .news h2 + p, .news .glass, .facts, .intro p, .intro small, .board, .panels, .chart, .bench h2 + p, .boost h2 + p, .hint, .download p, .download small, .caption p, .how li, .people dl, .also, .tier").map((node) => ({
  node,
  keys: node.matches(".get") ? [] : [...node.querySelectorAll(".key")],
  light: node.matches(".glass") ? 0.16 : 0.3,
}));
snowfall.grounds = [
  { node: $("#features"), cold: () => 1, over: 32 },
  { node: $("#games"), cold: () => 1 },
  { node: $("#faq"), cold: () => 1, over: 32 },
  { node: $(".stage"), cold: () => stageCold },
];
snowBank($("#benchmarks"), "#e4eaf1", "#b4c1d1");
snowBank($("#support"), "#f3f6f9", "#bccad9");
all(".key:not(.small)").forEach((key) => key.addEventListener("click", () => snowfall.knock(key, 110)));
function setSeason() {
  const season = seasonNow();
  if (season in DRESSES) snowfall.dress(season);
  if (snowfall.heaps && !snowfall.ledges.length) snowfall.ledges = all("[data-snow], .key:not(.small), .wasd button").map((panel) => new Ledge(panel));
  document.documentElement.classList.toggle("no-snow", !snowfall.heaps || season === "none");
  snowfall.on = season in DRESSES;
}
setSeason();
addEventListener("season", setSeason);

// ---- First screen: both lines as wide as each other, whatever font this device has ----
const clamp = (x) => Math.max(0, Math.min(x, 1));
const follow = (v, to, rate) => (Math.abs(v - to) < 0.0001 ? to : v + (to - v) * rate);
const hero = $(".hero"),
  title = $(".hero h1"),
  intro = $(".intro"),
  space = $(".space"),
  narrow = matchMedia("(max-width: 900px)");
function fitTitle() {
  const lines = all(".line span"),
    others = [...intro.children].slice(1).reduce((sum, part) => sum + part.offsetHeight + parseFloat(getComputedStyle(part).marginTop), 0),
    room = narrow.matches ? innerHeight * 0.24 : intro.clientHeight - others - 12;
  lines.forEach((line) => (line.style.fontSize = "100px"));
  const sizes = lines.map((line) => (100 * title.clientWidth) / line.offsetWidth),
    tall = sizes.reduce((sum, size) => sum + size * 0.8, 0),
    fit = Math.min(1, room / tall);
  lines.forEach((line, i) => (line.style.fontSize = sizes[i] * fit + "px"));
}
new ResizeObserver(fitTitle).observe(hero);
document.fonts?.ready.then(fitTitle);

// ---- The rocket: flies in, waits, and takes off when you scroll ----
let mouseX = 0,
  mouseY = 0,
  leaning = [0, 0],
  gone = 0;
const flightTime = 1.35;
const flying = new Rocket($(".flight canvas"), (time, seconds, w, h) => {
  const calm = calmly.matches,
    lift = calm ? 0 : clamp(scrollY / hero.offsetHeight);
  const rate = 1 - Math.exp(-seconds / 0.16);
  leaning = [follow(leaning[0], calm ? 0 : mouseX, rate), follow(leaning[1], calm ? 0 : mouseY, rate)];
  gone = calm ? 0 : follow(gone, lift, 1 - Math.exp(-seconds / 0.07));
  // Slows down into its place, a little past it and back.
  const left = 1 - clamp(calm ? 1 : time / flightTime),
    arriving = left ** 3 - 0.35 * left * (1 - left) ** 2 * 0.5;
  const tilt = narrow.matches ? -0.5 : -0.62,
    unit = narrow.matches ? Math.min(w * 0.2, space.offsetHeight * 0.32) : Math.min(h * 0.27, w * 0.16),
    away = -arriving * h * 1.35 + gone ** 1.7 * h * 1.5,
    x = (narrow.matches ? 0.53 : 0.775) * w,
    y = narrow.matches ? space.offsetTop + space.offsetHeight * 0.45 : 0.43 * h;
  return {
    x: x + Math.sin(-tilt) * away + leaning[0] * 14,
    y: y - Math.cos(tilt) * away + Math.sin(time * 1.1) * h * 0.009 + leaning[1] * 10,
    unit,
    tilt: tilt + Math.sin(time * 0.8) * 0.025,
    pitch: 0.2 + leaning[1] * 0.16,
    spin: 0.32 + Math.sin(time * 0.5) * 0.22 + leaning[0] * 0.4 + left * 3.4,
    flame: 1.25 + left * 1.6 + gone * 3,
  };
});

// ---- The rocket on its pad: burns while you point at the download, and leaves when you take it ----
const pad = $(".pad"),
  site = $("#download");
let isAimed = false,
  leftAt = -1,
  burning = 0;
const waiting = new Rocket(
  $(".pad canvas"),
  (time, seconds, w, h) => {
    burning = follow(burning, isAimed || leftAt >= 0 ? 1 : 0, 1 - Math.exp(-seconds / 0.12));
    if (leftAt === 0) {
      leftAt = time;
      snowfall.shake(); // It takes off, and the snow falls from the bar.
    }
    const flight = leftAt > 0 ? time - leftAt : 0;
    let height = flight > 0.35 ? (flight - 0.35) ** 2 * h * 1.5 : 0;
    if (flight > 2.1) {
      const down = 1 - clamp((flight - 2.1) / 1.5); // Comes back for the next one.
      height = down ** 2 * h * 1.3;
      if (!down) leftAt = -1;
    }
    const unit = Math.min(h * 0.285, w * 0.34),
      shake = burning * Math.sin(time * 71) * 1.5,
      floor = h * 0.8;
    pad.style.setProperty("--unit", unit + "px");
    pad.style.setProperty("--floor", floor + "px");
    site.classList.toggle("lit", isAimed || leftAt >= 0);
    return {
      x: w / 2 + shake,
      y: floor - unit * (RocketShape.MIDDLE - RocketShape.FIN_END) - height - burning * 8,
      unit,
      tilt: 0,
      pitch: 0.18,
      spin: calmly.matches ? 0.4 : 0.4 + time * 0.3,
      flame: burning * (leftAt > 0 ? 1.9 : 0.55),
    };
  },
);
all(".download .full, .download .compact").forEach((link) => {
  link.addEventListener("pointerenter", () => (isAimed = true));
  link.addEventListener("pointerleave", () => (isAimed = false));
  link.addEventListener("focus", () => (isAimed = link.matches(":focus-visible")));
  link.addEventListener("blur", () => (isAimed = false));
  link.addEventListener("click", () => {
    if (leftAt < 0 && !calmly.matches) leftAt = 0;
  });
});

// ---- Laptop ----
// Real pictures of the app with example games and numbers in it. "until" is how far along the tour each one stays.
const screens = [
  { name: "Dashboard", file: "play", until: 0.18, head: "Just launch your game.", text: "Pick a game here, or let UltraRocket switch on by itself when one starts.", alt: "The Home page with the games side by side and one Boost button" },
  { name: "Games", file: "games", until: 0.39, head: "All your games in one place.", text: "From every store, each with its own settings. The games here are examples.", alt: "The page of a game with its Boost and graphics settings" },
  { name: "Boost", file: "boost", until: 0.52, head: "You decide what steps back.", text: "Apps keep running, just slower. Nothing is frozen unless you ask for it.", alt: "Boost settings with a switch for each change" },
  { name: "Performance", file: "live", until: 0.68, head: "See how hard your PC works.", text: "Live, on its own page or a second screen. These numbers are examples.", alt: "Live graphs of processor, memory, graphics card and network" },
  { name: "Insights", file: "results", until: 0.84, head: "What caused that stutter?", text: "See which program was busy when your FPS dropped. These numbers are examples.", alt: "Results of a match with FPS, stutters and their causes" },
  { name: "Network", file: "ping", until: 1, head: "Find out where the lag starts.", text: "Your Wi-Fi, your internet or the server. These numbers are examples.", alt: "A connection test with the ping to each part of the way" },
];
const shots = screens.map(({ file, alt }) => {
  const img = new Image(1200, 720);
  Object.assign(img, { loading: "lazy", decoding: "async", alt, sizes: "(max-width: 900px) 82vw, min(62vw, 940px)" });
  img.srcset = `pictures/${file}-640.webp 640w, pictures/${file}-1200.webp 1200w`;
  img.src = `pictures/${file}-1200.webp`;
  $(".shots").append(img);
  return img;
});
const viewer = $("#viewer"),
  controls = all("#viewer button"),
  steps = $(".steps");
// How far along the tour each page is best seen.
const stops = [0, 0.3, 0.455, 0.6, 0.76, 1];
let section = -1,
  zoomIndex = 0;
screens.forEach(({ name }, i) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => (calmly.matches ? show((section = i)) : scrollTo({ top: origin + span * stops[i] }));
  steps.append(button);
});
function show(i) {
  shots.forEach((img, k) => img.classList.toggle("current", k === i));
  [...steps.children].forEach((button, k) => markNow(button, k === i, "step"));
  $(".shots").setAttribute("aria-label", "Enlarge the picture of " + screens[i].name);
  $(".caption h2").textContent = screens[i].head;
  $(".caption p").textContent = screens[i].text;
}
function zoom(i) {
  zoomIndex = (i + shots.length) % shots.length;
  const source = shots[zoomIndex],
    image = viewer.querySelector("img");
  image.src = source.src;
  image.alt = source.alt;
  viewer.querySelector("span").textContent = screens[zoomIndex].name + " · " + (zoomIndex + 1) + " / " + shots.length;
}
$(".shots").onclick = () => {
  zoom(Math.max(section, 0));
  viewer.showModal();
};
controls[0].onclick = () => zoom(zoomIndex - 1);
controls[1].onclick = () => zoom(zoomIndex + 1);
// The whole screen, where the browser can do that.
controls[2].hidden = !document.fullscreenEnabled;
controls[2].onclick = () => (document.fullscreenElement ? document.exitFullscreen() : viewer.requestFullscreen()).catch(() => {});
viewer.addEventListener("fullscreenchange", () => controls[2].setAttribute("aria-pressed", !!document.fullscreenElement));
controls[3].onclick = () => viewer.close();
viewer.onclose = () => document.fullscreenElement && document.exitFullscreen().catch(() => {});
// Swiping with a finger.
let touchX = null;
viewer.addEventListener("pointerdown", (e) => (touchX = e.pointerType === "touch" ? e.clientX : null));
viewer.addEventListener("pointerup", (e) => {
  if (touchX === null) return;
  const way = e.clientX - touchX;
  touchX = null;
  if (Math.abs(way) > 45) zoom(zoomIndex + (way < 0 ? 1 : -1));
});
steps.onkeydown = (e) => {
  const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!way) return;
  e.preventDefault();
  const next = steps.children[([...steps.children].indexOf(document.activeElement) + way + shots.length) % shots.length];
  next.focus({ preventScroll: true });
  next.click();
};
viewer.onclick = (e) => {
  if (e.target === viewer) viewer.close();
};
viewer.onkeydown = (e) => {
  if (e.key === "ArrowRight") zoom(zoomIndex + 1);
  if (e.key === "ArrowLeft") zoom(zoomIndex - 1);
};
const keyRows = [
  "esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ⏻",
  "~ 1 2 3 4 5 6 7 8 9 0 - = back",
  "tab Q W E R T Y U I O P [ ] |",
  'caps A S D F G H J K L : " enter',
  "shift Z X C V B N M , . / shift",
  "ctrl fn ⊞ alt _ alt ctrl ← ↑ ↓ →",
];
keyRows.forEach((row, k) => {
  const line = document.createElement("div");
  for (const name of row.split(" ")) {
    const cap = document.createElement("i");
    cap.textContent = name === "_" ? "" : name;
    cap.style.flex = name === "_" ? 6 : name.length > 2 && k > 0 ? (k > 2 ? 2.25 : 1.5) : 1;
    if ("WASD".includes(name)) cap.className = "play";
    line.append(cap);
  }
  $(".keyboard").append(line);
});

function curve(a, b, p) {
  const x = clamp((p - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const smooth = (a, b, t) => {
  const k = clamp((t - a) / (b - a));
  return k * k * k * (10 - 15 * k + 6 * k * k);
};
const mix = (a, b, t) => "rgb(" + a.map((n, i) => Math.round(n + (b[i] - n) * t)).join(",") + ")";
const stage = $(".stage"),
  story = $(".story"),
  lid = $(".lid"),
  machine = $(".computer"),
  shadow = $(".shadow"),
  caption = $(".caption"),
  decor = $(".decor"),
  caps = all(".cap");
const night = [13, 14, 17],
  live = [255, 77, 46],
  frost = [214, 224, 235];
let frame = 0,
  lastTime = 0,
  layout = true,
  h = 1,
  span = 1,
  origin = 0,
  heroHeight = 1,
  lastP = 0,
  x = 0,
  y = 0,
  first = true;
function render(time) {
  frame = 0;
  const scroll = window.scrollY,
    calm = calmly.matches;
  if (layout) {
    h = stage.offsetHeight;
    span = Math.max(1, story.offsetHeight - h);
    origin = story.getBoundingClientRect().top + scroll;
    heroHeight = hero.offsetHeight;
    layout = false;
  }
  const dt = Math.min(46, Math.max(1, time - lastTime || 16));
  lastTime = time;
  const target = calm ? 0 : clamp((scroll - origin) / span);
  // Smooth only the illustration. Native scrolling, links and keyboard navigation stay immediate.
  const p = first || calm || scroll > origin + span + h ? target : follow(lastP, target, 1 - Math.exp(-dt / 88));
  first = false;
  lastP = p;
  const rate = 1 - Math.exp(-dt / 145);
  x = calm ? 0 : follow(x, mouseX, rate);
  y = calm ? 0 : follow(y, mouseY, rate);
  if (scroll > origin - h && scroll < origin + span + h) {
    const a = curve(0.025, 0.335, p),
      b = smooth(0.365, 0.645, p),
      c = smooth(0.685, 0.975, p);
    const next = screens.findIndex(({ until }) => p < until || until === 1);
    if (section < 0 || (!calm && section !== next)) show((section = next));
    const red = smooth(0.125, 0.235, p),
      cold = smooth(0.45, 0.56, p),
      dark = smooth(0.78, 0.88, p);
    stage.style.backgroundColor = p < 0.35 ? mix(night, live, red) : p < 0.66 ? mix(live, frost, cold) : mix(frost, night, dark);
    stage.classList.toggle("day", red > 0.5 && dark < 0.5);
    stageCold = p < 0.66 ? cold : 1 - dark;
    const settle = calm ? 1 : curve(-0.75, 0, (scroll - origin) / h),
      arc = Math.sin(Math.PI * a);
    const pitch = -6 - 5 * arc - 4 * b + 4 * c + y * 0.85 - (1 - settle) * 14;
    const yaw = 346 * a + 29 * b - 15 * c + x * 2.1;
    const scale = 0.87 - 0.17 * arc - 0.075 * (a - c) - 0.06 * Math.sin(Math.PI * b);
    machine.style.transform = `translate3d(0,${-settle * h * 0.035}px,0) scale(${scale}) rotateX(${pitch}deg) rotateY(${yaw}deg)`;
    // Opens while it comes into view.
    lid.style.transform = `rotateX(${-5 + 6 * a - 5 * b + Math.sin(Math.PI * c) * 31 - (1 - settle) * 62}deg)`;
    shadow.style.transform = `scale(${scale - 0.13 * arc}) translateY(${-60 * settle}%)`;
    shadow.style.opacity = 0.75 - 0.36 * arc;
    const gap = Math.min(...screens.slice(0, -1).map(({ until }) => Math.abs(until - p))),
      showText = curve(0.004, 0.04, gap);
    caption.style.opacity = showText;
    caption.style.transform = `translateY(${(1 - showText) * 10}px)`;
  }
  hero.classList.toggle("past", scroll > heroHeight);
  if (scroll < heroHeight) {
    const lift = calm ? 0 : curve(0, 0.95, scroll / heroHeight);
    title.style.transform = `translateY(${lift * heroHeight * 0.16}px)`;
    title.style.opacity = 1 - curve(0.5, 1, lift);
    decor.style.opacity = 1 - curve(0.4, 1, lift);
    caps.forEach((cap, i) => {
      const gain = [1, 0.47, 0.72, 1.15, 0.39, 0.84][i],
        dir = i % 2 ? -1 : 1;
      cap.style.transform = `translate3d(${x * gain * 17 + dir * lift * gain * 90}px,${y * gain * 14 - lift * gain * 170}px,0) rotate(${dir * lift * gain * 40}deg)`;
    });
  }
  if (!calm && (p !== target || x !== mouseX || y !== mouseY)) queue();
}
function queue() {
  if (!frame) frame = requestAnimationFrame(render);
}
const measure = () => {
  layout = true;
  queue();
};
const resize = new ResizeObserver(measure);
[hero, story, document.body].forEach((node) => resize.observe(node));
addEventListener("resize", measure);
addEventListener("scroll", queue, { passive: true });
addEventListener("pointermove", (e) => {
  if (e.pointerType !== "mouse" || calmly.matches || calmly.isLess || scrollY > origin + span + h) return;
  mouseX = (e.clientX / innerWidth) * 2 - 1;
  mouseY = (e.clientY / innerHeight) * 2 - 1;
  queue();
});
document.documentElement.addEventListener("pointerleave", () => {
  mouseX = mouseY = 0;
  queue();
});
calmly.addEventListener("change", measure);
queue();

// ---- The Boost key ----
const press = $("#press"),
  boost = $("#boost");
let isTouched = false;
all(".board dd").forEach((value, i) => value.style.setProperty("--n", i));
function setBoost(isOn) {
  boost.classList.toggle("on", isOn);
  press.setAttribute("aria-pressed", isOn);
  $("#state").textContent = isOn ? "On. Press again to stop." : "Off. Everything is back as it was.";
}
press.onclick = () => {
  isTouched = true;
  snowfall.knock($(".board"), 130); // The whole PC feels it.
  setBoost(press.getAttribute("aria-pressed") !== "true");
};

// ---- W, A, S and D ----
const tabs = all(".wasd button"),
  panels = all(".panels article");
tabs.forEach((tab) => tab.classList.add("key"));
function pick(i, focus) {
  snowfall.knock(tabs[i], 110);
  tabs.forEach((tab, k) => {
    tab.setAttribute("aria-selected", k === i);
    tab.tabIndex = k === i ? 0 : -1;
    panels[k].classList.toggle("open", k === i);
  });
  if (focus) tabs[i].focus({ preventScroll: true });
  const lamps = all(".lamp");
  lamps.forEach((lamp) => lamp.classList.remove("on"));
  if (i === 0) lamps.forEach((lamp, k) => setTimeout(() => lamp.classList.add("on"), 350 + k * 260));
}
tabs.forEach((tab, i) => (tab.onclick = () => pick(i)));
$(".wasd").onkeydown = (e) => {
  const now = tabs.findIndex((tab) => tab.tabIndex === 0),
    way = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!way) return;
  e.preventDefault();
  pick((now + way + 4) % 4, true);
};
addEventListener("keydown", (e) => {
  const i = ["KeyW", "KeyA", "KeyS", "KeyD"].indexOf(e.code);
  if (i < 0 || e.ctrlKey || e.altKey || e.metaKey || e.repeat || viewer.open) return;
  const place = $("#features").getBoundingClientRect();
  if (place.top < innerHeight * 0.6 && place.bottom > innerHeight * 0.4) pick(i);
});
pick(0);

// Closing an app gives its memory back. Everything here is an example.
const memory = { windows: 3.4, browser: 2.4, chat: 0.9, launcher: 1.2 },
  total = 16,
  game = 6; // What a game would use; it is what the free part is for.
all(".ram i").forEach((part) => part.style.setProperty("--part", ((memory[part.dataset.app] + (part.dataset.app === "windows" ? game : 0)) / total) * 100 + "%"));
function showFree() {
  const used = Object.entries(memory).reduce((sum, [name, size]) => sum + ($(`.ram [data-app="${name}"]`).classList.contains("closed") ? 0 : size), game);
  $("#free").textContent = (total - used).toFixed(1) + " GB";
}
all(".apps button").forEach((button) => {
  button.setAttribute("aria-pressed", false);
  button.onclick = () => {
    const isClosed = $(`.ram [data-app="${button.dataset.close}"]`).classList.toggle("closed");
    button.setAttribute("aria-pressed", isClosed);
    showFree();
  };
});
showFree();
// ---- The sample minute ----
// Made up, and the page says so. The same every time, so the text beside it always fits.
const chance = (seed) => {
  const v = Math.sin(seed * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
const seconds = [...Array(61).keys()];
const hiccups = { off: { 7: 34, 8: 58, 15: 41, 23: 30, 24: 52, 33: 44, 41: 28, 42: 55, 50: 39, 56: 47 }, on: { 24: 71, 42: 66, 51: 74 } };
const fps = {
  off: seconds.map((t) => hiccups.off[t] ?? Math.round(84 + 5 * Math.sin(t / 6) + 9 * (chance(t + 1) - 0.5))),
  on: seconds.map((t) => hiccups.on[t] ?? Math.round(91 + 4 * Math.sin(t / 6) + 5 * (chance(t + 90) - 0.5))),
};
const steady = (list) => list.map((v) => Math.round(10000 / v) / 10);
const measures = [
  { name: "FPS", unit: "FPS", ...fps, say: (off, on) => `On average ${off} FPS, then ${on} with Boost.` },
  { name: "Frame times", unit: "ms", off: steady(fps.off), on: steady(fps.on), say: () => "Every peak is a frame that took long: you feel it as a stutter. Lower is better." },
  {
    name: "Stutters", unit: "stutters", bars: true, off: [2, 1, 2, 1, 2, 2], on: [0, 0, 1, 0, 1, 1],
    say: (_, __, off, on) => `${off} stutters in this minute, then ${on} with Boost.`,
  },
  {
    name: "Background use", unit: "% CPU", say: (off, on) => `Other programs took ${off}% of the processor, then ${on}%.`,
    off: seconds.map((t) => Math.round(17 + 6 * Math.sin(t / 4) + 7 * chance(t + 200) + (hiccups.off[t] ? 12 : 0))),
    on: seconds.map((t) => Math.round(5 + 2 * Math.sin(t / 5) + 3 * chance(t + 300) + (hiccups.on[t] ? 6 : 0))),
  },
];
const plot = $(".plot"),
  chips = $(".chart .chips");
let measureNow = 0;
const sum = (list) => list.reduce((a, b) => a + b, 0),
  mean = (list) => Math.round(sum(list) / list.length);
const drawn = (tag, attributes, text) => {
  const part = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) part.setAttribute(name, value);
  if (text !== undefined) part.textContent = text;
  return part;
};
function drawChart() {
  const { name, unit, off, on, bars, say } = measures[measureNow],
    w = plot.clientWidth,
    h = plot.clientHeight,
    [left, right, top, bottom] = [38, 8, 14, 28];
  if (!w) return;
  $(".sum").textContent = say(mean(off), mean(on), sum(off), sum(on));
  const high = Math.max(...off, ...on),
    step = [1, 5, 10, 20, 25, 50].find((s) => high / s <= 5),
    most = Math.ceil((high * 1.02) / step) * step,
    atY = (v) => top + (h - top - bottom) * (1 - v / most),
    wide = w - left - right,
    atX = (i) => left + (bars ? (wide / off.length) * (i + 0.5) : (wide * i) / (off.length - 1));
  const svg = drawn("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", "aria-label": `${name}, sample data. ${$(".sum").textContent}` });
  for (let v = 0; v <= most; v += step) {
    svg.append(drawn("line", { x1: left, x2: w - right, y1: atY(v), y2: atY(v), class: "rule" }));
    svg.append(drawn("text", { x: left - 8, y: atY(v) + 4, "text-anchor": "end" }, v));
  }
  const spans = bars ? off.map((_, i) => [atX(i), `${i * 10}–${i * 10 + 10}`]) : [0, 15, 30, 45, 60].map((t) => [atX(t), t ? t + " s" : "0"]);
  spans.forEach(([x, text], i) => svg.append(drawn("text", { x, y: h - 6, "text-anchor": bars || (i && i < spans.length - 1) ? "middle" : i ? "end" : "start" }, text)));
  const pointer = drawn("line", { y1: top, y2: h - bottom, class: "pointer", visibility: "hidden" });
  svg.append(pointer);
  const dots = [];
  for (const [kind, values] of [["off", off], ["on", on]]) {
    if (bars) {
      const thick = Math.min(24, wide / off.length / 3);
      values.forEach((v, i) => {
        if (!v) return;
        const x = atX(i) + (kind === "off" ? -thick - 1 : 1),
          [y, floor] = [atY(v), atY(0)];
        svg.append(drawn("path", { class: "bar-" + kind, d: `M${x} ${floor}V${y + 4}q0-4 4-4h${thick - 8}q4 0 4 4V${floor}z` }));
      });
    } else {
      svg.append(drawn("path", { class: "line-" + kind, d: "M" + values.map((v, i) => `${atX(i).toFixed(1)} ${atY(v).toFixed(1)}`).join("L") }));
      dots.push([values, svg.appendChild(drawn("circle", { r: 4.5, class: "dot-" + kind, visibility: "hidden" }))]);
    }
  }
  const tip = node("div", "");
  tip.className = "tip";
  tip.hidden = true;
  const point = (i) => {
    const x = atX(i);
    pointer.setAttribute("visibility", bars ? "hidden" : "visible");
    pointer.setAttribute("x1", x);
    pointer.setAttribute("x2", x);
    dots.forEach(([values, dot]) => {
      dot.setAttribute("cx", x);
      dot.setAttribute("cy", atY(values[i]));
      dot.setAttribute("visibility", "visible");
    });
    const lines = [["off", "Boost off", off[i]], ["on", "Boost on", on[i]]].map(([kind, label, v]) => {
      const line = node("span", `${v} ${unit} `);
      line.className = kind;
      line.append(node("small", label));
      return line;
    });
    tip.replaceChildren(node("b", bars ? `Second ${i * 10} to ${i * 10 + 10}` : `Second ${i}`), ...lines);
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(w - tip.offsetWidth, x > w / 2 ? x - tip.offsetWidth - 12 : x + 12)) + "px";
  };
  const leave = () => {
    tip.hidden = true;
    [pointer, ...dots.map(([, dot]) => dot)].forEach((part) => part.setAttribute("visibility", "hidden"));
  };
  let spot = 0;
  const last = off.length - 1;
  svg.addEventListener("pointermove", (e) => {
    const along = (e.clientX - svg.getBoundingClientRect().left - left) / wide;
    point((spot = Math.max(0, Math.min(last, bars ? Math.floor(along * off.length) : Math.round(along * last)))));
  });
  svg.addEventListener("pointerleave", leave);
  plot.onkeydown = (e) => {
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!way) return;
    e.preventDefault();
    point((spot = Math.max(0, Math.min(last, spot + way))));
  };
  plot.onfocus = () => plot.matches(":focus-visible") && point(spot);
  plot.onblur = leave;
  plot.replaceChildren(svg, tip);

  const table = document.createElement("table"),
    row = (cells, tag) => {
      const line = document.createElement("tr");
      line.append(...cells.map((text) => node(tag, text)));
      return line;
    };
  const every = bars ? 1 : 5;
  table.append(row(["Second", "Boost off", "Boost on"], "th"), ...off.flatMap((v, i) => (i % every ? [] : [row([bars ? `${i * 10} to ${i * 10 + 10}` : i, `${v} ${unit}`, `${on[i]} ${unit}`], "td")])));
  $(".table").replaceChildren(table);
}
plot.tabIndex = 0;
plot.setAttribute("aria-label", "Graph. Left and right arrow keys read it second by second.");
plot.setAttribute("role", "group");
measures.forEach(({ name }, i) => {
  const chip = node("button", name);
  chip.setAttribute("aria-pressed", i === 0);
  chip.onclick = () => {
    measureNow = i;
    [...chips.children].forEach((one, k) => one.setAttribute("aria-pressed", k === i));
    drawChart();
  };
  chips.append(chip);
});
new ResizeObserver(drawChart).observe(plot);

// ---- Coming into view ----
const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.remove("waiting");
      reveal.unobserve(e.target);
      // Shows once what the key does, unless somebody was faster.
      if (e.target.classList.contains("board"))
        setTimeout(() => {
          if (!isTouched) setBoost(true);
        }, 900);
    }),
  { threshold: 0.12 },
);
all(".reveal").forEach((el) => {
  el.classList.add("waiting");
  reveal.observe(el);
});
const links = all('.bar nav a[href*="#"]:not(.only-menu)'),
  places = links.map((link) => $(link.hash));
const reading = new IntersectionObserver(
  (entries) => entries.forEach((e) => markNow(links[places.indexOf(e.target)], e.isIntersecting)),
  { rootMargin: "-45% 0px -54% 0px" },
);
places.forEach((place) => reading.observe(place));
