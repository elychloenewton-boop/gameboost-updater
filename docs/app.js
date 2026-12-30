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
const isApp = (a) => /^(UltraRocket|GameBoost)(-small)?\.exe$/i.test(a.name);
// The counts GitHub gave us (see showDownloads for which number is shown). An older or broken answer never replaces a newer one.
let counts = null;
function showCounts(next) {
  if (!(isCount(next?.downloads) && isCount(next?.versions) && next.versions > 0)) return;
  const at = stampOf(next.when) || -Infinity; // No usable time: still shown, but never preferred over one that has a time.
  if (counts && at < counts.at) return;
  counts = { downloads: next.downloads, versions: next.versions, at };
  showDownloads();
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
    counts: countOf(good, releases.length === MOST ? known : null),
  };
}
// One answer holds the newest 100 versions. When there are more, the older ones are only in the count made with the last version:
// then the higher of the two is shown, which is never too much.
const MOST = 100;
// Test versions count too, as they do in the live total: "Total downloads" must mean the same from both.
function countOf(good, known) {
  const stable = good.filter((r) => !r.prerelease);
  const downloads = good.reduce((sum, r) => sum + r.assets.filter(isApp).reduce((all, a) => all + (Number(a.download_count) || 0), 0), 0);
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
// A count is a whole number, zero included. Anything else (missing, null, text, negative, NaN) is not a count.
const isCount = (n) => typeof n === "number" && Number.isInteger(n) && n >= 0;
// A time as milliseconds, or 0 when it is missing, malformed or from the future by more than a clock is usually wrong.
const stampOf = (v) => {
  const t = typeof v === "number" ? v : typeof v === "string" ? Date.parse(v) : NaN;
  return Number.isFinite(t) && t > 0 && t < Date.now() + 5 * 60 * 1000 ? t : 0;
};
const LIVE = 10 * 60 * 1000;
const timeOf = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const dayOf = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
// Only writes when something changed, so a screen reader is not told the same thing every minute.
const say = (el, text) => el.textContent !== text && (el.textContent = text);
let pulse = null,
  pulseFailed = false,
  isCounting = false;
const isLive = () => !!stampOf(pulse?.at) && Date.now() - stampOf(pulse.at) < LIVE;
// The one download total of the page, for both places that show it. The live answer counts while it is current, zero included;
// otherwise GitHub's count; otherwise nothing, and never a made-up number. Switched off in the live answer: not shown anywhere.
function downloadTotal() {
  const numbers = pulse?.numbers;
  if (numbers && typeof numbers === "object" && !("downloads" in numbers)) return { state: "hidden" };
  if (isLive() && isCount(numbers.downloads)) return { state: "live", value: numbers.downloads, at: stampOf(pulse.at) };
  if (counts) return { state: "counts", value: counts.downloads, at: counts.at };
  if (!pulse && !pulseFailed) return { state: "loading" };
  return { state: pulse && !isLive() ? "stale" : "unknown" };
}
function showDownloads() {
  const total = downloadTotal(),
    known = "value" in total,
    text = known ? total.value.toLocaleString("en") : total.state === "loading" ? "…" : "—",
    item = $('#pulse [data-number="downloads"]');
  item.hidden = total.state === "hidden";
  item.dataset.state = total.state;
  say(item.querySelector("dd"), text);
  // The link under "Talk to us": the same number, and only what GitHub counted for the versions line.
  $("#downloadsLine").hidden = !known;
  $("#versionsLine").hidden = !counts;
  $("#liveNote").hidden = !known;
  $("#live").hidden = !known && !counts;
  say($("#downloads"), known ? text : "");
  say($("#versions"), counts ? String(counts.versions) : "");
  say($("#source"), total.state === "live" ? "Counted by GitHub, read by our live statistics" : "Counted by GitHub");
  // The live answer's time is when the services were last looked at, not when this count was read, so it is not shown here.
  say($("#counted"), !known || total.state === "live" ? "" : !total.at || total.at < 0 ? ", date not known" : ` on ${dayOf(total.at)}`);
}
function showPulse() {
  showDownloads();
  if (!pulse && !pulseFailed) return;
  const at = stampOf(pulse?.at),
    usable = isLive(),
    age = Date.now() - at,
    total = downloadTotal();
  for (const item of all("#pulse [data-number]")) {
    const name = item.dataset.number,
      value = usable ? pulse.numbers[name] : null;
    if (name === "downloads") continue;
    // Left out of the answer means switched off; null means not known just now.
    item.hidden = usable && !(name in pulse.numbers);
    item.querySelector("dd").textContent =
      typeof value === "number" && Number.isFinite(value) && value >= 0 ? value.toLocaleString("en") : typeof value === "string" && value ? value.slice(0, 40) : "—";
  }
  const state = healthOf(usable ? [pulse.website, pulse.services] : [undefined]);
  $("#health").dataset.state = state;
  $("#health span").textContent = WORDS[state];
  let note = !usable
    ? "The live numbers are not available right now." + (at ? ` The last answer, from ${timeOf(at)}, is too old to show.` : "")
    : pulseFailed || age > 3 * 60 * 1000 ? `These numbers are from ${timeOf(at)}.` : `Last updated ${timeOf(at)}.`;
  if (total.state === "counts") note += ` Total downloads are GitHub's count${total.at > 0 ? " from " + dayOf(total.at) : ""}.`;
  else if (total.state === "unknown" || total.state === "stale") note += " Total downloads are not known right now.";
  say($("#pulseNote"), note);
}
async function countNow() {
  if (isCounting || document.hidden) return;
  isCounting = true;
  try {
    const response = await fetch(STATS, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw Error("stats: " + response.status);
    const now = await response.json();
    if (!now?.numbers || typeof now.numbers !== "object" || Array.isArray(now.numbers)) throw Error("stats: no numbers");
    // An answer older than the one we have, or without a time, does not replace it.
    if (stampOf(pulse?.at) && stampOf(now.at) < stampOf(pulse.at)) throw Error("stats: older answer");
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

// ---- Is Pro for sale? ----
// The page is written as "not yet". Only a clear yes from our own service changes that; off, an error or an odd answer
// leaves it as written. No link to pay here: buying happens signed in, inside the app.
(async () => {
  try {
    const answer = await fetch("https://ujwtfmkosqjxbylnjayu.supabase.co/functions/v1/prices", { signal: AbortSignal.timeout(12000) });
    const { pro } = answer.ok ? await answer.json() : {};
    if (pro?.onSale !== true || typeof pro.usd !== "number" || !(pro.usd >= 0.5 && pro.usd < 1000)) return;
    say($("#plansTitle"), "Free, and Pro.");
    say($("#proTitle"), "Pro");
    const price = document.createElement("b");
    price.textContent = `$${pro.usd.toFixed(2)}`;
    $("#proPrice").replaceChildren(price, " a month");
    say($("#proNote"), "Buy it only inside UltraRocket, on its Pro page. It renews every month until you cancel, which you can do any time at PayPal.");
  } catch {}
})();

// ---- Snow ----
const snowfall = new Snowfall($(".snowfall"));
let stageCold = 0; // How light the tour's background is right now.
snowfall.quiet = all(".hero h1, .get, .caption h2, .boost h2, .features h2, .download h2, .facts, .intro p, .intro small, .board, .panels, .bars, .bench h2 + p, .boost h2 + p, .hint, .download p, .download small, .caption p, .how li, .people dl, .also, .tier").map((node) => ({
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
  { name: "Home", file: "play", until: 0.18, head: "Just launch your game.", text: "Pick a game here, or let UltraRocket switch on by itself when one starts.", alt: "The Home page with the games side by side and one Boost button" },
  { name: "Games", file: "games", until: 0.39, head: "All your games in one place.", text: "From every store, each with its own settings. The games here are examples.", alt: "The page of a game with its Boost and graphics settings" },
  { name: "Boost", file: "boost", until: 0.52, head: "You decide what steps back.", text: "Apps keep running, just slower. Nothing is frozen unless you ask for it.", alt: "Boost settings with a switch for each change" },
  { name: "Performance", file: "live", until: 0.68, head: "See how hard your PC works.", text: "Live, on its own page or a second screen. These numbers are examples.", alt: "Live graphs of processor, graphics card and memory" },
  { name: "Insights", file: "results", until: 0.84, head: "What caused that stutter?", text: "See which program was busy when your FPS dropped. These numbers are examples.", alt: "Your matches with FPS and stutters, and what held the PC back" },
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
