// The pages in a real browser, as a person uses them: selecting, going on, sending, loading again.
// Without Chrome these are skipped; CHROME names another one. Nothing here goes to the web.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { ANSWERED, backFor, drafted, finished, folder, json, node, PARTS, word } from "./test-helpers.mjs";

const CHROME = [process.env.CHROME, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((one) => one && existsSync(one));
const skip = !CHROME && "no Chrome here; CHROME=PATH names one";

// A page in Chrome: run() gives back what an expression says there.
async function browser(t, ...more) {
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${join(folder(t), "chrome")}`, "--no-first-run", ...(more.length ? more : ["--force-prefers-reduced-motion"]), "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  t.after(() => new Promise((done) => { chrome.once("exit", done); chrome.kill(); }));
  const port = await new Promise((found, failed) => {
    let out = "";
    chrome.stderr.on("data", (more) => { out += more; const at = out.match(/ws:\/\/[^:]+:(\d+)\//); if (at) found(at[1]); });
    chrome.once("exit", () => failed(new Error(`Chrome did not start:\n${out}`)));
  });
  const [{ webSocketDebuggerUrl }] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((one) => one.type === "page");
  const socket = new WebSocket(webSocketDebuggerUrl);
  await new Promise((open) => socket.addEventListener("open", open));
  const waiting = new Map();
  const events = new Map();
  socket.addEventListener("message", ({ data }) => {
    const { id, method, result } = JSON.parse(data);
    if (id) waiting.get(id)(result);
    else events.get(method)?.();
  });
  let last = 0;
  const ask = (method, params = {}) => new Promise((done) => { waiting.set(++last, done); socket.send(JSON.stringify({ id: last, method, params })); });
  await ask("Page.enable");
  const loaded = (how) => new Promise((done) => { events.set("Page.loadEventFired", done); how(); });
  const run = async (expression) => {
    const { result, exceptionDetails } = await ask("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
    return result.value;
  };
  // A real key, as somebody presses it.
  const key = async (name, code, text) => { for (const type of ["keyDown", "keyUp"]) await ask("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code, ...(type === "keyDown" && text ? { text } : {}) }); };
  return { run, key, open: (url) => loaded(() => ask("Page.navigate", { url })), reload: () => loaded(() => ask("Page.reload")) };
}

// Three questions of round 1, or whatever else stands in more.
function round(t, more = {}) {
  const draft = drafted(t);
  const cards = ["start", "carried", "chosen"].map((side) => ({
    side, how: side === "carried" ? "any" : "one", title: `What about ${side}?`, scene: "It is four o'clock.", open: "Both are fine.", about: PARTS.get[0],
    choices: ["one", "two", "three"].map((say, k) => ({ say, for: `Good for ${say}`, changes: k ? "A line." : "nothing" })),
  }));
  json(draft, "draft.json", { ...PARTS, round: 1, cards, answered: [], where: undefined, ...more });
  return made(draft, join(draft, "draft.html"));
}
function made(from, page) {
  const { code, out } = node("show-in-browser.mjs", from, page);
  assert.equal(code, 0, out);
  return readFileSync(page, "utf8");
}
// Serves the pages by name. Sealed is what Lavish does: the page may run, and keep nothing.
async function serve(t, pages, sealed) {
  const server = createServer(({ url }, answer) => {
    answer.writeHead(200, { "content-type": "text/html; charset=utf-8", ...(sealed ? { "content-security-policy": "sandbox allow-scripts allow-forms" } : {}) });
    answer.end(pages[url.slice(1)] ?? "");
  });
  await new Promise((up) => server.listen(0, "127.0.0.1", up));
  t.after(() => { server.closeAllConnections(); server.close(); });
  return `http://127.0.0.1:${server.address().port}`;
}

const press = (go) => `document.querySelector('[data-go="${go}"]').click()`;
const TURN = "document.querySelector('.corner').click()";
const select = (card, value) => `document.querySelector('[name="c${card}"][value="${value}"]').click()`;
const write = (name, text) => `{ const field = document.querySelector('[name="${name}"]'); field.value = ${JSON.stringify(text)}; field.dispatchEvent(new Event("input", { bubbles: true })); }`;
// What the person sees: the question they stand at, what is selected, and what is written.
const STANDS = `({
  at: [...document.querySelectorAll(".sheet")].findIndex((one) => !one.hidden),
  selected: [...document.querySelectorAll("label input:checked")].map((one) => one.name + "=" + one.value),
  written: [...document.querySelectorAll("label textarea")].filter((one) => one.value).map((one) => one.value),
})`;
const FRESH = { at: 0, selected: [], written: [] };
const LONG = `"Never" on a <Sunday>.\n${"Tea, and why. ".repeat(300)}`;
// The first is selected, the second left to the agent, the third begun.
const BEGUN = [select(0, 1), press("next"), press("skip"), write("w2", LONG)].join(";");
const THERE = { at: 2, selected: ["c0=1"], written: [LONG] };
// Lavish in the page: what is sent goes to window.sent.
const LAVISH = "window.sent = []; window.lavish = { queuePrompt: (text) => sent.push(text) }";

// What Lavish does with the fields of a question: it writes them down after a change, 2000 characters
// of each, and puts them back without a word when the page is there again.
const NOTES = `window.notes = null;
  window.fields = () => [...document.querySelectorAll("[data-lavish-question]")].flatMap((scope) => [...scope.querySelectorAll("input,select,textarea")].map((el, index) => ({ el, index, question: scope.dataset.lavishQuestion, key: [scope.dataset.lavishQuestion, el.name, el.type, el.getAttribute("value") ?? ""].join("|") })));
  for (const kind of ["input", "change"]) document.addEventListener(kind, ({ target }) => {
    if (target.closest("[data-lavish-question]")) setTimeout(() => { notes = fields().map(({ el, ...one }) => ({ ...one, value: el.value.slice(0, 2000), checked: /radio|checkbox/.test(el.type) ? el.checked : null })); }, 20);
  });
  addEventListener("message", ({ data }) => {
    for (const one of data.notes ?? []) {
      const { el } = fields().find(({ key }) => key === one.key) ?? fields().find(({ question, index }) => question === one.question && index === one.index) ?? {};
      if (!el) continue;
      if (one.checked === null) el.value = one.value;
      else el.checked = one.checked;
    }
  });`;
const SETTLE = "new Promise((done) => setTimeout(done, 60))";
async function reloadInLavish({ run, reload }) {
  await run(SETTLE);
  const notes = await run("notes");
  await reload();
  await run(`${NOTES} notes = ${JSON.stringify(notes)}; postMessage({ notes }, "*"); ${SETTLE}`);
}

test("after a reload the answers are there, and they stand at the same question", { skip }, async (t) => {
  const page = await browser(t);
  await page.open(`${await serve(t, { one: round(t) })}/one`);
  assert.deepEqual(await page.run(STANDS), FRESH);
  await page.run(BEGUN);
  await page.reload();
  assert.deepEqual(await page.run(STANDS), THERE);
  // What was left to the agent is still left to the agent: nothing asks for it on the way.
  await page.run([press("back"), press("next"), press("next")].join(";"));
  assert.equal((await page.run(STANDS)).at, 3);
  await page.reload();
  assert.equal((await page.run(STANDS)).at, 3);
  assert.match(await page.run('document.querySelector(".given").textContent'), /two\..*Your agent decides\..*Never/s);
});

test("the answers of another draft or an earlier round never appear", { skip }, async (t) => {
  const page = await browser(t);
  const pages = { one: round(t), two: round(t) };
  const url = await serve(t, pages);
  await page.open(`${url}/one`);
  await page.run(BEGUN);
  await page.open(`${url}/two`);
  assert.deepEqual(await page.run(STANDS), FRESH);
  await page.open(`${url}/one`);
  await page.run(BEGUN);
  // The next round comes to the same address.
  const cards = [{ side: "chosen", how: "one", title: "And what about more?", scene: "It is five.", open: "Both.", about: PARTS.get[0], choices: ["one", "two", "three"].map((say, k) => ({ say, for: "Good.", changes: k ? "A line." : "nothing" })) }];
  pages.one = round(t, { round: 2, cards, answered: ANSWERED, where: ["computer"] });
  await page.reload();
  assert.deepEqual(await page.run(STANDS), FRESH);
});

test("what was sent is gone, until it is changed", { skip }, async (t) => {
  const page = await browser(t);
  await page.open(`${await serve(t, { one: round(t) })}/one`);
  // A page that can't send keeps them.
  await page.run([BEGUN, press("next"), press("send")].join(";"));
  await page.reload();
  assert.equal((await page.run(STANDS)).at, 3);
  await page.run([LAVISH, press("send")].join(";"));
  assert.equal(await page.run("sent.length"), 1);
  // Only looking at an answer again does not bring them back.
  await page.run("document.querySelector('[data-edit=\"0\"]').click()");
  await page.reload();
  assert.deepEqual(await page.run(STANDS), FRESH);
  await page.run([LAVISH, BEGUN, press("next"), press("send"), "document.querySelector('[data-edit=\"0\"]').click()", select(0, 2)].join(";"));
  await page.reload();
  assert.deepEqual(await page.run(STANDS), { ...THERE, at: 0, selected: ["c0=2"] });
});

test("in Lavish's sealed frame Lavish brings all of it back, and what was sent stays gone", { skip }, async (t) => {
  const page = await browser(t);
  await page.open(`${await serve(t, { one: round(t) }, true)}/one`);
  assert.equal(await page.run("(() => { try { return typeof sessionStorage; } catch { return 'refused'; } })()"), "refused");
  // Without Lavish's help a reload starts afresh, and the page works.
  await page.run(BEGUN);
  await page.reload();
  assert.deepEqual(await page.run(STANDS), FRESH);
  await page.run(`${NOTES} ${BEGUN}`);
  await reloadInLavish(page);
  assert.deepEqual(await page.run(STANDS), THERE);
  await reloadInLavish(page);
  assert.deepEqual(await page.run(STANDS), THERE, "a second time as well");
  await page.run([LAVISH, press("next"), press("send")].join(";"));
  const [text] = await page.run("sent");
  assert.ok(text.includes(LONG.trim()) && !text.includes("kept"), text);
  await reloadInLavish(page);
  assert.deepEqual(await page.run(STANDS), FRESH);
});

test("the corner turns the sheet over and back, by mouse and by key, and the answers stay", { skip }, async (t) => {
  const page = await browser(t);
  const url = await serve(t, { one: round(t), yes: round(t, { round: 2, cards: [], answered: ANSWERED, where: ["computer"] }) }, true);
  const side = () => page.run(`["front", "back"].filter((one) => document.querySelector('[data-side="' + one + '"]').checkVisibility()).join()`);
  await page.open(`${url}/one`);
  await page.run(`${LAVISH}; ${BEGUN}`);
  assert.equal(await side(), "front");
  // The buttons stay in their row, whatever the back brings with it.
  assert.ok(await page.run(`(() => {
    const row = document.querySelector(".card .move").getBoundingClientRect();
    return [...document.querySelectorAll(".card .move button")].filter((one) => !one.hidden).map((one) => one.getBoundingClientRect()).every((one) => one.top >= row.top && one.bottom <= row.bottom && one.right <= row.right);
  })()`));
  await page.run(TURN);
  assert.equal(await side(), "back");
  assert.deepEqual(await page.run(STANDS), THERE);
  // On the back the questions go on as before.
  await page.run([press("next"), press("send")].join(";"));
  assert.match((await page.run("sent"))[0], /What about start\? two\./);
  // The corner is the first thing that the Tab key reaches, and stays under the finger.
  await page.open(`${url}/yes`);
  await page.key("Tab", 9);
  await page.key("Enter", 13, "\r");
  assert.equal(await side(), "back");
  const back = await page.run('document.querySelector("main .back").innerText');
  for (const one of [PARTS.back.short, "Your tea is ready.", "You brew tea", word("who.decides"), "Is the tea ready?", "how strong it is", "It counts on.", word("loose"), "SKILL.md"]) assert.ok(back.includes(one), `${one}\n${back}`);
  await page.key("Enter", 13, "\r");
  assert.equal(await side(), "front");
});

test("where motion is welcome the sheet really turns, and a second press meanwhile does nothing", { skip }, async (t) => {
  const page = await browser(t, "--mute-audio");
  await page.open(`${await serve(t, { one: round(t) })}/one`);
  assert.equal(await page.run(`${TURN}; ${TURN}; document.querySelector(".leaf").getAnimations().length`), 1);
  await page.run("new Promise((done) => setTimeout(done, 900))");
  assert.deepEqual(await page.run('[document.querySelector("main .back").checkVisibility(), document.querySelector(".leaf").getAnimations().length]'), [true, 0]);
});

test("where it goes is not answered by going on", { skip }, async (t) => {
  const page = await browser(t);
  await page.open(`${await serve(t, { one: round(t, { round: 2, cards: [], answered: ANSWERED }) })}/one`);
  await page.run(LAVISH);
  assert.deepEqual(await page.run(`${press("send")}; ${STANDS}`), FRESH);
  assert.equal(await page.run("sent.length"), 0);
  await page.run(`${select(0, 0)}; ${press("send")}`);
  assert.match((await page.run("sent"))[0], /\[where: computer\]/);
});

test("what is longer than Lavish keeps comes back whole or not at all, never cut", { skip }, async (t) => {
  const page = await browser(t);
  const url = await serve(t, { one: round(t), yes: round(t, { round: 2, cards: [], answered: ANSWERED, where: ["computer"] }) }, true);
  const most = "Tea, and why. ".repeat(2000);
  await page.open(`${url}/one`);
  await page.run(`${NOTES} ${[select(0, 1), press("next"), press("skip"), write("w2", most)].join(";")}`);
  // Lavish says other things too, and that takes nothing from what stands there.
  await page.run(`postMessage({}, "*"); ${SETTLE}`);
  assert.deepEqual(await page.run(STANDS), { ...THERE, written: [most] });
  await reloadInLavish(page);
  assert.deepEqual(await page.run(STANDS), FRESH);
  // It starts afresh from there, and is kept again.
  await page.run(BEGUN);
  await reloadInLavish(page);
  assert.deepEqual(await page.run(STANDS), THERE);
  // The field for changes on the page that asks for the yes is kept the same way.
  await page.open(`${url}/yes`);
  await page.run(`${NOTES} ${write("comment", LONG)}`);
  await reloadInLavish(page);
  assert.deepEqual((await page.run(STANDS)).written, [LONG]);
  await page.run(`${LAVISH}; document.querySelector('button[value="no"]').click()`);
  assert.equal(await page.run("sent.length"), 1);
  await reloadInLavish(page);
  assert.deepEqual((await page.run(STANDS)).written, []);
});

test("all three pages show the five parts whole, and each button sends what it says", { skip }, async (t) => {
  const page = await browser(t);
  const [repo, shared] = [["computer"], ["github"]].map((where) => finished(t, { where }));
  const url = await serve(t, { round: round(t), yes: round(t, { round: 2, cards: [], answered: ANSWERED, where: ["computer"] }), review: made(repo, join(repo, "..", "review.html")), shared: made(shared, join(shared, "..", "review.html")) }, true);
  const click = (value) => page.run(`document.querySelector('button[value="${value}"]').click()`);
  for (const [name, says] of [["round"], ["yes", word("to.build")], ["review", `${word("to.put")} [where: computer]`]]) {
    await page.open(`${url}/${name}`);
    const skill = await page.run('document.querySelector("main article").innerText');
    let at = 0;
    for (const part of [PARTS.line, PARTS.description, ...PARTS.get, ...PARTS.how].map((one) => one.replaceAll("**", ""))) {
      assert.ok(skill.indexOf(part, at) >= at, `${name}: not there, or not in its place: ${part}\n${skill}`);
      at = skill.indexOf(part, at);
    }
    if (!says) continue;
    await page.run(LAVISH);
    // "Not yet" needs a word on what should change.
    await click("no");
    assert.deepEqual(await page.run("sent"), []);
    await page.run(write("comment", "Green tea first."));
    await click("no");
    await page.run(write("comment", ""));
    await click("yes");
    const [no, yes] = await page.run("sent");
    assert.ok(no.startsWith(word("to.skill")) && no.endsWith("Green tea first."), no);
    assert.equal(yes, says);
  }
  // With GitHub the README and its picture are published, so they stand there too.
  await page.open(`${url}/shared`);
  assert.ok(await page.run('document.querySelector("main .gh img").naturalWidth > 0'));
});

test("nothing an agent writes becomes HTML, or changes the page's own words", { skip }, async (t) => {
  const page = await browser(t);
  const evil = '</script><img src="x" onerror="window.hit = 1"><b id="hit">Look</b>';
  const how = [`**Say it.** ${evil}`, ...PARTS.how.slice(1)];
  const back = backFor({ ...PARTS, how }, { short: evil, result: [{ text: evil, by: "agent", note: evil }, { text: evil, by: "you", note: evil }], fails: [{ if: evil, then: evil }], files: [{ path: "SKILL.md", for: evil }] });
  const card = { side: "start", how: "one", title: "What about <i>tea</i>?", scene: evil, open: evil, about: PARTS.get[0], sideName: "Mine", choices: ["one", "two"].map((say, k) => ({ say: `<u>${say}</u>`, for: evil, changes: k ? "A line." : "nothing" })) };
  await page.open(`${await serve(t, { one: round(t, { cards: [card], how, back, lead: "Mine", words: { intro: "Mine" } }) })}/one`);
  await page.run(SETTLE);
  assert.deepEqual(await page.run('[window.hit ?? 0, document.querySelectorAll("main :is(img, i, u, #hit)").length]'), [0, 0]);
  const text = await page.run("document.body.innerText");
  await page.run(TURN);
  assert.ok((await page.run('document.querySelector("main .back").innerText')).includes(evil));
  assert.ok(text.includes(evil) && !text.includes("Mine") && text.includes(word("intro")), text);
});
