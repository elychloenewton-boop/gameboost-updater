const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const repo = "https://github.com/elychloenewton-boop/gameboost-updater";
const api =
  "https://api.github.com/repos/elychloenewton-boop/gameboost-updater/releases/latest";
const key = "ultrarocket.public.release.3";
function clean(r) {
  if (
    !/^v?\d[\w.-]{0,40}$/.test(r.tag_name) ||
    r.draft ||
    r.prerelease ||
    !Array.isArray(r.assets)
  )
    throw Error();
  const size = (file) =>
    r.assets.find(
      (a) => a.name === file && Number.isFinite(a.size) && a.size > 0,
    )?.size || 0;
  const lines = String(r.body || "")
    .split(/\*\*Which file/i)[0]
    .split(/\r?\n/)
    .map((v) =>
      v
        .trim()
        .replace(/^[-*+] /, "")
        .replace(/[*_`]/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"),
    )
    .filter((v) => v.length > 12 && !v.startsWith("#"))
    .slice(0, 4)
    .map((v) => v.slice(0, 500));
  return {
    version: r.tag_name,
    full: size("UltraRocket.exe"),
    small: size("UltraRocket-small.exe"),
    lines,
  };
}
// state: "live" straight from GitHub, "waiting" while GitHub is being asked, "offline" when it did not answer.
function display(r, state) {
  const data = r && clean(r),
    offline = state !== "live";
  $("#version").textContent = data
    ? data.version + " is here"
    : "Releases on GitHub";
  $("#release").textContent = data?.version.replace(/^v/, "") || "Latest";
  $("#release").href = data
    ? repo + "/releases/tag/" + data.version
    : repo + "/releases/latest";
  $("#status").textContent =
    state === "live"
      ? "Latest stable release on GitHub"
      : state === "waiting"
        ? "Checking GitHub…"
        : data
          ? "GitHub did not answer. This is the newest version this page knows of."
          : "GitHub did not answer. You can still find every version under “All releases”.";
  $("#changes").replaceChildren(
    ...(data?.lines || []).map((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      return li;
    }),
  );
  for (const [type, file] of [
    ["full", "UltraRocket.exe"],
    ["small", "UltraRocket-small.exe"],
  ]) {
    const bytes = data?.[type],
      missing = data && !bytes && !offline;
    $("#" + type + "Size").textContent = bytes
      ? data.version +
        ", " +
        (bytes / 1e6).toFixed(1) +
        " MB"
      : missing
        ? "Build unavailable in this release"
        : "";
    all("." + (type === "full" ? "full" : "compact")).forEach((a) => {
      a.href = repo + "/releases/latest" + (missing ? "" : "/download/" + file);
      a.querySelector("span").textContent = missing
        ? "View releases"
        : a.classList.contains("primary")
          ? "Download for Windows"
          : file;
    });
  }
}
const parts = (r) => r.tag_name.replace(/^v/, "").split(".").map(Number);
function newerFirst(a, b) {
  const [x, y] = [parts(a), parts(b)];
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || 0;
}
// The versions before the newest one, each folded shut.
function history(older) {
  $("#older").replaceChildren(
    ...(Array.isArray(older) ? older : []).map((v) => {
      const box = document.createElement("details"),
        name = document.createElement("summary");
      name.textContent = "Version " + v.version;
      box.append(
        name,
        ...v.lines.map((t) => {
          const p = document.createElement("p");
          p.textContent = t;
          return p;
        }),
      );
      return box;
    }),
  );
}
// Without GitHub: the newest of what this browser saw last and release.json, which goes online with every version.
async function known() {
  const found = [];
  const add = (r) => {
    clean(r);
    found.push(r);
  };
  try {
    add(JSON.parse(localStorage.getItem(key)));
  } catch {}
  try {
    const response = await fetch("release.json", { cache: "no-cache" });
    if (response.ok) {
      const r = await response.json();
      add(r);
      history(r.older);
    }
  } catch {}
  return found.sort(newerFirst)[0] || null;
}
let fetching = false,
  answered = false,
  lastCheck = 0;
async function refresh() {
  if (fetching || document.hidden) return;
  fetching = true;
  lastCheck = Date.now();
  try {
    const response = await fetch(api, {
      cache: "no-store",
      signal: AbortSignal.timeout(9500),
    });
    if (!response.ok) throw Error();
    const r = await response.json();
    display(r, "live");
    answered = true;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          tag_name: r.tag_name,
          assets: r.assets.map(({ name, size }) => ({ name, size })),
          body: r.body,
        }),
      );
    } catch {}
  } catch {
    const r = await known();
    display(r, "offline");
    answered = true;
  } finally {
    fetching = false;
  }
}
known().then((r) => {
  if (r && !answered) display(r, "waiting");
});
// How often UltraRocket was downloaded. GitHub counts that itself; hidden when it does not answer.
const isApp = (a) => /^(UltraRocket|GameBoost)(-small)?\.exe$/.test(a.name);
const downloadsOf = (r) => r.assets.filter(isApp).reduce((sum, a) => sum + (Number(a.download_count) || 0), 0);
async function count() {
  if (document.hidden) return;
  try {
    const response = await fetch(api.replace("/latest", "?per_page=100"), {
      cache: "no-store",
      signal: AbortSignal.timeout(9500),
    });
    if (!response.ok) throw Error();
    const releases = (await response.json()).filter((r) => !r.draft && !r.prerelease);
    if (!releases.length) return;
    $("#downloads").textContent = releases.reduce((sum, r) => sum + downloadsOf(r), 0).toLocaleString("en");
    const newest = downloadsOf(releases[0]);
    $("#newest").textContent = newest.toLocaleString("en");
    $("#newest").parentElement.hidden = !newest; // Just out: nothing to show yet.
    $("#versions").textContent = releases.length;
    $("#live").hidden = false;
  } catch {}
}
refresh();
count();
setInterval(() => {
  refresh();
  count();
}, 10 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (Date.now() - lastCheck > 60000) {
    refresh();
    count();
  }
});

// ---- Snow ----
const snowfall = new Snowfall($(".snowfall")),
  snowKey = $(".flake");
let stageCold = 0; // How light the tour's background is right now.
snowfall.ledges = all("[data-snow], .key:not(.small), .wasd button").map((panel) => new Ledge(panel));
snowfall.quiet = all(".dock, .board, .panels, .boost h2 + p, .hint, .download p, .download small, .caption p").map((node) => ({
  node,
  keys: [...node.querySelectorAll(".key")],
  light: node.matches(".glass") ? 0.16 : 0.3,
}));
snowfall.grounds = [
  { node: $("#features"), cold: () => 1, over: 32 },
  { node: $("#faq"), cold: () => 1, over: 32 },
  { node: $(".stage"), cold: () => stageCold },
];
snowBank($("#boost"), "#e4eaf1", "#b4c1d1");
snowBank($("#updates"), "#f3f6f9", "#bccad9");
all(".key:not(.small)").forEach((key) => key.addEventListener("click", () => snowfall.knock(key, 110)));
function setSnow(isOn) {
  snowfall.on = isOn;
  document.documentElement.classList.toggle("no-snow", !isOn);
  snowKey.setAttribute("aria-pressed", isOn);
}
let snows = true;
try {
  snows = localStorage.getItem("ultrarocket.snow") !== "off";
} catch {}
setSnow(snows);
snowKey.onclick = () => {
  setSnow((snows = !snows));
  try {
    localStorage.setItem("ultrarocket.snow", snows ? "on" : "off");
  } catch {}
};

// ---- First screen: both lines as wide as each other, whatever font this device has ----
const clamp = (x) => Math.max(0, Math.min(x, 1));
const follow = (v, to, rate) => (Math.abs(v - to) < 0.0001 ? to : v + (to - v) * rate);
const hero = $(".hero"),
  title = $(".hero h1"),
  dock = $(".dock"),
  narrow = matchMedia("(max-width: 900px)");
function fitTitle() {
  const lines = all(".line span"),
    room = narrow.matches ? hero.offsetHeight * 0.3 : hero.offsetHeight - dock.offsetHeight - 210;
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
    unit = narrow.matches ? Math.min(w * 0.23, h * 0.125) : Math.min(h * 0.285, w * 0.17),
    away = -arriving * h * 1.35 + gone ** 1.7 * h * 1.5,
    x = (narrow.matches ? 0.53 : 0.745) * w,
    y = (narrow.matches ? 0.5 : 0.41) * h;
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
const shots = all(".shots img"),
  viewer = $("#viewer"),
  controls = all("#viewer button"),
  steps = $(".steps");
const screens = [
  ["Play", "Just launch your game.", "Pick a game here, or let UltraRocket switch on by itself when one starts."],
  ["Tune", "Pick a graphics preset.", "See every change next to your own settings before you apply it."],
  ["Settings", "Keep background apps in check.", "They keep running, just slower. Nothing is frozen unless you ask for it."],
  ["Results", "What caused that stutter?", "See which programs were busy when your frame rate dropped. These numbers are an example."],
];
// How far along the tour each page is best seen.
const stops = [0, 0.345, 0.665, 1];
let section = -1,
  zoomIndex = 0;
screens.forEach(([name], i) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => (calmly.matches ? show((section = i)) : scrollTo({ top: origin + span * stops[i] }));
  steps.append(button);
});
function show(i) {
  shots.forEach((img, k) => img.classList.toggle("current", k === i));
  [...steps.children].forEach((button, k) => button.toggleAttribute("aria-current", k === i));
  $(".shots").setAttribute("aria-label", "Enlarge " + screens[i][0] + " screenshot");
  $(".caption h2").textContent = screens[i][1];
  $(".caption p").textContent = screens[i][2];
}
function zoom(i) {
  zoomIndex = (i + shots.length) % shots.length;
  const source = shots[zoomIndex],
    image = viewer.querySelector("img");
  image.src = source.src;
  image.alt = source.alt;
  viewer.querySelector("span").textContent = screens[zoomIndex][0] + " · " + (zoomIndex + 1) + " / " + shots.length;
}
$(".shots").onclick = () => {
  zoom(Math.max(section, 0));
  viewer.showModal();
};
controls[0].onclick = () => zoom(zoomIndex - 1);
controls[1].onclick = () => zoom(zoomIndex + 1);
controls[2].onclick = () => viewer.close();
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
    const next = p < 0.18 ? 0 : p < 0.505 ? 1 : p < 0.83 ? 2 : 3;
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
    const gap = Math.min(Math.abs(0.18 - p), Math.abs(0.505 - p), Math.abs(0.83 - p)),
      showText = curve(0.004, 0.06, gap);
    caption.style.opacity = showText;
    caption.style.transform = `translateY(${(1 - showText) * 10}px)`;
  }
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
  if (e.pointerType !== "mouse" || calmly.matches || scrollY > origin + span + h) return;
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
[[62, 74], [66, 73], [58, 71], [64, 76], [61, 70], [65, 78], [60, 72], [63, 75]].forEach((pair, i) => {
  const group = document.createElement("span");
  pair.forEach((fps, k) => {
    const bar = document.createElement("i");
    bar.style.setProperty("--fps", fps);
    bar.style.setProperty("--n", i + k * 0.5);
    group.append(bar);
  });
  $(".bars").append(group);
});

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
const links = all('.bar nav a[href^="#"]'),
  places = links.map((link) => $(link.getAttribute("href")));
const here = new IntersectionObserver(
  (entries) => entries.forEach((e) => links[places.indexOf(e.target)].toggleAttribute("aria-current", e.isIntersecting)),
  { rootMargin: "-45% 0px -54% 0px" },
);
places.forEach((place) => here.observe(place));

// ---- The price in the visitor's own money ----
// The clock of the device says best where someone is: many people outside the USA have their browser in US English.
const zones = {
  AUD: /^Australia\//,
  BRL: /^America\/(Sao_Paulo|Bahia|Fortaleza|Recife|Manaus|Belem|Cuiaba|Campo_Grande|Porto_Velho|Maceio|Araguaina)$/,
  CAD: /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Moncton|Montreal|Whitehorse|Yellowknife)$/,
  CHF: /^Europe\/(Zurich|Vaduz)$/,
  CNY: /^Asia\/(Shanghai|Chongqing|Urumqi)$/,
  CZK: /^Europe\/Prague$/,
  DKK: /^Europe\/Copenhagen$/,
  GBP: /^Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)$/,
  HKD: /^Asia\/Hong_Kong$/,
  HUF: /^Europe\/Budapest$/,
  IDR: /^Asia\/(Jakarta|Makassar|Jayapura|Pontianak)$/,
  ILS: /^Asia\/(Jerusalem|Tel_Aviv)$/,
  INR: /^Asia\/(Kolkata|Calcutta)$/,
  ISK: /^Atlantic\/Reykjavik$/,
  JPY: /^Asia\/Tokyo$/,
  KRW: /^Asia\/Seoul$/,
  MXN: /^America\/(Mexico_City|Monterrey|Merida|Tijuana|Cancun|Chihuahua|Hermosillo|Mazatlan)$/,
  MYR: /^Asia\/(Kuala_Lumpur|Kuching)$/,
  NOK: /^Europe\/Oslo$/,
  NZD: /^Pacific\/(Auckland|Chatham)$/,
  PHP: /^Asia\/Manila$/,
  PLN: /^Europe\/Warsaw$/,
  RON: /^Europe\/Bucharest$/,
  SEK: /^Europe\/Stockholm$/,
  SGD: /^Asia\/Singapore$/,
  THB: /^Asia\/Bangkok$/,
  TRY: /^(Europe|Asia)\/Istanbul$/,
  ZAR: /^Africa\/Johannesburg$/,
  EUR: /^Europe\/(Amsterdam|Andorra|Athens|Berlin|Bratislava|Brussels|Busingen|Dublin|Helsinki|Lisbon|Ljubljana|Luxembourg|Madrid|Malta|Mariehamn|Monaco|Paris|Podgorica|Riga|Rome|San_Marino|Sofia|Tallinn|Vatican|Vienna|Vilnius|Zagreb)$|^Asia\/(Nicosia|Famagusta)$|^Atlantic\/(Canary|Madeira|Azores)$|^Africa\/Ceuta$/,
};
const currencyOf = (zone) => Object.keys(zones).find((code) => zones[code].test(zone)) ?? "USD";
async function showLocalPrice(zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "") {
  const currency = currencyOf(zone);
  if (currency === "USD") return;
  try {
    const answer = await fetch("https://ujwtfmkosqjxbylnjayu.supabase.co/functions/v1/prices");
    const { pro, rates } = await answer.json();
    if (!(rates[currency] > 0)) return;
    const money = new Intl.NumberFormat(navigator.language, { style: "currency", currency, currencyDisplay: "narrowSymbol" });
    $("#local-price").textContent = `, about ${money.format(pro.usd * rates[currency])} ${currency}`;
  } catch {
    // The price in dollars is already there.
  }
}
showLocalPrice();
