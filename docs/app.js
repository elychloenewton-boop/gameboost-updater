const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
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
  if (data?.full)
    $(".primary").dataset.hint =
      data.version +
      " · " +
      (data.full / 1e6).toFixed(1) +
      " MB · Standalone";
  else delete $(".primary").dataset.hint;
  $("#release").textContent = data?.version || "Latest release";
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
          : "GitHub did not answer. The button below shows all releases.";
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
        " · " +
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
    if (response.ok) add(await response.json());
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
refresh();
setInterval(refresh, 10 * 60 * 1000);
document.addEventListener("visibilitychange", () => {
  if (Date.now() - lastCheck > 60000) refresh();
});

const shots = all(".shots img"),
  viewer = $("#viewer"),
  controls = all("#viewer button");
const screens = [
  [
    "Play",
    "Just launch your game.",
    "Choose a game and turn on Auto Boost to start boosting whenever you play.",
  ],
  [
    "Tune",
    "Pick a graphics preset.",
    "Compare each change with your current settings before you apply it.",
  ],
  [
    "Settings",
    "Keep background apps in check.",
    "Choose which apps should slow down while you play.",
  ],
  [
    "Results",
    "What caused that stutter?",
    "See which apps were busy when your frame rate dropped. These results are an example.",
  ],
];
let section = -1,
  zoomIndex = 0;
