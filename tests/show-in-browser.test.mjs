import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { delimiter, dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { ANSWERED, backFor, change, commit, drafted, env, finished, folder, git, json, node, PARTS, read, scripts, word } from "./test-helpers.mjs";
import { KINDS, SIDES } from "../skills/skillful/assets/browser-page/page.js";

const show = (...args) => node("show-in-browser.mjs", ...args);
const dataOf = (html) => JSON.parse(html.match(/<script type="application\/json" id="data">([^]*?)<\/script>/)[1]);
const has = (out, ...all) => all.reduce((from, one) => {
  const at = one instanceof RegExp ? out.slice(from).search(one) : out.indexOf(one, from) - from;
  assert.ok(at >= 0, `not in it, or not in this order: ${one}\n${out}`);
  return from + at;
}, 0);
// The first round: four cards, one for each side.
function withCards(t, where) {
  const draft = drafted(t, where);
  const cards = ["start", "carried", "chosen", "again"].map((side, i) => ({
    side, how: "one", title: `What about ${side}?`, scene: "It is four o'clock.", open: "Both are <fine>.", about: PARTS.get[i % 3],
    choices: ["one", "two", "three"].slice(0, i ? 2 : 3).map((say, k) => ({ say, for: `Good for ${say}`, changes: k ? `It says ${say}.` : "nothing" })),
  }));
  json(draft, "draft.json", { round: 1, cards, answered: [], where: undefined });
  return { draft, cards };
}

test("a question that would teach nothing is refused, with the reason", (t) => {
  const { draft, cards } = withCards(t);
  const [first, second, ...rest] = cards;
  const changing = (...all) => second.choices.map((one, i) => ({ ...one, changes: all[i] }));
  for (const [more, why] of [
    [{ side: "breadth" }, /"side" is one of start, carried, chosen, again/],
    [{ about: "Not in the skill." }, /"about" quotes the line/],
    [{ choices: [second.choices[0], second.choices[0]] }, /two choices say the same/],
    [{ choices: changing("nothing", " ") }, /each choice says in "changes" what would change/],
    [{ choices: changing("The line.", "nothing") }, /the first answer, and only that one, "changes" "nothing"/],
    [{ title: rest[0].title }, /two cards ask the same/],
  ]) {
    json(draft, "draft.json", { cards: [first, { ...second, ...more }, ...rest] });
    assert.match(show(draft).out, why);
  }
});

test("where the skill starts is the first question of round 1, and asked only then", (t) => {
  const { draft, cards } = withCards(t);
  const says = (more, why) => {
    json(draft, "draft.json", more);
    has(show(draft).out, why);
  };
  // It says what to do, not only what is wrong.
  const first = /the first card of round 1 has "side": "start"\. Ask how far back the skill begins, with real points of the conversation/;
  says({ cards: cards.slice(1) }, first);
  says({ cards: [cards[1], cards[0], ...cards.slice(2)] }, first);
  says({ cards: [cards[0], { ...cards[1], side: "start" }, ...cards.slice(2)] }, /card 2: where the skill starts is asked once/);
  says({ cards }, SIDES.start);
  // Where nothing else is open, it is the only one.
  says({ cards: [cards[0]] }, word("count", { round: 1, at: 1, all: 1 }));
  says({ round: 2, answered: ANSWERED, cards: [{ ...cards[0], title: "Still from the start?" }] }, /card 1: where the skill starts is asked once/);
});

test("at most three rounds with six questions, nothing asked twice, and the yes as soon as nothing is open", (t) => {
  const { draft, cards } = withCards(t);
  const many = (n, from = 1) => Array.from({ length: n }, (_, i) => ({ ...cards[i ? 1 + (i % 3) : from], title: `Question number ${i + 1}?` }));
  const says = (more, why) => {
    json(draft, "draft.json", more);
    has(show(draft).out, why);
  };
  says({ cards: many(6, 0) }, word("count", { round: 1, at: 6, all: 6 }));
  says({ cards: many(7, 0) }, /7 cards in this round; 6 are the most/);
  says({ round: 2 }, /"round" is 1 while nothing is answered/);
  says({ answered: ANSWERED, cards: [{ ...cards[1], title: `${ANSWERED[1].card.toUpperCase()}?` }] }, /asked in an earlier round, and is settled/);
  // Where it goes is not one of the six, and is asked from round 2 on until they have said it.
  says({ cards: many(6) }, `${word("count", { round: 2, at: 7, all: 7 })}. ${word("side.where")}`);
  says({ cards: [], answered: ANSWERED.slice(0, 2) }, word("where.title"));
  says({ where: ["claude"] }, /"where" is a list of one or more of computer, github, public/);
  says({ where: ["computer"] }, word("yes.title"));
  says({ round: 3, cards: many(1) }, word("count", { round: 3, at: 1, all: 1 }));
  says({ round: 4 }, /3 rounds of cards are the most/);
  says({ cards: [] }, word("yes.title"));
  says({ line: "{{line}}" }, /still to be written/);
});

test("whether it stays a skill is one card before all others, resting on their own answer", (t) => {
  const { draft, cards } = withCards(t);
  const instead = { kind: "rule", why: "It holds every time, and nobody has to ask.", answer: ANSWERED[1].answer, gain: "It is always on.", lose: "You can't call it." };
  const says = (more, why) => {
    json(draft, "draft.json", { round: 2, cards: [{ ...cards[1], title: "Is one more enough?" }], answered: ANSWERED, where: ["computer"], ...more });
    has(show(draft).out, ...[why].flat());
  };
  const kept = { side: "instead", card: word("instead.rule"), answer: word("instead.no"), by: "person" };
  says({ instead }, [`${word("count", { round: 2, at: 1, all: 2 })}. ${word("side.instead")}`, word("instead.rule"), "Yes to carried.", instead.gain, instead.lose, word("instead.rule.yes"), word("instead.no"), word("count", { round: 2, at: 2, all: 2 })]);
  says({ instead: { ...instead, answer: "Yes." } }, /one of their own answers, letter for letter/);
  says({ instead, answered: ANSWERED.map((one) => ({ ...one, by: "agent" })) }, /one of their own answers/);
  says({ instead: { ...instead, lose: "" } }, /what they "gain" and "lose"/);
  says({ instead: { ...instead, kind: "poem" } }, /"kind" under "instead" is one of rule, automation/);
  says({ instead, round: 1, answered: [], cards }, /comes after the first round/);
  // Where it goes is no question while that is open, nor once it is something else.
  const decided = (answer) => [...ANSWERED, { ...kept, answer }];
  const open = { cards: [], where: undefined, instead: undefined };
  says({ ...open, instead }, `\n\n${word("side.instead")}: `);
  says({ ...open, round: 3, answered: decided(word("instead.no")) }, `\n\n${word("side.where")}: `);
  for (const kind of KINDS) says({ ...open, round: 3, answered: decided(word(`instead.${kind}.yes`)) }, [/: teatime\n/, word("yes.title.other")]);
  says({ instead, answered: [...ANSWERED, kept] }, /they have decided/);
});

test("the line says one thing, a step has two short sentences at most, and a point of what they get has one", (t) => {
  const { draft } = withCards(t);
  const says = (more) => {
    json(draft, "draft.json", { ...PARTS, back: backFor({ ...PARTS, ...more }), ...more });
    return show(draft);
  };
  // What it can all be used for is a second thought, in the line and where the description begins.
  for (const loose of ["whatever", "anything", "Everything"]) {
    assert.match(says({ line: `Times tea and ${loose} you brew.` }).out, new RegExp(`"line" says "${loose}".* not what it can all be used for`));
    assert.match(says({ description: `Times ${loose} they brew. Use when the user says 'time my tea'.` }).out, new RegExp(`"description" says "${loose}"`));
  }
  assert.equal(says({ line: PARTS.line, description: "Times tea. Use when the user asks for anything about tea." }).code, 0);
  // The verb of the name is the verb of the line. Only a name without one names another, in one word.
  const verb = (name, line, other) => says({ name, line, verb: other });
  assert.match(verb("tea-timer", "Tells you that the pot is ready.").out, /the line doesn't use the verb of the name "tea-timer"\. .*another name/);
  // A reason is no way out, and the word must stand in the line.
  assert.match(verb("harbor", "Collects your notes.", "The name holds no verb.").out, /"verb" is one word/);
  assert.match(verb("harbor", "Collects your notes.", "keep").out, /the line doesn't use "keep"/);
  const told = verb("harbor", "Collects your notes.", "collect");
  assert.equal(told.code, 0, told.out);
  assert.equal(verb("harbor", "Räumt deine Notizen auf.", "räumen").code, 0);
  for (const [name, line] of [["tea-timer", "Times your brew."], ["copyist", "Copies slips into a table."], ["type-up", "Types up your recordings."]]) assert.equal(verb(name, line).code, 0, name);
  json(draft, "draft.json", PARTS);
  const [first, ...rest] = PARTS.how;
  const long = says({ how: [`${first} It rings at 4.30 p.m. sharp.`, ...rest] }).out;
  // It says which one, and what to do.
  assert.match(long, /"how", point 1 has 3 sentences; two are the most\. .*instructions of the finished skill/);
  assert.match(says({ get: [...PARTS.get.slice(0, 2), "**Quiet** - it never rings. Not even once!"] }).out, /"get", point 3 has 2 sentences after the dash; one is the most/);
  const points = (n) => Array.from({ length: n }, (_, i) => `**Tea ${i}** - it is ready.`);
  assert.match(says({ get: points(6) }).out, /"get" has 6 points; five are the most\. Keep what matters most to the person/);
  assert.doesNotMatch(says({ get: points(5) }).out, /are the most/);
  const words = (n) => Array(n).fill("tea").join(" ");
  assert.match(says({ how: [`**Pour.** ${words(25)}.`, ...rest] }).out, /"how", point 1 has 26 words; 25 are the most\. .*leave out/);
  assert.match(says({ get: [`**Tea** - ${words(21)}.`, ...PARTS.get.slice(1)] }).out, /"get", point 1 has 21 words after the dash; 20 are the most/);
  assert.doesNotMatch(says({ how: [`**Pour.** ${words(24)}.`, ...rest], get: [`**Tea** - ${words(20)}.`, ...PARTS.get.slice(1)] }).out, /are the most/);
  assert.equal(says({ get: PARTS.get, how: ["**Is it ready?** Tea at 4.30 p.m. is ready in 3.5 minutes.", ...rest] }).code, 0);
});

test("nothing is answered in the person's name without saying who it was", (t) => {
  const draft = drafted(t);
  json(draft, "draft.json", { answered: [{ side: "again", card: "What about an empty kettle?", answer: "It stops." }] });
  assert.match(show(draft).out, /"by": "person", or "agent" when they let you decide/);
});

// A script that is used from end to end: in the diagram, as a keeper, and with its command.
const SCRIPT = "scripts/ring.sh";
const withScript = () => {
  const back = backFor(PARTS, { files: [{ path: "SKILL.md", for: "what every agent reads" }, { path: SCRIPT, for: "rings once", does: ["waits", "rings the bell"] }], commands: [{ run: "ring.sh --after 3", says: "that it has rung" }] });
  back.ways[0].steps[2] = { who: SCRIPT, does: "Rings once.", stops: "a second ring" };
  back.ways[0].steps[1].held = { by: SCRIPT, stops: "ringing before three minutes" };
  back.ways.push({ when: "Every day at four", steps: [
    { who: "itself", on: [{ on: "Mac", name: "launchd" }, { on: "Windows", name: "Task Scheduler" }, { on: "Linux", name: "systemd" }], does: "Starts ring.sh at four.", set: "your agent, once", asleep: "It rings on waking.", off: "It doesn't ring." },
    { who: SCRIPT, does: "Rings, as above." }, { who: "The bell", does: "Is heard." }] });
  back.outside = [{ name: "The bell", is: "The bell in your kitchen.", how: "The script rings it." }];
  back.keeps[0].by = [{ who: SCRIPT, how: "rings once and stops" }];
  return back;
};

test("a back that isn't true of the plan, or that the page can't be drawn from, is refused", (t) => {
  const draft = drafted(t);
  const says = (spoil) => {
    const back = withScript();
    spoil(back);
    json(draft, "draft.json", { ...PARTS, back });
    return show(draft);
  };
  for (const [spoil, why] of [
    [(b) => { b.keeps.pop(); }, /Pour/],
    [(b) => { b.keeps[1].line = "**Any tea** - only green."; }, /only green/],
    [(b) => { b.keeps[0].by[0].who = "scripts/bell.sh"; }, /scripts\/bell\.sh/],
    [(b) => { b.outside = []; }, /The bell/],
    [(b) => { b.commands[0].run = "bell.sh"; }, /bell\.sh/],
    [(b) => { b.ways[0].steps[1].held.by = "The bell"; }, /Is the tea ready.*held/],
    [(b) => { delete b.ways[0].steps[1].held; }, /held/],
    // What starts by itself has its real name.
    [(b) => { b.ways[1].steps.shift(); }, /scripts\/ring\.sh/],
    [(b) => { b.ways[1].steps[0].on.splice(1, 1); }, /Windows/],
    [(b) => { delete b.ways[1].steps[0].asleep; }, /asleep/],
    [(b) => { delete b.fails; }, /fails/],
    // An empty part, a script that only a sentence names, and an agent that seems to be held where nothing holds it.
    [(b) => { b.ways = []; }, /ways/],
    [(b) => { b.ways[0].steps = []; }, /steps/],
    [(b) => { b.setup = [{ who: "agent", does: "Runs copy.sh once." }]; }, /copy\.sh/],
    [(b) => { b.ways[0].steps[0].stops = "a second tea"; }, /Say which tea.*stops/],
    [(b) => { b.ways[0].steps[0].on = [{ on: "Mac", name: "launchd" }]; }, /Say which tea.*itself/],
  ]) {
    const { code, out } = says(spoil);
    assert.equal(code, 1, out);
    assert.match(out, why);
  }
  // What an app stops says nothing about the agent.
  assert.equal(says((b) => { delete b.ways[0].steps[1].held; b.ways[0].steps[2] = { who: "The bell", does: "Rings.", stops: "a second ring" }; }).code, 0);
  has(says(() => {}).out, word("back.short"), "Your tea is ready.", "You brew tea", `${word("who.decides")} Is the tea ready?`, `${word("aside.free")} how strong it is`, `${word("aside.no")} It counts on.`, `ring.sh ${word("held")} ringing before`, "ring.sh: Rings once.", "launchd (Mac), Task Scheduler (Windows), systemd (Linux): Starts ring.sh", `${word("aside.off")} It doesn't ring.`, "The bell - The bell in your kitchen.", "The computer sleeps", "rings the bell", "One ring", "ring.sh: rings once and stops", "scripts/", "ring.sh --after 3");
});

test("after the build the back is compared with the files that are there, and what differs from the yes is named", (t) => {
  const repo = finished(t);
  const page = join(repo, "..", "review.html");
  const told = (back) => json(repo, ".git/skillful/draft.json", { back });
  const ring = join(repo, "skills/teatime", SCRIPT);
  told(withScript());
  assert.match(show(repo, page).out, /names scripts\/ring\.sh, which is not in the skill/);
  mkdirSync(dirname(ring));
  writeFileSync(ring, "echo ring\n");
  change(repo, "skills/teatime/SKILL.md", "## Steps\n", `## Steps\n\nRun \`${SCRIPT}\`.\n`);
  commit(repo);
  const { code, out } = show(repo, page);
  assert.equal(code, 0, out);
  assert.match(out, /it now says : \(on the back\) .*ring\.sh: rings once and stops/);
  told(PARTS.back);
  assert.match(show(repo, page).out, /doesn't name scripts\/ring\.sh, which is in the skill/);
});

test("the finished skill is shown only after the check, as its files say it, and what differs from the yes is named", (t) => {
  const repo = finished(t);
  const page = join(repo, "..", "review.html");
  change(repo, "skills/teatime/SKILL.md", "brews tea.", "brews green tea.");
  assert.match(show(repo, page).out, /the check fails/);
  commit(repo);
  // Inside the repository the page would be shared with the skill.
  assert.match(show(repo, join(repo, "review.html")).out, /would become a part of the skill/);
  const { code, out } = show(repo, page);
  assert.equal(code, 0, out);
  const now = "Times tea. Use when the user brews green tea. Not for coffee.";
  assert.ok(out.includes(`they approved: ${PARTS.description}\nit now says : ${now}\n`), out);
  assert.ok(read(join(repo, ".."), "review.html").includes(now));
  assert.equal(git(repo, "status", "--porcelain"), "");
});

test("a page that is refused ends the command at once: nothing is sent, and nobody waits on the old page", { skip: process.platform === "win32" }, (t) => {
  // In place of npx a program that writes down how it was called, and answers as the person would.
  const place = folder(t);
  writeFileSync(join(place, "npx"), `#!/bin/sh\necho "$*" >> "${join(place, "calls")}"\necho their answers\nexit 7\n`, { mode: 0o755 });
  const calls = () => (existsSync(join(place, "calls")) ? readFileSync(join(place, "calls"), "utf8").trim().split("\n") : []);
  const wait = (...args) => spawnSync(process.execPath, [join(scripts, "show-in-browser.mjs"), ...args], { encoding: "utf8", env: { ...env, PATH: `${place}${delimiter}${env.PATH}` }, timeout: 60_000 });
  const page = join(place, "the draft.html");
  const reply = join(place, "reply.md");
  writeFileSync(reply, "Worked in.");

  const { draft, cards } = withCards(t);
  assert.equal(show(draft, page).code, 0);
  const old = readFileSync(page, "utf8");
  const second = (scene) => json(draft, "draft.json", { round: 2, answered: ANSWERED.slice(0, 1), cards: [{ ...cards[1], title: "Is this new?", scene }] });
  second("");
  const refused = wait(draft, page, "--wait", "--reply", reply);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /it needs "title", "scene" and "open"/);
  assert.deepEqual(calls(), []);
  assert.equal(readFileSync(page, "utf8"), old);

  second("It is four o'clock.");
  const waited = wait(draft, page, "--wait", "--reply", reply);
  assert.deepEqual(calls(), [`-y --prefer-offline lavish-axi@latest poll ${page} --agent-reply-file ${reply}`]);
  assert.match(waited.stdout, /their answers/);
  assert.equal(waited.status, 7);
  assert.equal(dataOf(readFileSync(page, "utf8")).round, 2);

  // What could change their yes is told before anybody waits for it.
  const repo = finished(t);
  const same = wait(repo, page, "--wait");
  assert.equal(calls().length, 2, same.stderr);
  assert.equal(calls()[1], `-y --prefer-offline lavish-axi@latest poll ${page}`);
  change(repo, "skills/teatime/SKILL.md", "brews tea.", "brews green tea.");
  commit(repo);
  const other = wait(repo, page, "--wait");
  assert.ok(other.stderr.includes(`Then: npx -y --prefer-offline lavish-axi@latest poll "${page}"\n`), other.stderr);
  assert.equal(calls().length, 2);
});
