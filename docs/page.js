// What every page needs: the menu, the switches for movement and season, and the search in the list of games.
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const remember = {
  get(name) {
    try {
      return localStorage.getItem("ultrarocket." + name);
    } catch {
      return null;
    }
  },
  set(name, value) {
    try {
      localStorage.setItem("ultrarocket." + name, value);
    } catch {}
  },
};

// ---- Movement: automatic, full, reduced or off. Windows asking for less motion always counts ----
// "calmly.matches" says that everything stands still, "calmly.isLess" that there is less of everything.
const asked = matchMedia("(prefers-reduced-motion: reduce)"),
  calmly = new EventTarget();
// What we set for everyone ourselves. It only counts where a visitor has not chosen: see "News from us" below.
let desk = { season: "auto", moves: "auto" };
// "on" is what older versions of this page kept.
let moves = ["full", "reduced", "off"].find((one) => one === remember.get("moves")) ?? "auto",
  isStruggling = (navigator.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4 || !!navigator.connection?.saveData;
Object.defineProperties(calmly, {
  wish: { get: () => moves },
  matches: { get: () => asked.matches || moves === "off" || (moves === "auto" && desk.moves === "off") },
  isLess: { get: () => !calmly.matches && (moves === "reduced" || (moves === "auto" && (isStruggling || desk.moves === "reduced"))) },
});
// This device cannot keep up.
calmly.tooMuch = () => {
  isStruggling = true;
  showCalm();
};
function showCalm() {
  document.documentElement.classList.toggle("still", calmly.matches);
  document.documentElement.classList.toggle("less", calmly.isLess);
  calmly.dispatchEvent(new Event("change"));
}
asked.addEventListener("change", showCalm);

// ---- Seasons ----
// Month and day, first and last included. The first one that fits counts, and outside these days there is none.
// "after" counts days from the newest release instead. Its pictures are drawn in scene.js.
const SEASONS = [
  { id: "birthday", name: "Our birthday", from: [12, 24], to: [12, 24], since: 2027 }, // The first version is from 24 December 2026.
  { id: "newyear", name: "New Year", from: [12, 30], to: [1, 3] },
  { id: "winter", name: "Winter", from: [12, 1], to: [1, 10] },
  { id: "halloween", name: "Halloween", from: [10, 24], to: [11, 1] },
  { id: "release", name: "New version", after: 2 },
];
function seasonOn(date, released) {
  const day = (date.getMonth() + 1) * 100 + date.getDate();
  return SEASONS.find(({ from, to, after, since }) => {
    if (date.getFullYear() < since) return false;
    if (after) return released && date - released >= 0 && date - released < after * 864e5;
    const [first, last] = [from[0] * 100 + from[1], to[0] * 100 + to[1]];
    return first <= last ? day >= first && day <= last : day >= first || day <= last;
  })?.id ?? "none";
}
let wish = remember.get("season") ?? (remember.get("snow") === "off" ? "none" : "auto");
const seasonNow = () => (wish !== "auto" ? wish : desk.season !== "auto" ? desk.season : seasonOn(new Date(), new Date($("#heroDate")?.dateTime ?? NaN)));

// ---- The little window with both ----
const look = $("#look");
for (const { id, name } of SEASONS) {
  const label = document.createElement("label"),
    dot = document.createElement("input");
  Object.assign(dot, { type: "radio", name: "season", value: id });
  label.append(dot, " " + name);
  look.querySelector(".seasons").append(label);
}
look.elements.moves.value = moves;
look.querySelector(".asked").hidden = !asked.matches;
look.elements.season.value = wish;
if (!look.elements.season.value) look.elements.season.value = wish = "auto";
look.addEventListener("submit", (e) => e.preventDefault());
look.addEventListener("change", (e) => {
  if (e.target.name === "moves") {
    moves = e.target.value;
    remember.set("moves", moves);
    showCalm();
  } else {
    wish = e.target.value;
    remember.set("season", wish);
    dispatchEvent(new Event("season"));
  }
});
// Only the main page has a season to show.
look.querySelector(".seasons").hidden = !$(".snowfall");
showCalm();

// ---- News from us, and the animations we set for everyone ----
// Asked for when the page stands, at most every five minutes. Without an answer the page is as it always was.
const SERVICE = "https://ujwtfmkosqjxbylnjayu.supabase.co/functions/v1/status";
async function hearDesk() {
  let said = null;
  try {
    said = JSON.parse(sessionStorage.getItem("ultrarocket.desk"));
  } catch {}
  if (!said || !(Date.now() - said.at < 300_000)) {
    try {
      const answer = await fetch(SERVICE, { signal: AbortSignal.timeout(12000) });
      if (!answer.ok) return;
      const now = await answer.json();
      said = { at: Date.now(), look: now.look, news: now.announcements };
      sessionStorage.setItem("ultrarocket.desk", JSON.stringify(said));
    } catch {
      if (!said) return;
    }
  }
  const { season, moves: pace } = said.look ?? {},
    next = { season: season === "none" || SEASONS.some((one) => one.id === season) ? season : "auto", moves: ["reduced", "off"].includes(pace) ? pace : "auto" };
  if (next.season !== desk.season || next.moves !== desk.moves) {
    desk = next;
    showCalm();
    dispatchEvent(new Event("season"));
  }
  showNews(Array.isArray(said.news) ? said.news : []);
}
function showNews(news) {
  const seen = (remember.get("news") ?? "").split(","),
    one = news.find((each) => typeof each?.id === "string" && !seen.includes(each.id));
  $("#news-card")?.remove();
  if (!one) return;
  const card = Object.assign(document.createElement("aside"), { id: "news-card", className: "glass" }),
    close = Object.assign(document.createElement("button"), { type: "button", className: "key small quiet", textContent: "Got it" });
  card.setAttribute("aria-label", "News from UltraRocket");
  card.append(Object.assign(document.createElement("b"), { textContent: one.title }), Object.assign(document.createElement("p"), { textContent: one.words }), close);
  close.addEventListener("click", () => {
    remember.set("news", [one.id, ...seen].slice(0, 20).join(","));
    showNews(news);
  });
  document.body.append(card);
}
addEventListener("load", () => setTimeout(hearDesk, 1200));

// ---- Menu: closes once you have chosen ----
const menu = $("#menu");
menu.addEventListener("click", (e) => {
  if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover();
});

// ---- Where you are, in the menu. The main page marks its parts itself, in app.js ----
const markNow = (link, isHere, how = "true") => (isHere ? link.setAttribute("aria-current", how) : link.removeAttribute("aria-current"));
if (!$("#tour")) {
  const here = location.pathname.split("/").pop().replace(/\.html$/, ""),
    part = { benchmarks: "benchmarks", method: "benchmarks", changelog: "updates", roadmap: "updates", support: "support", "getting-started": "support" }[here];
  for (const link of all(".bar nav a")) {
    const to = link.getAttribute("href");
    if (to === here + ".html") markNow(link, true, "page");
    else if ((part && to === "./#" + part) || (here === "games" && to === "./#games")) markNow(link, true);
  }
}

// The small moving pictures rest while nobody can see them.
const unseen = new IntersectionObserver((entries) => entries.forEach((e) => e.target.classList.toggle("resting", !e.isIntersecting)));
all(".mini, .draw").forEach((one) => unseen.observe(one));

// ---- Games: search and kinds ----
const find = $("#find");
if (find) {
  const list = all(".games > li"),
    kinds = all(".finder .chips button");
  let kind = "";
  const plain = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const showGames = () => {
    const words = plain(find.value).split(" ").filter(Boolean);
    let count = 0;
    for (const item of list) {
      const name = plain(item.querySelector("h3").textContent + " " + (item.dataset.words ?? "")),
        fits = (!kind || item.dataset.kinds.split(" ").includes(kind)) && words.every((word) => name.includes(word));
      const isAny = "any" in item.dataset;
      if (fits && !isAny) count++;
      item.hidden = isAny ? !!kind && !item.dataset.kinds.includes(kind) : !fits;
    }
    $("#found").textContent = words.length
      ? count
        ? `${count} ${count === 1 ? "game" : "games"} with that name`
        : "Not on this list, but it works like any other game."
      : "";
  };
  find.addEventListener("input", showGames);
  for (const button of kinds)
    button.addEventListener("click", () => {
      kind = button.dataset.kind;
      kinds.forEach((one) => one.setAttribute("aria-pressed", one === button));
      showGames();
    });
}

// ---- Guides and support: search ----
const ask = $("#ask");
if (ask) {
  const topics = all("[data-topic]"),
    wordsOf = (text) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim(),
    texts = topics.map((topic) => wordsOf(topic.textContent + " " + topic.dataset.topic));
  ask.addEventListener("input", () => {
    const words = wordsOf(ask.value).split(" ").filter(Boolean);
    let count = 0;
    topics.forEach((topic, i) => {
      topic.hidden = !words.every((word) => texts[i].includes(word));
      if (!topic.hidden) count++;
    });
    $("#answers").textContent = !words.length ? "" : count ? `${count} ${count === 1 ? "answer" : "answers"}` : "Nothing found. Ask us in Discord, a person answers there.";
  });
}

// ---- The link for the PC, shared or copied ----
for (const send of all("#send, .send")) {
  send.addEventListener("click", async () => {
    const url = send.dataset.link,
      sent = (words) => ((send.closest(".elsewhere-note")?.querySelector(".sent") ?? $("#sent")).textContent = words);
    try {
      if (navigator.share) return await navigator.share({ title: "UltraRocket", url });
      await navigator.clipboard.writeText(url);
      sent("Copied. Paste it in a message to yourself.");
    } catch (error) {
      // Closing the share window is not a mistake.
      if (error.name !== "AbortError") sent("Copy this address: " + url);
    }
  });
}

// A phone, a Mac or anything else that is not Windows is told so, and offered the link instead.
const system = navigator.userAgentData?.platform || navigator.userAgent;
document.documentElement.classList.toggle("elsewhere", !/^Windows$|Windows NT/.test(system));

// ---- On your phone: how steady the connection is. Twenty small questions to our own website, nothing is kept ----
const test = $("#test");
test?.addEventListener("click", async () => {
  const say = (words) => ($("#result").textContent = words),
    times = [];
  let lost = 0;
  test.disabled = true;
  // The first one also sets up the connection, so it does not count.
  for (let i = 0; i <= 20; i++) {
    if (i) say(`Testing, ${i} of 20`);
    const start = performance.now();
    try {
      const answer = await fetch("phone.webmanifest?" + Date.now() + i, { cache: "no-store", signal: AbortSignal.timeout(3000) });
      if (!answer.ok) throw Error("test: " + answer.status);
      await answer.text();
      if (i) times.push(performance.now() - start);
    } catch {
      if (i) lost++;
    }
    await new Promise((done) => setTimeout(done, 200));
  }
  test.disabled = false;
  if (times.length < 2) return say("No answer. Check that you are online and try again.");
  const delay = Math.round([...times].sort((a, b) => a - b)[times.length >> 1]),
    // How much one answer differs from the one before it.
    swing = Math.round(times.slice(1).reduce((sum, time, i) => sum + Math.abs(time - times[i]), 0) / (times.length - 1)),
    verdict = lost
      ? "Some answers never came. Move closer to the router, or try another network."
      : swing > 30
        ? "The delay jumps around. Move closer to the router, use 5 GHz Wi-Fi, or stop downloads on your network."
        : delay > 150
          ? "Steady, but slow to answer. Try another network and compare."
          : "Looks steady.";
  say(`Delay ${delay} ms, changes by ${swing} ms, ${lost} of 20 lost. ${verdict}`);
});

// ---- Status: only what was really looked at ----
const service = $("#service");
if (service) {
  const again = $("#again"),
    row = (id) => service.querySelector(`[data-part="${id}"]`);
  const say = (id, state, text) => {
    row(id).dataset.state = state;
    row(id).querySelector("b").textContent = text;
  };
  const words = (tag, text) => Object.assign(document.createElement(tag), { textContent: String(text ?? "").slice(0, 600) });
  const timeOf = (text) => {
    const at = new Date(text ?? NaN);
    return isNaN(at) ? "" : at.toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  };
  const list = (where, items, none) => $(where).replaceChildren(...(items.length ? items.flatMap(([title, more, when]) => [words("h3", title), words("p", more), words("small", when)]) : [words("p", none)]));
  const lookNow = async () => {
    again.disabled = true;
    try {
      const answer = await fetch("https://ujwtfmkosqjxbylnjayu.supabase.co/functions/v1/status", { signal: AbortSignal.timeout(12000) });
      if (!answer.ok) throw Error("status: " + answer.status);
      const now = await answer.json(),
        age = Date.now() - Date.parse(now.at);
      // An old answer says nothing about now.
      if (!Array.isArray(now.services) || !(age < 10 * 60 * 1000)) throw Error("status: no use");
      for (const id of ["website", "updates", "signin"]) {
        const found = now.services.find((one) => one?.id === id);
        if (typeof found?.ok === "boolean") say(id, found.ok ? "good" : "bad", found.ok ? "Works" : "Does not answer");
        else say(id, "unknown", "Unknown");
      }
      say("backend", "good", "Works");
      const problems = Array.isArray(now.incidents) ? now.incidents : null,
        planned = Array.isArray(now.maintenance) ? now.maintenance : [];
      list("#incidents", (problems ?? []).map((one) => [one.title, one.words, one.since ? "Since " + timeOf(one.since) : ""]), problems ? "No problem is being worked on right now." : "Unknown.");
      list("#planned", planned.map((one) => ["Maintenance", one.words, [timeOf(one.from), timeOf(one.to)].filter(Boolean).join(" to ")]), "Nothing is planned.");
      $("#checked").textContent = "Last checked: " + timeOf(now.at) + ", your time.";
    } catch {
      for (const id of ["website", "updates", "signin", "backend"]) say(id, "unknown", "Unknown");
      for (const where of ["#incidents", "#planned"]) list(where, [], "Unknown.");
      $("#checked").textContent = "We could not check just now, so this page does not guess. It can be your connection or our service.";
    }
    // Our side looks once a minute at most, so asking sooner brings nothing new.
    setTimeout(() => (again.disabled = false), 15000);
  };
  again.addEventListener("click", lookNow);
  lookNow();
}
