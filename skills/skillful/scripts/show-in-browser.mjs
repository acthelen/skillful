#!/usr/bin/env node
// show-in-browser.mjs - make the page on which the person decides.
//
// usage: node show-in-browser.mjs FOLDER [PAGE.html [--wait [--reply FILE]]]
//
// --wait then waits with Lavish for the answers, and with --reply first sends what is in FILE. A page
//   that is refused ends the command with the reason: nothing is sent, and nothing waits on an old page.
//
// FOLDER is a draft from create-skill-files.mjs: shows one round of its draft.json: the
//   skill in five parts (name, line, description, get, how) and beside it the cards, one at a
//   time, or, when no card is left, the final review, which asks whether to build. On the back of
//   the five parts stands how the skill is built (back).
// FOLDER is a finished repository: shows the same five parts as its files now say them, with GitHub
//   also the README and its picture, and asks whether to install it. It runs
//   check-before-sharing.mjs first and stops when that fails. What the person can't see on the
//   page it says here: every line that differs from what they approved, and what the check wants
//   looked at. Tell them in the chat what of it could change their yes.
//
// The page is assets/browser-page/page.html with style.css and page.js, the same for everybody.
// Without PAGE.html it prints the same as text. Without --wait it sends nothing anywhere.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import { backInWords, INSIDE, KINDS, PLACES, prepare, ROUNDS, SIDES, wordsOf } from "../assets/browser-page/page.js";

