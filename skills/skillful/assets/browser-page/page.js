// What page.html does in the browser. The first half is plain functions, which
// show-in-browser.mjs uses too; the second half runs only on the page. What a person reads
// stands in page.html, and word() fetches it by name. Only the labels of SIDES stand here.

// --- the fixed words, by name ---
export function wordsOf(pairs) {
  const all = new Map(pairs);
  return (name, values = {}) => {
    if (!all.has(name)) throw new Error(`page.html has no words named ${name}`);
    return all.get(name).replace(/\{(\w+)\}/g, (slot, key) => values[key] ?? slot);
  };
}

// --- what a page shows: the data, with the fixed words where only a name stood ---
// After this many rounds nothing more is asked: the final review follows.
export const ROUNDS = 3;
// What a card settles: which parts of the work go into the skill. The label stands above the question.
export const SIDES = {
  start: "Where the skill starts",
  carried: "What comes along",
  chosen: "What you can choose",
  again: "What happens next time",
};
export const PLACES = ["computer", "github", "public"];
// What it can be instead of a skill. Each has its own question and its own button.
export const KINDS = ["rule", "automation", "script", "prompt", "part", "nothing"];
// The points of a part as a list. From a finished skill they come as they stand there.
const listed = (points, mark) => (Array.isArray(points) ? points.map((one, i) => `${mark(i)} ${one}`).join("\n") : points ?? "");
// --- the back of the sheet: how the skill is built, from the slot "back" of draft.json ---
// Files of the skill itself. Every other one is made on the person's computer while it is used.
export const INSIDE = /^(?:SKILL\.md$|(?:scripts|references|assets)\/)/;
export const baseName = (path) => path.split("/").at(-1);
export const headOf = (line) => (line.match(/^\*\*(.+?)\*\*/)?.[1] ?? line).replace(/[.:]$/, "");
// Paths as folders in folders. A folder with nothing in it but one folder stands in one line with it.
function branches(files) {
  const root = new Map();
  for (const { path, for: purpose } of files) {
    const parts = path.split("/");
    let at = root;
    for (const part of parts.slice(0, -1)) at = at.get(part)?.inside ?? at.set(part, { inside: new Map() }).get(part).inside;
    at.set(parts.at(-1), { purpose });
  }
  const listing = (at) => [...at].map(([label, { inside, purpose = "" }]) => {
    if (!inside) return { label, purpose, entries: [] };
    const entries = listing(inside);
    const only = entries.length === 1 && entries[0].entries.length ? entries[0] : null;
    return only ? { ...only, label: `${label}/${only.label}` } : { label: `${label}/`, purpose, entries };
  });
  return listing(root);
}
const labelOf = (one) => (/[\\/]/.test(one) ? baseName(one) : one.replace(/^(?:your|the) /, (first) => first[0].toUpperCase() + first.slice(1)));
function backOf({ back, name, other }, word) {
  if (!back) return {};
  const { files } = back;
  // What starts by itself has a name on each kind of computer.
  const clocks = back.ways.flatMap(({ steps }) => steps.flatMap((one) => one.on ?? []));
  const who = (one) => {
    if (one === "itself") return { kind: "other", whoName: [...new Set(clocks.map((clock) => clock.name))].join(" / ") };
    const kind = ["you", "agent"].includes(one) ? one : files.some(({ path }) => path === one) && /^scripts\//.test(one) ? "script" : "other";
    return { kind, whoName: ["you", "agent"].includes(one) ? word(`who.${one}`) : labelOf(one) };
  };
  const [mine, theirs] = [files.filter(({ path }) => INSIDE.test(path)), files.filter(({ path }) => !INSIDE.test(path))];
  return {
    backLabel: word("label.back"), short: back.short,
    result: back.result.map((one) => ({ ...one, ...who(one.by) })),
    ways: back.ways.map(({ when, steps }) => ({ when, steps: steps.map((one, i) => ({
      names: one.on ? one.on.map((clock) => `${clock.name} (${clock.on})`) : [one.decides ? word("who.decides") : who(one.who).whoName],
      says: one.decides ?? one.does, shape: `${who(one.who).kind}${one.decides ? " decides" : ""}`, yes: Boolean(steps[i - 1]?.no),
      asides: ["free", "no", "stops", "set", "asleep", "off"].filter((tone) => one[tone]).map((tone) => ({ tone, label: word(`aside.${tone}`), text: one[tone] })),
      held: one.held?.stops ?? "", heldBy: one.held ? labelOf(one.held.by) : "", loose: Boolean(one.decides && !one.held),
    })) })),
    anyHeld: back.ways.some(({ steps }) => steps.some((one) => one.held)),
    anyOther: back.ways.some(({ steps }) => steps.some((one) => who(one.who).kind === "other")),
    outside: back.outside.map((one) => ({ ...one, label: labelOf(one.name) })),
    scripts: files.filter((one) => /^scripts\//.test(one.path)).map((one) => ({ label: baseName(one.path), functions: one.does })),
    fails: back.fails.map((one) => ({ ifText: one.if, then: one.then })),
    keeps: back.keeps.map(({ line, by }) => ({ promise: headOf(line), keepers: by.map((one) => ({ ...who(one.who), means: one.how })) })),
    setup: back.setup.map((one) => ({ ...one, ...who(one.who) })),
    commands: back.commands,
    entries: [
      ...(mine.length ? [{ label: `${name}/`, purpose: other ? "" : word("files.skill"), entries: branches(mine) }] : []),
      ...branches(theirs).map((one) => ({ ...one, purpose: one.purpose || word("files.computer") })),
    ],
  };
}
// The same as text, one thing in a line, for whoever has no browser and to see what has changed.
export function backInWords(data, word) {
  const back = backOf(data, word);
  if (!back.short) return "";
  const tree = (entries, depth = 1) => entries.flatMap((one) => [`${"  ".repeat(depth)}${one.label}${one.purpose ? ` - ${one.purpose}` : ""}`, ...tree(one.entries, depth + 1)]);
  const part = (name, lines) => [`${word(`back.${name}`)}:`, ...lines].join("\n");
  return [
    part("short", [back.short]),
    part("result", back.result.map((one) => `  ${one.text}   <- ${one.whoName}: ${one.note}`)),
    part("ways", [word(back.anyHeld ? "back.ways.note" : "back.ways.none"), ...(back.anyOther ? [word("back.ways.other")] : []), ...back.ways.flatMap(({ when, steps }) => [`  ${when}`, ...steps.flatMap((one, i) => [
      `  ${i + 1}. ${one.names.join(", ")}${one.shape.endsWith("decides") ? "" : ":"} ${one.says}`, ...one.asides.map(({ label, text }) => `       ${label} ${text}`),
      ...(one.held ? [`       ${one.heldBy} ${word("held")} ${one.held}`] : []), ...(one.loose ? [`       ${word("loose")}`] : []),
    ])])]),
    ...(back.outside.length ? [part("outside", back.outside.map((one) => `  ${one.label} - ${one.is}\n    ${one.how}`))] : []),
    part("fails", back.fails.map((one) => `  ${one.ifText} - ${one.then}`)),
    part("keeps", [...back.scripts.flatMap(({ label, functions }) => [`  ${label}`, ...functions.map((one) => `    - ${one}`)]), word("back.keeps.note"), ...back.keeps.flatMap(({ promise, keepers }) => [`  ${promise}`, ...keepers.map((one) => `    - ${one.whoName}: ${one.means}`)])]),
    part("setup", back.setup.length ? back.setup.map((one, i) => `  ${i + 1}. ${one.whoName}: ${one.does}`) : [word("back.setup.none")]),
    part("files", tree(back.entries)),
    part("commands", back.commands.length ? back.commands.map((one) => `  ${one.run}\n    ${one.says}`) : [word("back.commands.none")]),
  ].join("\n\n");
}
export function prepare(data, word) {
  const { name } = data;
  const cards = (data.cards ?? []).map((card) => ({ ...card, sideName: SIDES[card.side], aboutLabel: word(data.other ? "about.other" : "about") }));
  // Two cards are the same for every skill. Only the person can answer them, with one answer.
  if (data.instead) {
    const { kind, why, answer, gain, lose } = data.instead;
    cards.unshift({
      fixed: true, how: "one", sideName: word("side.instead"), title: word(`instead.${kind}`), scene: why, quote: answer, gain, lose,
      choices: [`instead.${kind}.yes`, "instead.no"].map((one) => ({ say: word(one) })),
    });
  }
  if (data.askWhere) {
    cards.push({
      fixed: true, where: PLACES, how: "one", sideName: word("side.where"), title: word("where.title"), scene: word("where.scene"),
      choices: PLACES.map((one) => ({ say: word(`${one}.say`), for: word(`${one}.for`) })),
    });
  }
  // Alone on the page such a question is no round, and is sent from the card itself.
  const single = cards.length === 1 && Boolean(cards[0].fixed);
  cards.forEach((one, i) => { one.count = single ? "" : word("count", { round: data.round, at: i + 1, all: cards.length }); });
  const online = Boolean(data.where?.some((one) => one !== PLACES[0]));
  return {
    ...data, cards, single, called: data.other ? name : `/${name}`, skillLabel: word("label.skill"), cardLabel: word("label.card"),
    getText: listed(data.get, () => "-"), howText: listed(data.how, (i) => `${i + 1}.`),
    online, yesLabel: word(online ? "put.online" : "put.computer"), ...backOf(data, word),
  };
}

// --- Markdown, as much of it as a skill's files use ---
const escape = (value) => String(value).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const inline = (value) =>
  String(value).split(/(`[^`]+`)/).map((part) =>
    /^`[^`]+`$/.test(part)
      ? `<code>${escape(part.slice(1, -1))}</code>`
      : escape(part)
          .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, title, url) => (/^https?:/.test(url) ? `<a href="${url}" target="_blank" rel="noopener">${title}</a>` : `<span class="link">${title}</span>`))
          .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")).join("");
export function markdown(source, images = {}) {
  const lines = source.split("\n");
  const out = [];
  const item = /^(\s*)([-*]|\d+\.) (.*)$/;
  if (lines[0] === "---") out.push(`<pre class="head">${escape(lines.splice(0, lines.indexOf("---", 1) + 1).slice(1, -1).join("\n"))}</pre>`);
  while (lines.length) {
    const line = lines.shift();
    if (!line.trim()) continue;
    const centered = line.match(/^<h([1-3]) align="center">([^<]*)<\/h\1>$/);
    const heading = line.match(/^(#{1,4}) (.*)$/);
    if (centered) out.push(`<h${centered[1]} class="center">${centered[2]}</h${centered[1]}>`);
    else if (heading) out.push(`<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`);
    else if (/^\s*```/.test(line)) {
      const code = [];
      while (lines.length && !/^\s*```/.test(lines[0])) code.push(lines.shift());
      lines.shift();
      out.push(`<pre>${escape(code.join("\n"))}</pre>`);
    } else if (/^<(p|picture|img)[ >]/.test(line)) {
      const block = [line];
      while (lines.length && lines[0].trim()) block.push(lines.shift());
      const all = block.join("\n");
      const image = images[all.match(/<img [^>]*src="([^"]+)"/)?.[1]];
      out.push(image ? `<img src="${image}" alt="${all.match(/alt="([^"]*)"/)?.[1] ?? ""}">` : `<p>${escape(all)}</p>`);
    } else if (/^>/.test(line)) {
      const quoted = [line];
      while (/^>/.test(lines[0] ?? "")) quoted.push(lines.shift());
      out.push(`<blockquote>${markdown(quoted.map((one) => one.replace(/^> ?/, "")).join("\n"))}</blockquote>`);
    } else if (/^\|/.test(line)) {
      const rows = [line];
      while (/^\|/.test(lines[0] ?? "")) rows.push(lines.shift());
      const cells = rows.filter((row) => !/^\|[\s:|-]+\|$/.test(row)).map((row) => row.replace(/^\||\|\s*$/g, "").split("|").map((cell) => inline(cell.trim())));
      out.push(`<table>${cells.map((row, i) => `<tr>${row.map((cell) => (i ? `<td>${cell}</td>` : `<th>${cell}</th>`)).join("")}</tr>`).join("")}</table>`);
    } else if (item.test(line)) {
      const tag = /^\s*\d/.test(line) ? "ol" : "ul";
      const items = [line.match(item)[3]];
      while (lines.length && (item.test(lines[0]) || /^\s+\S/.test(lines[0]))) {
        const next = lines.shift();
        if (item.test(next)) items.push(next.match(item)[3]);
        else items.push(`${items.pop()} ${next.trim().replace(/^> ?/, "")}`);
      }
      out.push(`<${tag}>${items.map((one) => `<li>${inline(one)}</li>`).join("")}</${tag}>`);
    } else {
      const text = [line];
      while (lines.length && lines[0].trim() && !/^(```|#|<|>|\||[-*] |\d+\. )/.test(lines[0])) text.push(lines.shift());
      out.push(`<p>${inline(text.join(" "))}</p>`);
    }
  }
  return out.join("\n");
}

// --- from here on only in the browser ---
if (typeof document !== "undefined" && document.getElementById("data")) start(JSON.parse(document.getElementById("data").textContent));

// send: brings the answer to the agent, or says false when there is no way to
function start(given, main = document.querySelector("main"), send = throughLavish) {
  const word = wordsOf([...document.querySelectorAll("template")].flatMap((one) => [...one.content.querySelectorAll("[data-word]")]).map((one) => [one.dataset.word, one.textContent]));
  const data = prepare(given, word);
  const { cards } = data;
  const shown = {
    ...data,
    cards: cards.map((card, i) => ({
      ...card, any: card.how === "any", wordsName: `w${i}`,
      choices: card.choices.map((one, k) => ({ ...one, type: card.how === "any" ? "checkbox" : "radio", name: `c${i}`, value: k })),
    })),
  };
  main.append(document.getElementById(data.view).content.cloneNode(true));
  document.title = data.called;
  fill(main, shown, word, (source) => markdown(source, data.images));
  turnsOver(main.querySelector(".leaf"), word);
  const form = main.querySelector("form");
  form.dataset.lavishQuestion = data.key;
  const said = form.querySelector(".said");
  const say = (text, ask = false) => { said.textContent = text; said.classList.toggle("ask", ask); };
  // A card stays in view while the skill beside it is read, as long as the card fits on the screen.
  const card = form.querySelector(".card");
  const look = () => card.classList.toggle("tall", card.offsetHeight > innerHeight - 24);
  new ResizeObserver(look).observe(card);
  addEventListener("resize", look);
  const kept = keep(form, `${location.pathname} ${data.name} ${data.key}`);
  const answer = data.view === "cards" ? walk(form, data, word, say, kept) : (now, yes) => {
    if (!yes && !now.get("comment").trim()) return { ask: word("ask.change") };
    if (data.view === "yes") return yes ? { text: word(data.other ? "to.build.other" : "to.build"), after: word("sent.build") } : { text: word("to.skill"), after: word("sent.skill") };
    return yes ? { text: `${word(data.online ? "to.put.online" : "to.put")} [where: ${data.where.join()}]`, after: word("sent.put") } : { text: word("to.skill"), after: word("sent.skill") };
  };
  if (data.view !== "cards") kept.start();
  // Once sent, it is not sent again by a second press: only after a change.
  const buttons = [...form.querySelectorAll("button[type=submit]")];
  form.addEventListener("input", () => { say(""); buttons.forEach((one) => { one.disabled = false; }); });
  // Enter on an answer must not press a button that nobody chose.
  form.addEventListener("keydown", (event) => { if (event.key === "Enter" && event.target.matches("input")) event.preventDefault(); });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const now = new FormData(form);
    const { ask, text, after } = answer(now, event.submitter?.value === "yes");
    if (ask) return say(ask, true);
    const comment = now.get("comment").trim();
    const whole = text + (comment ? `\n${word("to.also")} ${comment}` : "");
    const sent = send(whole, form);
    say(sent ? after : `${word("copy")}\n${whole}`);
    buttons.forEach((one) => { one.disabled = Boolean(sent); });
    if (sent) kept.forget();
  });
}

function throughLavish(text, element) {
  if (!window.lavish?.queuePrompt) return false;
  window.lavish.queuePrompt(text, { tag: "answer", text, element });
  window.lavish.sendQueuedPrompts?.();
  return true;
}

// Keeps what is selected and typed, and where they stand, for when the page is loaded again: in this
// tab, and nowhere else. Lavish's sealed frame refuses that. But Lavish notes the fields of the form
// itself, 2000 characters of each, and puts them back. So the same note lies in hidden fields too.
// What is too long for them is not put back at all, because Lavish alone would cut it off unseen.
// Where neither works, a reload starts afresh. A note from another page is not put back.
function keep(form, page) {
  const place = "skillful";
  const size = 2000;
  const slips = Array.from({ length: 10 }, (_, i) => Object.assign(document.createElement("input"), { type: "text", name: `kept${i}`, hidden: true }));
  form.append(...slips);
  const fields = [...form.querySelectorAll("label input, label textarea")];
  const question = form.dataset.lavishQuestion;
  let slip = "";
  let sent = false;
  let stands = () => ({});
  let back = () => {};
  const tab = (use) => { try { return use(sessionStorage); } catch { return null; } };
  const write = (text) => {
    slip = text.length > slips.length * size ? JSON.stringify({ page }) : text;
    tab((it) => (text ? it.setItem(place, text) : it.removeItem(place)));
    slips.forEach((one, i) => { one.value = slip.slice(i * size, (i + 1) * size); });
    form.dataset.lavishQuestion = question;
    slips[0].dispatchEvent(new Event("change", { bubbles: true }));
  };
  const save = () => {
    if (!sent) write(JSON.stringify({ page, ...stands(), fields: fields.map((one) => (one.matches("textarea") ? one.value : one.checked)) }));
  };
  const putBack = (text) => {
    let all;
    try { all = JSON.parse(text); } catch { return; }
    if (all?.page !== page) return;
    slip = text;
    fields.forEach((one, i) => { one[one.matches("textarea") ? "value" : "checked"] = all.fields?.[i] ?? (one.matches("textarea") ? "" : false); });
    if (all.fields) back(all);
  };
  return {
    save,
    // now: says where they stand; then: goes there again
    start(now = stands, then = back) {
      [stands, back] = [now, then];
      putBack(tab((it) => it.getItem(place)));
      form.addEventListener("input", () => { sent = false; save(); });
      // Lavish puts the fields back without an event, on a message.
      addEventListener("message", () => setTimeout(() => {
        const text = slips.map((one) => one.value).join("");
        if (text && text !== slip) putBack(text);
      }));
    },
    // Once sent there is nothing to put back, until something changes. Without its name Lavish notes nothing of the form.
    forget() {
      sent = true;
      write("");
      delete form.dataset.lavishQuestion;
    },
  };
}

// Puts data into the template: data-say as fixed words, data-text as text, data-md and data-doc
// as Markdown, data-set as attributes; data-use puts in another template; data-each repeats, data-if leaves out what is empty.
function fill(node, data, word, doc) {
  const full = (value) => (Array.isArray(value) ? value.length > 0 : Boolean(value));
  for (const child of [...node.children]) {
    const { if: when, each, use, say, text, md, doc: source, set } = child.dataset;
    if (when && full(data[when.replace("!", "")]) === when.startsWith("!")) { child.remove(); continue; }
    if (each) {
      for (const one of data[each] ?? []) {
        const copy = child.cloneNode(true);
        delete copy.dataset.each;
        const holder = document.createElement("div");
        holder.append(copy);
        fill(holder, { ...data, ...(typeof one === "object" ? one : { it: one }) }, word, doc);
        child.before(...holder.childNodes);
      }
      child.remove();
      continue;
    }
    if (use) {
      const part = document.getElementById(use).content.cloneNode(true);
      fill(part, data, word, doc);
      child.replaceWith(part);
      continue;
    }
    for (const pair of set?.split(" ") ?? []) child.setAttribute(pair.split(":")[0], data[pair.split(":")[1]]);
    if (say) child.textContent = word(say, data);
    else if (child.dataset.word) child.textContent = word(child.dataset.word, data);
    else if (text) child.textContent = data[text];
    else if (md) child.innerHTML = inline(data[md]);
    else if (source) child.innerHTML = doc(data[source]);
    else fill(child, data, word, doc);
  }
}

// The sheet on the left turns over, and back the same way. The cards beside it stay as they are.
function turnsOver(leaf, word) {
  const corner = leaf.querySelector(".corner");
  const [front, back] = ["front", "back"].map((side) => leaf.querySelector(`[data-side="${side}"]`));
  if (!corner) return;
  let turning = false;
  const swap = () => {
    [front.hidden, back.hidden] = [!front.hidden, front.hidden];
    corner.textContent = word(front.hidden ? "turn.front" : "turn.back");
    // The other side is read from its top.
    if (leaf.getBoundingClientRect().top < 0) leaf.scrollIntoView();
  };
  // It turns around its middle, as seen from the middle of the window.
  const half = (from, to, easing) => {
    leaf.style.transformOrigin = `50% ${innerHeight / 2 - leaf.getBoundingClientRect().top}px`;
    return leaf.animate([from, to].map((angle) => ({ transform: `perspective(2200px) rotateY(${angle}deg)` })), { duration: 280, easing, fill: "forwards" });
  };
  leaf.addEventListener("click", async (event) => {
    if (!event.target.closest("[data-turn]") || turning) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) swap();
    else {
      turning = true;
      const way = front.hidden ? -90 : 90;
      document.documentElement.classList.add("turning");
      leaf.classList.add("over");
      const away = half(0, way, "ease-in");
      await away.finished.catch(() => {});
      swap();
      away.cancel();
      const here = half(-way, 0, "ease-out");
      await here.finished.catch(() => {});
      here.cancel();
      leaf.classList.remove("over");
      document.documentElement.classList.remove("turning");
      turning = false;
    }
    corner.focus({ preventScroll: true });
  });
}

// A card flies off the page to the right, and the next one lies under it. On the way back it comes
// flying in from there and lands on the one that lay there. Without movement for whoever asked for that.
function turn(card, change, back) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
  const copy = card.cloneNode(true);
  copy.classList.add("copy");
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  for (const one of [copy, ...copy.querySelectorAll("*")]) for (const name of ["name", "role", "aria-live", "tabindex", "data-go", "data-edit"]) one.removeAttribute(name);
  change();
  card.after(copy);
  const away = innerWidth - card.getBoundingClientRect().left + 60;
  const path = [
    { transform: "none" },
    { transform: `translate(${away * 0.3}px, -34px) rotate(4deg)`, offset: 0.45 },
    { transform: `translate(${away}px, -90px) rotate(13deg)` },
  ];
  const root = document.documentElement;
  root.classList.add("turning");
  card.classList.toggle("above", back);
  const flight = (back ? card : copy).animate(path, { duration: 460, easing: "ease-in-out", direction: back ? "reverse" : "normal", fill: "both" });
  const land = () => {
    flight.cancel();
    copy.remove();
    card.classList.remove("above");
    if (!document.querySelector(".copy")) root.classList.remove("turning");
  };
  flight.finished.then(land, land);
}

// One card at a time, then all answers at a glance. The skill beside them stays as it is: the agent
// works the answers in once they are sent, and the next round shows it.
function walk(form, data, word, say, kept) {
  const { cards, round, single } = data;
  const sheets = [...form.querySelectorAll(".sheet")];
  const card = form.querySelector(".card");
  const skipped = new Set();
  const all = cards.length;
  const element = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
  let at = 0;
  let editing = false;

  const given = (i) => {
    const now = new FormData(form);
    return { picks: now.getAll(`c${i}`).map(Number), words: now.get(`w${i}`)?.trim() ?? "" };
  };
  const told = (i) => {
    const { picks, words } = given(i);
    const picked = picks.length ? `${picks.map((k) => cards[i].choices[k].say).join(" + ")}.` : "";
    return { picked, words, code: cards[i].where && picks.length ? ` [where: ${picks.map((k) => cards[i].where[k]).join()}]` : "" };
  };
  function atAGlance() {
    form.querySelector(".given").replaceChildren(...cards.map((one, i) => {
      const { picked, words } = told(i);
      const row = document.createElement("li");
      const change = Object.assign(element("button", word("edit")), { type: "button", className: "plain" });
      change.dataset.edit = i;
      change.setAttribute("aria-label", `${word("edit")}: ${one.title}`);
      row.append(element("b", one.title), " ", [picked, words].filter(Boolean).join(" ") || word("agent"), " ", change);
      return row;
    }));
  }
  function show(next, moved = true) {
    at = Math.max(0, Math.min(all, next));
    const end = at === all;
    if (end) editing = false;
    sheets.forEach((one, i) => { one.hidden = i !== at; });
    form.querySelector(".count span").textContent = end ? word("count.end", { round }) : cards[at].count;
    Object.assign(form.querySelector(".count progress"), { max: all, value: end ? all : at + 1 });
    form.querySelectorAll("[data-go]").forEach((one) => { one.hidden = { back: at === 0 || editing, next: end || single, skip: end || cards[at].fixed, send: !end && !single }[one.dataset.go]; });
    say("");
    if (end) atAGlance();
    if (!moved) return;
    kept.save();
    card.focus({ preventScroll: true });
    const { top, bottom } = card.getBoundingClientRect();
    if (top < 0 || bottom > innerHeight) card.scrollIntoView();
  }
  form.addEventListener("input", (event) => {
    const i = event.target.name?.match(/^[cw](\d+)$/)?.[1];
    if (i) skipped.delete(Number(i));
  });
  // What is missing on the card, if anything is.
  const missing = () => {
    const { picks, words } = given(at);
    return picks.length || words || skipped.has(at) ? "" : word(cards[at].fixed ? "ask.fixed" : "ask.pick");
  };
  form.addEventListener("click", (event) => {
    const { go, edit } = event.target.closest("[data-go], [data-edit]")?.dataset ?? {};
    if (edit) {
      editing = true;
      turn(card, () => show(Number(edit)), true);
    }
    if (!go || go === "send") return;
    if (go === "skip") {
      sheets[at].querySelectorAll("input").forEach((one) => { one.checked = false; });
      sheets[at].querySelector("textarea").value = "";
      skipped.add(at);
    } else if (go === "next" && missing()) return say(missing(), true);
    // A card that was opened again from the answers leads back to them.
    turn(card, () => show(editing ? all : at + (go === "back" ? -1 : 1)), go === "back");
  });
  form.querySelector(".count").hidden = single;
  const last = round >= ROUNDS;
  show(0, false);
  kept.start(() => ({ at, editing, skipped: [...skipped] }), (was) => {
    editing = was.editing;
    skipped.clear();
    was.skipped.forEach((one) => skipped.add(one));
    show(was.at, false);
  });
  return () => (single && missing() ? { ask: missing() } : {
    text: `${word(single ? "to.one" : last ? "to.cards.last" : "to.cards", { round })}${cards.map((one, i) => {
      const { picked, words, code } = told(i);
      return `\n${i + 1}. ${one.title} ${[picked + code, words && `${word("to.words")} ${words}`].filter(Boolean).join(" ") || word("to.agent")}`;
    }).join("")}`,
    after: word(single ? "sent.one" : last ? "sent.last" : "sent.round"),
  });
}
