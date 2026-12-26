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

// ---- Movement: off when Windows asks for it, or with the switch here ----
const asked = matchMedia("(prefers-reduced-motion: reduce)"),
  calmly = new EventTarget();
let isStill = remember.get("moves") === "off";
Object.defineProperty(calmly, "matches", { get: () => asked.matches || isStill });
function showCalm() {
  document.documentElement.classList.toggle("still", calmly.matches);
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
const seasonNow = () => (wish === "auto" ? seasonOn(new Date(), new Date($("#heroDate")?.dateTime ?? NaN)) : wish);

// ---- The little window with both ----
const look = $("#look");
for (const { id, name } of SEASONS) {
  const label = document.createElement("label"),
    dot = document.createElement("input");
  Object.assign(dot, { type: "radio", name: "season", value: id });
  label.append(dot, " " + name);
  look.querySelector("fieldset").append(label);
}
look.elements.moves.checked = !isStill;
look.elements.season.value = wish;
if (!look.elements.season.value) look.elements.season.value = wish = "auto";
look.addEventListener("submit", (e) => e.preventDefault());
look.addEventListener("change", (e) => {
  if (e.target.name === "moves") {
    isStill = !e.target.checked;
    remember.set("moves", isStill ? "off" : "on");
    showCalm();
  } else {
    wish = e.target.value;
    remember.set("season", wish);
    dispatchEvent(new Event("season"));
  }
});
// Only the main page has a season to show.
look.querySelector("fieldset").hidden = !$(".snowfall");
showCalm();

// ---- Menu: closes once you have chosen ----
const menu = $("#menu");
menu.addEventListener("click", (e) => {
  if (e.target.closest("a") && menu.matches(":popover-open")) menu.hidePopover();
});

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
