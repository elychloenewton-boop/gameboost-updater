// The Founder's page. There is nothing secret in here: our service checks with Discord who asks, every single time.
"use strict";
const SERVICE = "https://ujwtfmkosqjxbylnjayu.supabase.co/functions/v1/admin",
  APPLICATION = "1586067963126218912",
  $ = (id) => document.getElementById(id);
const make = (tag, words = "", kind = "") => Object.assign(document.createElement(tag), { textContent: words, className: kind });
const keep = {
  get: (name) => sessionStorage.getItem("ultrarocket.admin." + name),
  set: (name, value) => (value ? sessionStorage.setItem("ultrarocket.admin." + name, value) : sessionStorage.removeItem("ultrarocket.admin." + name)),
};

let quiet;
function say(words) {
  $("said").textContent = words;
  clearTimeout(quiet);
  quiet = setTimeout(() => ($("said").textContent = ""), 6000);
}
function door(words) {
  keep.set("token", "");
  $("desk").hidden = true;
  $("door").hidden = false;
  $("door-words").textContent = words;
}

/** Null when it did not work; the reason is on the screen then. */
async function ask(action, more = {}) {
  let answer;
  try {
    answer = await fetch(SERVICE, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: keep.get("token"), action, ...more }), signal: AbortSignal.timeout(20000) });
  } catch {
    say("No answer. Try again in a minute.");
    return null;
  }
  if (answer.status === 401) return door("Sign in again."), null;
  if (answer.status === 404) return door("There is nothing here for this account."), null;
  const body = await answer.json().catch(() => ({}));
  if (answer.ok) return body;
  say(body.problem ?? "That did not work. Try again in a minute.");
  return null;
}
/** Does something, then shows how everything stands. */
async function act(button, action, more, sure) {
  if (sure && !confirm(sure)) return false;
  button.disabled = true;
  const done = await ask(action, more);
  button.disabled = false;
  if (!done) return false;
  say(done.said);
  await refresh();
  return true;
}
const key = (words, press) => {
  const button = make("button", words, "key small quiet");
  button.type = "button";
  button.addEventListener("click", () => press(button));
  return button;
};
const line = (words, faint, ...more) => {
  const row = make("div", "", "desk-line"), left = make("div", words);
  if (faint) left.append(make("div", faint, "faint"));
  row.append(left, ...more);
  return row;
};
const when = (at) => (at ? new Date(at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "");

const LOOKS = {
  season: ["Season on the website", { auto: "By the calendar", none: "None", winter: "Winter, with snow", newyear: "New Year", halloween: "Halloween", birthday: "Birthday", release: "New version" }],
  moves: ["Movement on the website", { auto: "Automatic", reduced: "Reduced", off: "Off" }],
  snow: ["Snow in the app", { own: "Everyone's own choice", on: "On", off: "Off" }],
};

async function showPeople() {
  const found = await ask("people", { search: $("who").value });
  if (!found) return;
  $("people").replaceChildren(...found.people.map((one) => {
    const name = one.name || one.username || one.id,
      row = line(name, `${one.username ? "@" + one.username + " · " : ""}${one.id}${one.last ? " · last here " + when(one.last) : ""}`),
      marks = [[one.plan === "pro", one.paid ? "Pro, pays" : "Pro", "desk-tag hot"], [one.tester, "Tester", "desk-tag"], [one.banned, "Banned", "desk-tag"]];
    for (const [is, words, kind] of marks) if (is) row.firstChild.firstChild.after(make("span", words, kind));
    const pro = one.plan === "pro";
    row.append(
      key(pro ? "Take Pro" : "Give Pro", (button) => act(button, "plan", { person: one.id, plan: pro ? "free" : "pro" }, pro ? `Take Pro from ${name}?` : `Give Pro to ${name}?`)),
      key(one.tester ? "Not a tester" : "Make tester", (button) => act(button, "tester", { person: one.id, on: !one.tester })),
      key(one.banned ? "Lift ban" : "Ban", (button) => {
        if (one.banned) return act(button, "unban", { person: one.id }, `Let ${name} sign in again?`);
        const reason = prompt(`Ban ${name} from the app? Their address is banned too. Why?`);
        if (reason !== null) act(button, "ban", { person: one.id, reason });
      }),
    );
    return row;
  }));
  if (!found.people.length) $("people").append(line("Nobody with that name.", ""));
}

/** A way into Discord. Only ever to Discord itself. */
const open = (link) => {
  const out = make("a", "Open in Discord", "key small quiet");
  Object.assign(out, { href: String(link).startsWith("https://discord.com/channels/") ? link : "#", target: "_blank", rel: "noopener noreferrer" });
  return out;
};

function showInbox(inbox) {
  const rows = inbox.reports.map((one) => {
    const row = line(`${one.sort === "bug" ? "Bug" : "Idea"} #${one.id}: ${one.title}`, `${one.words}\n${when(one.at)}`), pick = make("select");
    pick.setAttribute("aria-label", `Status of ${one.sort} ${one.id}`);
    pick.append(...Object.entries(inbox.states[one.sort]).filter(([state]) => state !== "duplicate").map(([state, words]) => new Option(words, state, false, state === one.state)));
    pick.addEventListener("change", () => {
      const answer = prompt(`Set ${one.sort} #${one.id} to "${pick.selectedOptions[0].text}". Everyone in Discord sees it. A few words with it? (may stay empty)`);
      if (answer === null) pick.value = one.state;
      else act(pick, "report", { sort: one.sort, id: one.id, state: pick.value, answer }).then((done) => done || (pick.value = one.state));
    });
    row.append(pick, open(one.link));
    return row;
  });
  const tickets = inbox.tickets.map((one) => {
    const row = line(`Ticket #${one.id}: ${one.kind}`, `${one.priority === "normal" ? "" : one.priority + " priority · "}${one.state === "asked" ? "asked to close · " : ""}${when(one.at)}`);
    if (one.link) row.append(open(one.link));
    return row;
  });
  $("inbox").replaceChildren(...tickets, ...rows);
  if (!tickets.length && !rows.length) $("inbox").append(line("Nothing is waiting for you.", ""));
  $("rating").textContent = inbox.rating ? `${inbox.rating.mean.toFixed(1)} of 5 from ${inbox.rating.count} ${inbox.rating.count === 1 ? "answer" : "answers"}` : "Nobody has rated it yet.";
  $("feedback").replaceChildren(...inbox.feedback.map((one) =>
    line(`${one.rating} of 5`, [one.good && "Good: " + one.good, one.better && "Better: " + one.better, when(one.at)].filter(Boolean).join("\n"))));
}

const count = (given) => (given == null ? "–" : Number(given).toLocaleString());
/** A share always says what it is a share of, and is a dash when that is nobody. */
const share = (part, of) => (of ? `${Math.round((100 * part) / of)}% (${count(part)} of ${count(of)})` : "–");
const PLANS = { ACTIVE: "Paying", SUSPENDED: "Payment failed", CANCELLED: "Cancelled", EXPIRED: "Ended", APPROVAL_PENDING: "Started, never paid", APPROVED: "Approved, not yet paid" };

function showFigures(figures) {
  const { people, subscriptions, versions, reliability, daily } = figures, rows = [];
  const part = (title, note) => rows.push(line(title, note));
  part("People who came back", [
    `After a day or more: ${share(people.day.back, people.day.of)}`,
    `After a week or more: ${share(people.week.back, people.week.of)}`,
    `After 30 days or more: ${share(people.month.back, people.month.of)}`,
    `New in 7 days: ${count(people.new7)} · in 30 days: ${count(people.new30)}`,
  ].join("\n"));
  part("Subscriptions", Object.entries(subscriptions).map(([status, many]) => `${PLANS[status] ?? status}: ${count(many)}`).join("\n") || "None yet.");
  part("Downloads by version", versions.length
    ? `${versions.map((one) => `${one.version}: ${count(one.downloads)}`).join("\n")}\nFiles downloaded, updates included. Which version a person has now is not recorded.`
    : "Not counted yet.");
  part("Checks that passed", reliability.checks
    ? `Website: ${share(reliability.website, reliability.checks)}\nServices: ${share(reliability.services, reliability.checks)}\nOver ${reliability.days} recorded days. Checks happen when somebody asks for the numbers, so this is not uptime.`
    : "Nothing checked yet.");
  part("Day by day", daily.map((one) => `${one.day}: ${count(one.today)} used it · most at once ${count(one.peak)} · ${count(one.downloads)} new downloads`).join("\n") || "Nothing recorded yet.");
  $("figures").replaceChildren(...rows);
}

async function refresh() {
  const now = await ask("overview");
  if (!now) return;
  $("door").hidden = true;
  $("desk").hidden = false;
  const { people, pro, paid, testers, bans } = now.numbers;
  // A service that is older than this page sends neither.
  if (now.inbox) showInbox(now.inbox);
  $("how").hidden = now.figures === undefined;
  if (now.figures) showFigures(now.figures);
  else if (now.figures === null) $("figures").replaceChildren(line("These could not be read just now.", ""));
  $("use").replaceChildren(...[["active", "using it now"], ["dau", "today"], ["wau", "this week"], ["mau", "this month"], ["downloads", "downloads"]].filter(() => now.use).map(([name, words]) => {
    const card = make("div", "", "glass");
    // A dash where nothing has been counted, never a made-up nought.
    card.append(make("b", now.use[name] == null ? "–" : Number(now.use[name]).toLocaleString()), make("span", words));
    return card;
  }));
  $("numbers").replaceChildren(...[[people, "people"], [pro, "have Pro"], [paid, "pay for it"], [testers, "testers"], [bans, "banned"]].map(([count, words]) => {
    const card = make("div", "", "glass");
    card.append(make("b", String(count)), make("span", words));
    return card;
  }));
  $("news").replaceChildren(...now.announcements.map((one) =>
    line(one.title, `${one.words}\n${one.until ? "Until " + when(one.until) : "Until you take it down"}`, key("Take down", (button) => act(button, "take-down", { id: one.id }, `Take down "${one.title}"?`)))));
  $("looks").replaceChildren(...Object.entries(LOOKS).map(([name, [words, choices]]) => {
    const label = make("label", words), pick = make("select");
    pick.append(...now.choices[name].map((one) => new Option(choices[one] ?? one, one, false, one === now.look[name])));
    pick.addEventListener("change", () => act(pick, "look", { [name]: pick.value }));
    label.append(pick);
    return label;
  }));
  $("services").replaceChildren(
    ...now.services.map((one) => line(one.name, "", make("span", one.ok ? "Works" : "Has a problem", one.ok ? "desk-tag" : "desk-tag hot"))),
    ...now.incidents.map((one) => line(one.title, "Problem · " + one.state)),
    ...now.maintenance.map((one) => line(one.words, "Planned for " + when(one.from))),
  );
  $("log").replaceChildren(...now.log.map((one) => line(one.words, when(one.at))));
  await showPeople();
}

$("enter").addEventListener("click", () => {
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (one) => one.toString(16).padStart(2, "0")).join("");
  keep.set("state", state);
  location.href = "https://discord.com/oauth2/authorize?" + new URLSearchParams({ client_id: APPLICATION, response_type: "token", scope: "identify", state, redirect_uri: location.origin + location.pathname });
});
$("leave").addEventListener("click", () => door("You are signed out."));
$("again").addEventListener("click", refresh);
$("search").addEventListener("submit", (e) => (e.preventDefault(), showPeople()));
$("write").addEventListener("submit", async (e) => {
  e.preventDefault();
  const app = $("in-app").checked, discord = $("in-discord").checked,
    where = [app && "the website and the app", discord && "Discord"].filter(Boolean).join(" and ");
  if (!where) return say("Pick where it should go.");
  if (await act(e.submitter, "announce", { title: $("title").value, words: $("words").value, days: Number($("days").value), app, discord }, `Post this to ${where}?`)) $("write").reset();
});

// Never inside somebody else's page, where clicks could be stolen.
if (top !== self) document.body.replaceChildren();
else {
  const back = new URLSearchParams(location.hash.slice(1)), token = back.get("access_token");
  if (location.hash) history.replaceState(null, "", location.pathname);
  if (token && back.get("state") && back.get("state") === keep.get("state")) keep.set("token", token);
  else if (back.has("error")) door("You did not sign in.");
  keep.set("state", "");
  if (keep.get("token")) refresh();
}