function show(i) {
  shots.forEach((img, k) => img.classList.toggle("current", k === i));
  $(".shots").setAttribute(
    "aria-label",
    "Enlarge " + screens[i][0] + " screenshot",
  );
  $(".caption h2").textContent = screens[i][1];
  $(".caption p").textContent = screens[i][2];
}
function zoom(i) {
  zoomIndex = (i + shots.length) % shots.length;
  const source = shots[zoomIndex],
    image = viewer.querySelector("img");
  image.src = source.src;
  image.alt = source.alt;
  viewer.querySelector("span").textContent =
    screens[zoomIndex][0] + " · " + (zoomIndex + 1) + " / " + shots.length;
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
$(".keyboard").innerHTML = keyRows
  .map(
    (row, k) =>
      "<div>" +
      row
        .split(" ")
        .map(
          (key) =>
            '<i style="flex:' +
            (key === "_"
              ? 6
              : key.length > 2 && k > 0
                ? k > 2
                  ? 2.25
                  : 1.5
                : 1) +
            '">' +
            (key === "_" ? "" : key) +
            "</i>",
        )
        .join("") +
      "</div>",
  )
  .join("");
const clamp = (x) => Math.max(0, Math.min(x, 1));
function curve(a, b, p) {
  const x = clamp((p - a) / (b - a));
  return x * x * (3 - 2 * x);
}
function color(a, b, t) {
  return (
    "rgb(" + a.map((n, i) => Math.round(n + (b[i] - n) * t)).join(",") + ")"
  );
}
const stage = $(".stage"),
  story = $(".story"),
  scene = $(".scene"),
  lid = $(".lid"),
  machine = $(".computer"),
  header = $("header"),
  shadow = $(".shadow"),
  caption = $(".caption"),
  decor = $(".decor"),
  caps = all(".cap"),
  hero = $(".hero"),
  darkSections = [$(".updates"), $("#download")];
const light = [247, 247, 248],
  dark = [17, 18, 22],
  sky = [216, 226, 245];
let frame = 0,
  lastTime = 0,
  layout = true,
  h = 1,
  span = 1,
  origin = 0,
  heroHeight = 1,
  lastP = 0,
  mouseX = 0,
  mouseY = 0,
  x = 0,
  y = 0,
  areas = [],
  first = true;
const follow = (v, to, rate) =>
  Math.abs(v - to) < 0.0001 ? to : v + (to - v) * rate;
const smooth = (a, b, t) => {
  let k = clamp((t - a) / (b - a));
  return k * k * k * (10 - 15 * k + 6 * k * k);
};
function render(time) {
  frame = 0;
  const scroll = window.scrollY,
    calm = reduced.matches;
  if (layout) {
    h = stage.offsetHeight;
    span = Math.max(1, story.offsetHeight - h);
    origin = story.getBoundingClientRect().top + scroll;
    heroHeight = hero.offsetHeight;
    areas = darkSections.map((el) => {
      const r = el.getBoundingClientRect();
      return [scroll + r.top - 35, scroll + r.bottom - 35];
    });
    layout = false;
  }
  const dt = Math.min(46, Math.max(1, time - lastTime || 16));
  lastTime = time;
  const lead = Math.max(0, heroHeight - origin);
  const target = calm ? 0 : clamp((scroll - origin - lead) / (span - lead));
  // Smooth only the illustration. Native scrolling, links and keyboard navigation stay immediate.
  const p =
    first || calm || scroll > origin + span + h
      ? target
      : follow(lastP, target, 1 - Math.exp(-dt / 88));
  first = false;
  lastP = p;
  const rate = 1 - Math.exp(-dt / 145);
  x = calm ? 0 : follow(x, mouseX, rate);
  y = calm ? 0 : follow(y, mouseY, rate);
  const a = curve(0.025, 0.335, p),
    b = smooth(0.365, 0.645, p),
    c = smooth(0.685, 0.975, p);
  const next = p < 0.18 ? 0 : p < 0.505 ? 1 : p < 0.83 ? 2 : 3;
  if (section !== next) {
    section = next;
    show(next);
  }
  const shade = smooth(0.125, 0.235, p),
    day = smooth(0.45, 0.56, p);
  stage.style.backgroundColor =
    p < 0.35
      ? color(light, dark, shade)
      : p < 0.66
        ? color(dark, sky, day)
        : color(sky, light, c);
  const night = shade > 0.5 && day < 0.5;
  stage.classList.toggle("darktext", night);
  header.classList.toggle(
    "scrolled",
    scroll > 78 && (scroll < origin + lead || scroll > origin + span),
  );
  header.classList.toggle(
    "night",
    areas.some(([start, end]) => scroll > start && scroll < end) ||
      (scroll >= origin && night),
  );
  const settle = calm ? 1 : curve(-0.64, 0, (scroll - origin) / h);
  const arc = Math.sin(Math.PI * a);
  const pitch = -6 - 5 * arc - 4 * b + 4 * c + y * 0.85;
  const yaw = 346 * a + 29 * b - 15 * c + x * 2.1;
  const scale =
    1 -
    0.13 * settle -
    0.17 * arc -
    0.075 * (a - c) -
    0.06 * Math.sin(Math.PI * b);
  const lift = calm ? 0 : curve(0, 0.88, scroll / heroHeight);
  machine.style.transform =
    "translate3d(0," +
    -settle * h * 0.035 +
    "px,0) scale(" +
    scale +
    ") rotateX(" +
    pitch +
    "deg) rotateY(" +
    yaw +
    "deg)";
  lid.style.transform =
    "rotateX(" + (-5 + 6 * a - 5 * b + Math.sin(Math.PI * c) * 31) + "deg)";
  shadow.style.transform =
    "scale(" + (scale - 0.13 * arc) + ") translateY(" + -60 * settle + "%)";
  shadow.style.opacity = 0.62 - 0.36 * arc;
  const gap = Math.min(
    Math.abs(0.18 - p),
    Math.abs(0.505 - p),
    Math.abs(0.83 - p),
  );
  const showText = curve(0.004, 0.06, gap);
  caption.style.opacity = showText;
  caption.style.transform = "translateY(" + (1 - showText) * 10 + "px)";
  if (scroll < heroHeight * 1.6) {
    decor.style.opacity = 1 - curve(0.24, 0.95, lift);
    caps.forEach((cap, i) => {
      const gain = [1, 0.47, 0.72, 1.15, 0.39, 0.84, 0.32, 0.53][i];
      const dir = i % 2 ? -1 : 1;
      cap.style.transform =
        "translate3d(" +
        (x * gain * 17 + dir * lift * gain * 60) +
        "px," +
        (y * gain * 14 - lift * gain * 115) +
        "px,0) rotate(" +
        dir * lift * gain * 25 +
        "deg)";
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
[hero, story, document.body, $(".updates"), $(".faq")].forEach((node) =>
  resize.observe(node),
);
addEventListener("resize", measure);
addEventListener("scroll", queue, { passive: true });
addEventListener("pointermove", (e) => {
  if (
    e.pointerType !== "mouse" ||
    reduced.matches ||
    scrollY > origin + span + h
  )
    return;
  mouseX = (e.clientX / innerWidth) * 2 - 1;
  mouseY = (e.clientY / innerHeight) * 2 - 1;
  queue();
});
document.addEventListener("pointerleave", () => {
  mouseX = mouseY = 0;
  queue();
});
reduced.addEventListener("change", measure);
queue();
const features = [
  [
    "Automatic Boost",
    "Choose “Make it an app” in Settings → App to start with Windows. UltraRocket can then detect games in the background.",
    "#95baff",
    "100% 0",
  ],
  [
    "Memory control",
    "Check your RAM use before a match and close what you don’t need. Apps with unsaved work ask you to save first.",
    "#c7b0ff",
    "100% 100%",
  ],
  [
    "Performance tests",
    "Run a one-minute CPU test or compare short stretches of your own game with Boost on and off.",
    "#92adff",
    "0 100%",
  ],
  [
    "Game detection",
    "UltraRocket recognizes full-screen games. If it picks up the wrong app, choose “Not a game”.",
    "#b5b3ff",
    "0 0",
  ],
];
let center = 0;
const gallery = $(".gallery"),
  carousel = $(".carousel");
features.forEach(([title, copy, tint, pos], index) => {
  const card = document.createElement("button");
  card.className = "card";
  card.style.setProperty("--tint", tint);
  card.style.setProperty("--pos", pos);
  card.innerHTML =
    '<span class="inner"><span class="face"><small>0' +
    (index + 1) +
    ' / 04</small><i class="art cap' +
    index +
    '"></i><strong>' +
    title +
    '</strong><u aria-hidden="true">↻</u></span><span class="face reverse"><strong>' +
    title +
    "</strong><em>" +
    copy +
    '</em><u aria-hidden="true">↻</u></span></span>';
  card.onclick = () => {
    if (index !== center) focusCard(index);
    else {
      card.classList.toggle("flip");
      card.setAttribute("aria-pressed", card.classList.contains("flip"));
    }
  };
  $(".cards").append(card);
  const dot = document.createElement("button");
  dot.setAttribute("aria-label", title);
  dot.onclick = () => focusCard(index);
  $(".dots").append(dot);
});
const slides = all(".card"),
  dots = all(".dots button");
let locationX = 0,
  goal = 0,
  drag = null,
  gliding = 0,
  prev = 0,
  ignoreClick = false;
function paintCards() {
  slides.forEach((card, i) => {
    const d = ((((i - locationX + 2) % 4) + 4) % 4) - 2,
      dist = Math.abs(d);
    // Swap the far cards only after they have left the visible stack.
    card.style.transform =
      "translateX(-50%) translateX(" +
      d * 99 +
      "%) translateZ(" +
      -108 * dist +
      "px) rotateY(" +
      -22 * d +
      "deg) rotateZ(" +
      d * 1.5 +
      "deg)";
    card.style.opacity = 1 - curve(1.15, 1.82, dist);
    card.style.pointerEvents = dist > 1.48 ? "none" : "auto";
  });
}
function glide(time) {
  gliding = 0;
  const dt = Math.max(1, Math.min(40, time - prev || 16));
  prev = time;
  locationX = follow(locationX, goal, 1 - Math.exp(-dt / 94));
  paintCards();
  if (locationX !== goal) gliding = requestAnimationFrame(glide);
}
function focusCard(n) {
  center = ((n % 4) + 4) % 4;
  const nearest = center + 4 * Math.round((locationX - center) / 4);
  goal = nearest;
  gallery.style.setProperty("--wash", features[center][2]);
  slides.forEach((el, i) => {
    el.tabIndex = i === center ? 0 : -1;
    el.classList.remove("flip");
    el.setAttribute("aria-pressed", "false");
    el.querySelector(".reverse").setAttribute("aria-hidden", "true");
    el.setAttribute("aria-label", features[i][0] + ". " + features[i][1]);
    dots[i].classList.toggle("active", i === center);
  });
  if (reduced.matches || goal === locationX) {
    locationX = goal;
    paintCards();
  } else if (!gliding) gliding = requestAnimationFrame(glide);
}
focusCard(0);
$(".controls>button:first-child").onclick = () => focusCard(center - 1);
$(".controls>button:last-child").onclick = () => focusCard(center + 1);
carousel.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  cancelAnimationFrame(gliding);
  gliding = 0;
  ignoreClick = false;
  drag = {
    id: e.pointerId,
    x: e.clientX,
    t: e.timeStamp,
    offset: locationX,
    width: slides[0].offsetWidth,
  };
};
carousel.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) < 6 && !ignoreClick) return;
  ignoreClick = true;
  carousel.setPointerCapture(e.pointerId);
  locationX = drag.offset - dx / drag.width;
  paintCards();
};
function land(e) {
  if (drag?.id !== e.pointerId) return;
  const dx = e.clientX - drag.x;
  const speed = dx / Math.max(45, e.timeStamp - drag.t);
  const dest = Math.round(
    locationX - Math.max(-0.6, Math.min(0.6, speed * 0.32)),
  );
  drag = null;
  if (ignoreClick) focusCard(e.type === "pointercancel" ? center : dest);
  else if (locationX !== goal) focusCard(center);
}
window.addEventListener("pointerup", land);
window.addEventListener("pointercancel", land);
carousel.addEventListener(
  "click",
  (e) => {
    if (ignoreClick && e.detail) {
      e.stopPropagation();
      ignoreClick = false;
    }
  },
  true,
);
gallery.onkeydown = (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    focusCard(center + (e.key === "ArrowRight" ? 1 : -1));
    all(".card")[center].focus({ preventScroll: true });
  }
};
const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.remove("waiting");
        reveal.unobserve(e.target);
      }
    }),
  { threshold: 0.06 },
);
all(".reveal").forEach((el) => {
  el.classList.add("waiting");
  reveal.observe(el);
});
