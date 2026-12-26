import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { ANSWERED, backFor, change, commit, drafted, finished, git, json, node, PARTS, read, word } from "./test-helpers.mjs";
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

test("a line in front without a keeper, a script that is not there and a file nobody uses are refused, by both checks", (t) => {
  const draft = drafted(t);
  const says = (spoil) => {
    const back = withScript();
    const other = spoil(back);
    json(draft, "draft.json", { ...PARTS, back: other === null ? undefined : back });
    const both = [show(draft), node("check-before-sharing.mjs", "--draft", draft)];
    assert.equal(both[0].code, both[1].code, both.map((one) => one.out).join("\n"));
    return both.map((one) => one.out);
  };
  for (const [spoil, why] of [
    [() => null, /"back" is missing/],
    [(b) => { b.keeps.pop(); }, /nothing keeps this line of the front.*Pour/],
    [(b) => { b.keeps[1].line = "**Any tea** - only green."; }, /letter for letter/],
    [(b) => { b.keeps[0].by = []; }, /"by" is a list of one or two/],
    [(b) => { b.keeps[0].by[0].who = "scripts/bell.sh"; }, /scripts\/bell\.sh, which is not in "files"/],
    [(b) => { b.keeps[0].by[0].who = "The horn"; }, /"The horn" is not among those in "ways"/],
    [(b) => { b.commands[0].run = "bell.sh"; }, /runs no script that is in "files"/],
    [(b) => { b.commands = []; }, /none runs scripts\/ring\.sh/],
    [(b) => { b.files.push({ path: "references/teas.md", for: "how long each takes" }); }, /nobody uses references\/teas\.md/],
    [(b) => { b.setup = [{ who: "agent", does: "Copies teas.md." }]; }, /names teas\.md, which is not there/],
    [(b) => { delete b.ways[0].steps[1].free; }, /what the agent may choose there/],
    [(b) => { b.ways[0].steps[1].held.by = "The bell"; }, /the script that holds the agent there/],
    [(b) => { b.ways[0].steps[1].held.stops = ""; }, /what the script doesn't let the agent do/],
    [(b) => { b.ways[0].steps[1].decides = "It is ready."; }, /with a question mark/],
    [(b) => { b.ways[0].steps[2].decides = "Is it hot?"; }, /only the agent "decides"/],
    [(b) => { b.ways[0].steps[1] = { who: "agent", does: "Counts." }; }, /shows nothing that the agent "decides"/],
    [(b) => { b.ways[0].steps[0].stops = "coffee"; }, /only a script or an app "stops"/],
    // What starts it by itself is named as what it really is.
    [(b) => { b.outside = []; }, /says nothing about "The bell"\. Name what it really is/],
    [(b) => { b.ways[1].steps.shift(); }, /who or what starts scripts\/ring\.sh\?/],
    [(b) => { delete b.ways[1].steps[0].on; }, /what starts it there, such as launchd on a Mac, Task Scheduler on Windows/],
    [(b) => { b.ways[1].steps[0].on.splice(1, 1); }, /names Mac and Linux, but not all of Mac, Windows and Linux/],
    [(b) => { delete b.ways[0].steps[1].no; }, /can be answered with a no/],
    [(b) => { delete b.ways[0].steps[1].held; }, /Put that into "held" at the decision it limits/],
    [(b) => { delete b.ways[1].steps[0].set; }, /who sets it up/],
    [(b) => { delete b.ways[1].steps[0].asleep; }, /if the computer sleeps/],
    [(b) => { delete b.ways[1].steps[0].off; }, /if the computer is off/],
    [(b) => { delete b.files[1].does; }, /one to five things that this script does/],
    [(b) => { b.short = "tea ".repeat(41); }, /41 words; 40 are the most/],
  ]) for (const out of says(spoil)) assert.match(out, why);
  // All of them are named at once.
  assert.match(says((b) => { b.keeps.pop(); b.commands = []; })[0], /nothing keeps[^]*none runs/);
  const [text] = says(() => {});
  has(text, word("back.short"), "Your tea is ready.", "You brew tea", `${word("who.decides")} Is the tea ready?`, `${word("aside.free")} how strong it is`, `${word("aside.no")} It counts on.`, `ring.sh ${word("held")} ringing before`, "ring.sh: Rings once.", `${word("aside.stops")} a second ring`, "launchd (Mac), Task Scheduler (Windows), systemd (Linux): Starts ring.sh", `${word("aside.set")} your agent, once`, `${word("aside.asleep")} It rings on waking.`, `${word("aside.off")} It doesn't ring.`, "The bell - The bell in your kitchen.", "The computer sleeps", "ring.sh", "rings the bell", "One ring", "ring.sh: rings once and stops", word("back.setup.none"), "scripts/", "ring.sh --after 3");
});

test("after the build the back is compared with the files that are there, and what differs from the yes is named", (t) => {
  const repo = finished(t);
  const page = join(repo, "..", "review.html");
  const told = (back) => json(repo, ".git/skillful/draft.json", { back });
  const ring = join(repo, "skills/teatime", SCRIPT);
  told(withScript());
  assert.match(show(repo, page).out, /FAIL .*names scripts\/ring\.sh, which is not in the skill/);
  mkdirSync(dirname(ring));
  writeFileSync(ring, "echo ring\n");
  change(repo, "skills/teatime/SKILL.md", "## Steps\n", `## Steps\n\nRun \`${SCRIPT}\`.\n`);
  commit(repo);
  const { code, out } = show(repo, page);
  assert.equal(code, 0, out);
  assert.match(out, /it now says : \(on the back\) .*ring\.sh: rings once and stops/);
  told(PARTS.back);
  assert.match(show(repo, page).out, /FAIL .*scripts\/ring\.sh is in the skill, and the back of the page doesn't name it/);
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