const here = dirname(fileURLToPath(import.meta.url));
function stop(message) {
  console.error(`show-in-browser: ${message}`);
  process.exit(1);
}
let parsed;
try {
  parsed = parseArgs({ allowPositionals: true, options: { wait: { type: "boolean" }, reply: { type: "string" } } });
} catch (error) {
  stop(error.message);
}
const [given, target, ...rest] = parsed.positionals;
const { wait, reply } = parsed.values;
if (!given || rest.length || (wait && !target) || (reply !== undefined && !wait)) stop("usage: node show-in-browser.mjs FOLDER [PAGE.html [--wait [--reply FILE]]]");
if (reply !== undefined && !existsSync(reply)) stop(`there is no reply in ${reply}`);
const folder = resolve(given);
const read = (file) => (existsSync(join(folder, file)) ? readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n") : "");
const json = (path) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    return stop(`cannot read ${path}: ${error.message}`);
  }
};
const unwritten = (text) => text.match(/\{\{[^{}]*\}\}/)?.[0];
const isDraft = existsSync(join(folder, "draft.json"));
const readme = isDraft ? "" : read("README.md");
// Only a skill that goes to GitHub has a README; the name stands in the draft they said yes to.
const kept = isDraft ? "" : resolve(folder, spawnSync("git", ["-C", folder, "rev-parse", "--git-path", "skillful"], { encoding: "utf8" }).stdout?.trim() || ".git/skillful");
const name = isDraft ? json(join(folder, "draft.json")).name : existsSync(join(kept, "draft.json")) ? json(join(kept, "draft.json")).name : readme.match(/^<h1 align="center">\/([a-z0-9-]+)<\/h1>/)?.[1];
if (!name) stop(isDraft ? 'draft.json: "name" is the proposed name' : `${folder} has no .git/skillful/draft.json, so it was not made by create-skill-files.mjs`);
// The points of a part of the README, as the five parts have them.
const POINT = /^(?:[-*]|\d+\.) /;
const points = (title) => (readme.split(`\n## ${title}\n`)[1]?.split("\n## ")[0].split("\n") ?? []).filter((one) => POINT.test(one)).map((one) => one.replace(POINT, ""));
const TYPES = { ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
const image = (file) => `data:${TYPES[extname(file)]};base64,${readFileSync(join(folder, file)).toString("base64")}`;
const picture = readme.match(/<img [^>]*src="([^"]+)"/)?.[1];
const images = picture && TYPES[extname(picture)] && existsSync(join(folder, picture)) ? { [picture]: image(picture) } : {};
// So that it doesn't take the person long: this many cards at most in a round, and ROUNDS at most.
const CARDS = 6;
const checkPlaces = (where) => {
  if (!Array.isArray(where) || !where.length || where.some((one) => !PLACES.includes(one))) stop(`draft.json: "where" is a list of one or more of ${PLACES.join(", ")}`);
};
const asset = (file) => readFileSync(join(here, "..", "assets", "browser-page", file), "utf8");
const word = wordsOf([...asset("page.html").matchAll(/data-word="([^"]+)"[^>]*>([^<]*)</g)].map((one) => one.slice(1)));

// Who gave an answer stands beside it, so that an agent's answer is never shown as the person's.
const checkAnswers = (answered) => {
  if (answered.some((one) => !one.card || ![...Object.keys(SIDES), "instead"].includes(one.side) || !one.answer || !["person", "agent"].includes(one.by))) stop('draft.json: each entry of "answered" says "card", "side", "answer", and "by": "person", or "agent" when they let you decide or you answered it yourself');
};

// --- the hypotheticals ------------------------------------------------------
// The skill as they read it: five parts, in words for somebody who has never seen a repository.
function partsOf({ name, verb, line, description, get, how }) {
  if (![line, description].every((one) => typeof one === "string" && one.trim() && !one.includes("\n"))) stop('draft.json: "line" says in one line what the skill does, and "description" is letter for letter the one that SKILL.md will have');
  if (line.length > 120) stop(`draft.json: "line" has at most 120 characters, not ${line.length}`);
  if (description.length > 1024 || /[<>]/.test(description)) stop('draft.json: "description" has at most 1024 characters, and no < or >');
  // The same beginning, but for the last two letters: "copyist" and "Copies".
  const stems = (text) => (text.toLowerCase().match(/\p{L}{3,}/gu) ?? []).map((one) => one.replaceAll("y", "i"));
  const akin = (a, b) => b.startsWith(a.slice(0, Math.max(3, Math.min(a.length, b.length) - 2)));
  const uses = (words) => stems(words).some((one) => stems(line).some((other) => akin(one, other)));
  if (!uses(name)) {
    if (!verb) stop(`draft.json: the line doesn't use the verb of the name "${name}". Use it in all five parts, also when the skill does more, or milder things, than the word first makes one think of. If it says something plainly untrue of the skill, propose another name. Only if the name holds no verb at all, put the one you took instead into "verb"`);
    if (!/^\p{L}{3,}$/u.test(verb)) stop('draft.json: "verb" is one word, the verb that the line uses because the name holds none. It is no place for a reason');
    if (!uses(verb)) stop(`draft.json: the line doesn't use "${verb}", the word in "verb"`);
  }
  for (const [slot, list] of [["get", get], ["how", how]]) {
    if (Array.isArray(list) && list.length > 5) stop(`draft.json: "${slot}" has ${list.length} points; five are the most. Keep what matters most to the person, and don't squeeze two into one`);
    if (!Array.isArray(list) || list.length < 3 || list.some((one) => typeof one !== "string" || !one.trim() || one.includes("\n"))) stop(`draft.json: "${slot}" is a list of three to five points, each on one line and without a bullet or number`);
  }
  // A period inside "4.30 p.m. sharp" ends no sentence.
  const split = (text) => text.replaceAll("**", "").split(/(?<=[.!?]["')]*)\s+(?!\p{Ll})/u).filter((one) => one.trim());
  const sentences = (text) => split(text).length;
  for (const [slot, text] of [["line", line], ["description", split(description)[0]]]) {
    const loose = text.match(/\b(?:whatever|anything|everything)\b/i)?.[0];
    if (loose) stop(`draft.json: "${slot}" says "${loose}". Say the one thing that the skill does, not what it can all be used for`);
  }
  const LEAVE = "One sentence says one thing: leave out the rest, or put it into the instructions of the finished skill";
  const short = (slot, i, text, most, long, where = "") => {
    const [n, words] = [sentences(text), text.replaceAll("**", "").split(/\s+/).filter(Boolean).length];
    if (n > most) stop(`draft.json: "${slot}", point ${i + 1} has ${n} sentences${where}; ${most === 1 ? "one is" : "two are"} the most. ${LEAVE}`);
    if (words > long) stop(`draft.json: "${slot}", point ${i + 1} has ${words} words${where}; ${long} are the most. ${LEAVE}`);
  };
  get.forEach((one, i) => short("get", i, one.split(/\*\* - /).slice(1).join(" - "), 1, 20, " after the dash"));
  how.forEach((one, i) => short("how", i, one, 2, 25));
  return [line, description, ...get, ...how].join("\n");
}
const like = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function cardsOf(beside, parts) {
  const asked = (beside.answered ?? []).map((one) => like(one.card));
  const bad = (i, why) => stop(`draft.json, card ${i + 1}: ${why}`);
  const cards = beside.cards ?? [];
  cards.forEach((card, i) => {
    if (!Object.hasOwn(SIDES, card.side)) bad(i, `"side" is one of ${Object.keys(SIDES).join(", ")}`);
    if (![card.title, card.scene, card.open].every((one) => typeof one === "string" && one.trim())) bad(i, 'it needs "title", "scene" and "open"');
    // Every card has the same shape, so that it reads the same whoever the agent is.
    if (!/^.{1,60}\?$/.test(card.title)) bad(i, `"title" is a question of at most 60 characters: ${card.title}`);
    if (card.scene.length > 500) bad(i, `"scene" is one situation in two or three sentences, not ${card.scene.length} characters`);
    if (card.open.length > 200) bad(i, `"open" says in a sentence or two why this isn't obvious, not in ${card.open.length} characters`);
    for (const { say = "", for: why = "" } of card.choices ?? []) {
      if (say.length > 40 || /[.!:]$/.test(say)) bad(i, `"say" is two to six words without a period: ${say}`);
      if (why.length > 100) bad(i, `"for" has at most 100 characters: ${why}`);
    }
    if (!card.about || !parts.includes(card.about)) bad(i, `"about" quotes the line of the five parts that it asks about, letter for letter: ${card.about ?? "it is missing"}`);
    if (asked.includes(like(card.title))) bad(i, `this was asked in an earlier round, and is settled: ${card.title}`);
    if (!["one", "any"].includes(card.how)) bad(i, '"how" is "one" when the answers exclude each other, "any" when several can be true');
    const most = card.how === "one" ? 3 : 5;
    if (!(card.choices?.length >= 2 && card.choices.length <= most)) bad(i, `two to ${most} choices`);
    for (const one of card.choices) if (!one.say || !one.for) bad(i, 'each choice has "say" and "for" (the best that can be said for it)');
    if (new Set(card.choices.map((one) => like(one.say))).size !== card.choices.length) bad(i, "two choices say the same");
    // Whoever agrees with what is written finds it as the first answer.
    if (card.choices.some((one) => typeof one.changes !== "string" || !one.changes.trim())) bad(i, 'each choice says in "changes" what would change in the five parts');
    if (card.choices.some((one, k) => (like(one.changes) === "nothing") !== (k === 0))) bad(i, 'the first answer, and only that one, "changes" "nothing": it is what the line says now, a little fuller');
  });
  if (new Set(cards.map((card) => like(card.title))).size !== cards.length) stop("draft.json: two cards ask the same");
  // Where the skill starts is confirmed once, before everything else.
  if (beside.round === 1 && cards[0]?.side !== "start") stop('the first card of round 1 has "side": "start". Ask how far back the skill begins, with real points of the conversation as answers, the first as it is written now');
  const again = cards.findIndex((one, i) => one.side === "start" && (i || beside.round > 1));
  if (again >= 0) bad(again, 'where the skill starts is asked once, as the first card of round 1');
  return cards.map((card) => ({ ...card, choices: card.choices.map(({ changes, ...one }) => one) }));
}
// The back of the five parts, how the skill is built. Refused is what the page can't be drawn without, and
// what isn't true of the plan. How it is written is up to the guide.
function checkBack({ back, get, how }) {
  const bad = (why) => stop(`draft.json, "back": ${why}. Every slot, and an example: references/planning-how-it-is-built.md`);
  if (!back) bad("it is missing: how the skill is built");
  const need = (at, one, ...slots) => { for (const slot of slots) if (typeof one?.[slot] !== "string" || !one[slot].trim()) bad(`${at} needs "${slot}"`); };
  const list = (at, all, ...slots) => {
    if (!Array.isArray(all) || !(all.length || ['"outside"', '"setup"', '"commands"'].includes(at))) bad(`${at} is a list, with at least one entry`);
    all.forEach((one, i) => need(`${at}, entry ${i + 1},`, one, ...slots));
    return all;
  };
  need("it", back, "short");
  const paths = list('"files"', back.files, "path", "for").map((one) => one.path);
  const scripts = back.files.filter((one) => one.path.startsWith("scripts/")).map((one) => (Array.isArray(one.does) && one.does.length ? one.path : bad(`${one.path} needs "does", the list of what it does`)));
  const apps = list('"outside"', back.outside, "name", "is", "how").map((one) => one.name);
  // Whoever does something is there.
  const who = (at, one) => { if (!["you", "agent", ...paths, ...apps].includes(one)) bad(`${at} names "${one}". That is neither "you" nor "agent", and stands neither in "files" nor in "outside"`); };
  for (const one of list('"result"', back.result, "text", "by", "note")) who('"result"', one.by);
  for (const one of list('"setup"', back.setup, "who", "does")) who('"setup"', one.who);
  list('"fails"', back.fails, "if", "then");
  for (const { run } of list('"commands"', back.commands, "run", "says")) if (!scripts.some((path) => run.split(/\s+/).some((part) => basename(part) === basename(path)))) bad(`the command "${run}" runs no script that is in "files"`);
  // Every line in front has what keeps it.
  for (const { line, by } of list('"keeps"', back.keeps, "line")) {
    if (![...get, ...how].includes(line)) bad(`"keeps" has a line that is not in front, letter for letter: ${line}`);
    for (const one of list(`"by" of "${line}"`, by, "who", "how")) who('"keeps"', one.who);
  }
  for (const line of [...get, ...how]) if (!back.keeps.some((one) => one.line === line && one.by.length)) bad(`nothing keeps this line of the front. Say what does, reword the line, or give it a script: ${line}`);
  for (const { steps } of list('"ways"', back.ways, "when")) {
    list('"steps"', steps, "who").forEach((step, i) => {
      const at = `the step "${step.decides ?? step.does}"`;
      need(at, step, ...(step.who === "itself" ? ["does", "set", "asleep", "off"] : step.decides ? ["decides", "free"] : ["does"]));
      if (step.decides && step.who !== "agent") bad(`${at}: only the agent decides`);
      if (step.held && !scripts.includes(step.held.by)) bad(`${at}: "held" names in "by" a script from "files"`);
      if (step.held) need(at, step.held, "stops");
      if (step.stops && ["you", "agent"].includes(step.who)) bad(`${at} has "stops", and only a script or an app stops something. What the agent weighs is a step with "decides"`);
      if (step.on && step.who !== "itself") bad(`${at} has "on", and "who" is not "itself"`);
      if (step.who !== "itself") {
        who(at, step.who);
        // What nobody starts has a name on each kind of computer.
        if (!i && !["you", "agent"].includes(step.who)) bad(`who or what starts ${step.who}? A way begins with "you", with an "agent" that is open, or with "itself"`);
      } else {
        const on = list(`"on" of ${at}`, step.on, "on", "name").map((one) => one.on).join();
        const systems = [/mac/i, /windows/i, /linux/i].filter((one) => one.test(on)).length;
        if (!on || (systems && systems < 3)) bad(`${at}: "on" says what starts it on a Mac, on Windows and on Linux, or which service does. Where it isn't possible, say so there`);
      }
    });
    // Otherwise the page would say that only the instructions hold the agent.
    const first = steps.findIndex((one) => one.decides);
    if (first >= 0 && !steps.some((one) => one.held) && steps.slice(first).some((one) => one.stops && scripts.includes(one.who))) bad('a script "stops" something after the agent has decided. Put that into "held" at the decision it limits');
  }
  // A script that only a sentence names is there, too.
  for (const one of JSON.stringify(back).match(/[\w-]+\.(?:sh|mjs|cjs|py|rb|pl)\b/g) ?? []) if (!paths.some((path) => basename(path) === one)) bad(`a sentence or a command names ${one}, which is not in "files"`);
}
// After round 1 the agent may think that something else would do better. The person decides.
function checkInstead({ kind, why, answer, gain, lose }, round, answered) {
  if (round === 1) stop('draft.json: "instead" comes after the first round, when their answers are there');
  if (![why, answer, gain, lose].every((one) => typeof one === "string" && one.trim())) stop('draft.json: "instead" has the "kind" it would rather be, "why", the "answer" of theirs that says so, and what they "gain" and "lose"');
  if (!KINDS.includes(kind)) stop(`draft.json: "kind" under "instead" is one of ${KINDS.join(", ")}`);
  if (!answered.some((one) => one.by === "person" && one.answer === answer)) stop(`draft.json: "answer" under "instead" is one of their own answers, letter for letter: ${answer}`);
  if (answered.some((one) => one.side === "instead")) stop('draft.json: they have decided whether it stays a skill; take "instead" out');
}
function draft() {
  const beside = json(join(folder, "draft.json"));
  const left = unwritten(JSON.stringify(beside));
  if (left) stop(`something is still to be written: ${left}`);
  const { round, line, description, get, how, answered = [], where } = beside;
  checkAnswers(answered);
  if (!Number.isInteger(round) || round < 1 || (round === 1) !== (answered.length === 0)) stop('draft.json: "round" is 1 while nothing is answered, and one more each time you have worked in what they sent');
  const parts = partsOf(beside);
  const cards = cardsOf(beside, parts);
  const { instead } = beside;
  if (instead) checkInstead(instead, round, answered);
  // Where it goes is asked once, when the first answers have made the scope narrower.
  // Not while it is open whether it stays a skill, and not for something that no longer is one.
  const other = answered.some((one) => one.side === "instead" && KINDS.some((kind) => like(one.answer).startsWith(like(word(`instead.${kind}.yes`)))));
  checkBack(beside);
  const askWhere = round > 1 && !where && !instead && !other;
  if (where) checkPlaces(where);
  // Where it goes, and whether it stays a skill, count neither as one of the six nor as a round.
  if (cards.length > CARDS) stop(`draft.json has ${cards.length} cards in this round; ${CARDS} are the most. Keep those that change most of the five parts, and settle the rest yourself`);
  if (cards.length && round > ROUNDS) stop(`draft.json: ${ROUNDS} rounds of cards are the most. Decide what is still open, write it into the five parts, and tell them in the chat before you ask for the yes`);
  const common = { name, other, line, description, get, how, back: beside.back, round, key: `round-${round}-${createHash("sha256").update(JSON.stringify([cards, instead, askWhere, ...(cards.length || instead || askWhere ? [] : [line, description, get, how, beside.back])])).digest("hex").slice(0, 8)}` };
  if (cards.length || instead || askWhere) {
    show({ ...common, view: "cards", cards, instead, askWhere }, (full) => [
      word("intro"),
      ...full.cards.map((card, i) => [
        `${card.count && `${card.count}. `}${card.sideName}: ${card.title}\n${card.scene}`,
        ...(card.about ? [`${card.aboutLabel} ${card.about}`] : []),
        ...(card.quote ? [`${word("from.card")} ${card.quote}`, `${word("instead.gain")} ${card.gain}`, `${word("instead.lose")} ${card.lose}`] : []),
        ...(card.how === "any" ? [word("pick.any")] : []),
        ...card.choices.map((one, k) => `  - ${one.say}.${one.for ? ` ${one.for}` : ""}`),
        ...(card.open ? [`${word("why")} ${card.open}`] : []),
      ].join("\n")),
      word("text.cards"),
    ]);
  } else {
    show({ ...common, view: "yes" }, () => [`${word("count.yes")}. ${word(other ? "yes.title.other" : "yes.title")}`]);
  }
}

// --- the finished skill --------------------------------------------------
function difference(before, after) {
  const [a, b] = [before, after].map((text) => text.split("\n").filter((line) => line.trim()));
  const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const out = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) (i++, j++);
    else if (j >= b.length || (i < a.length && table[i + 1][j] >= table[i][j + 1])) out.push({ kind: "minus", line: a[i++] });
    else out.push({ kind: "plus", line: b[j++] });
  }
  return out;
}
function finished() {
  if (target && !/^(\.\.|\.git)([/\\]|$)/.test(relative(folder, resolve(target)))) stop(`the page would become a part of the skill; write it beside the draft, outside ${folder}`);
  const check = spawnSync(process.execPath, [join(here, "check-before-sharing.mjs"), folder], { encoding: "utf8" });
  if (check.status !== 0) stop(`the check fails; fix that first:\n${check.stdout}${check.stderr}`);
  const looks = check.stdout.split("\n").filter((line) => line.startsWith("look")).map((line) => line.slice(6));
  const beside = json(join(kept, "draft.json"));
  const skill = read(`skills/${name}/SKILL.md`);
  checkAnswers(beside.answered ?? []);
  checkPlaces(beside.where);
  // What the skill does, as the finished files say it. Only a README says more than the description.
  const saysNow = { line: readme.match(/^<h3 align="center">(.*)<\/h3>$/m)?.[1] ?? beside.line ?? "", get: readme ? points("What you get") : beside.get, how: readme ? points("How it works") : beside.how };
  const asLines = ({ line, get, how }) => [line, ...get, ...how].join("\n");
  const old = (file) => (existsSync(join(kept, file)) ? readFileSync(join(kept, file), "utf8") : "");
  const headerOf = (text) => {
    const written = text.match(/^description: (.*)$/m)?.[1] ?? "";
    return written.startsWith('"') ? JSON.parse(written) : written;
  };
  const description = headerOf(skill);
  const approved = existsSync(join(kept, "approved.json")) ? json(join(kept, "approved.json")) : beside;
  const changed = [
    ...difference(approved.description ?? headerOf(old("SKILL.md")), description),
    ...(approved.line ? difference(asLines(approved), asLines(saysNow)) : difference(old("README.md"), readme)),
  ];
  // A skill that was never planned here has no back. Of any other the back names the files that are really there.
  if (beside.back) {
    checkBack({ ...saysNow, back: beside.back });
    const told = beside.back.files.map((one) => one.path).filter((one) => INSIDE.test(one));
    const there = spawnSync("git", ["-C", join(folder, "skills", name), "ls-files", "-co", "--exclude-standard"], { encoding: "utf8" }).stdout.split("\n").filter(Boolean);
    const wrong = [...told.filter((one) => !there.includes(one)).map((one) => `names ${one}, which is not in the skill`), ...there.filter((one) => !told.includes(one)).map((one) => `doesn't name ${one}, which is in the skill`)];
    if (wrong.length) stop(`the back of the page ${wrong.join(", and ")}. Correct "back" in .git/skillful/draft.json, or the skill`);
  }
  const backs = [approved, beside].map((one) => (one.back ? backInWords({ name, back: one.back }, word) : ""));
  changed.push(...difference(...backs).map((one) => ({ ...one, line: `(on the back) ${one.line.trim()}` })));
  show({ view: "review", key: "review", name, description, ...saysNow, back: beside.back, readme, images, where: beside.where }, (full) => [
    ...(full.online ? [`${word("readme")}:\n${readme}`] : []),
    `${word("install.title")} ${full.yesLabel}?`,
  ]);
  // Only for the agent, never on the page.
  for (const { kind, line } of changed) console.error(`${kind === "minus" ? "they approved" : "it now says "}: ${line}`);
  for (const look of looks) console.error(`look at: ${look}`);
  return changed.length + looks.length;
}

// --- fill the template, or print -----------------------------------------
function show(data, inWords) {
  if (!target) {
    const full = prepare(data, word);
    console.log([word("program"), `${word(data.other ? "part.name.other" : "part.name")}: ${full.called}`, full.line, `${word("part.description")}: ${full.description}`, `${word("part.get")}:\n${full.getText}`, `${word("part.how")}:\n${full.howText}`, backInWords(data, word), ...inWords(full)].filter(Boolean).join("\n\n"));
    return;
  }
  const slots = [
    ['<link rel="stylesheet" href="style.css">', `<style>\n${asset("style.css")}</style>`],
    ['<script type="application/json" id="data"></script>', `<script type="application/json" id="data">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`],
    ['<script type="module" src="page.js"></script>', `<script type="module">\n${asset("page.js")}</script>`],
  ];
  writeFileSync(target, slots.reduce((page, [slot, value]) => page.replace(slot, () => value), asset("page.html")));
  console.log(`wrote ${target}`);
}

const toTell = isDraft ? draft() : finished();
if (wait) {
  const lavish = ["-y", "--prefer-offline", "lavish-axi@latest", "poll", target, ...(reply === undefined ? [] : ["--agent-reply-file", reply])];
  // What could change their yes comes before the wait, or the agent reads it only after the yes.
  if (toTell) console.error(`not waiting yet: tell them in the chat what matters of the above. Then: npx ${lavish.map((one) => (/\s/.test(one) ? `"${one}"` : one)).join(" ")}`);
  else {
    const windows = process.platform === "win32";
    const { status, error } = spawnSync("npx", windows ? lavish.map((one) => `"${one}"`) : lavish, { stdio: "inherit", shell: windows });
    if (error) stop(`cannot start Lavish: ${error.message}`);
    process.exitCode = status ?? 1;
  }
}
