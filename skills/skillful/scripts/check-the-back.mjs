// check-the-back.mjs - what must be true of the back of the page, the slot "back" of draft.json.
//
// Not to be run: check-before-sharing.mjs --draft and show-in-browser.mjs both use it, so that the
// one never passes what the other refuses. references/planning-how-it-is-built.md says what
// belongs in each slot.
import { readFileSync } from "node:fs";
import { baseName, headOf, INSIDE, KINDS, wordsOf } from "../assets/browser-page/page.js";

// The words of the page, by name.
export const word = wordsOf([...readFileSync(new URL("../assets/browser-page/page.html", import.meta.url), "utf8").matchAll(/data-word="([^"]+)"[^>]*>([^<]*)</g)].map((one) => one.slice(1)));
const like = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// They decided that it is to be instructions, a script or something else, and no longer a skill.
export const noSkill = (answered = []) => answered.some((one) => one.side === "instead" && KINDS.some((kind) => like(one.answer).startsWith(like(word(`instead.${kind}.yes`)))));

const GUIDE = "references/planning-how-it-is-built.md has every slot, and an example";
// All sentences together. Commands and names of files don't count.
const MOST = 650;
const words = (text) => text.replaceAll("**", "").split(/\s+/).filter(Boolean).length;
// A name that looks like a file, such as page.sh. Node.js is none.
const FILE = /(?<![\w./~-])[\w./~-]*\w\.(?:sh|mjs|cjs|js|ts|py|rb|pl|md|json|txt|html|css|toml|yaml|yml|csv|plist)\b/g;

// Every fault at once, each with what to do. other: it is no longer to be a skill.
export function faultsOfBack({ back, get, how }, other = false) {
  if (!back || typeof back !== "object") return [`"back" is missing: how the skill is built, for the other side of the page. ${GUIDE}`];
  const faults = [];
  const bad = (where, why) => { faults.push(`"back", ${where}: ${why}`); };
  const text = (where, value, most) => {
    if (typeof value !== "string" || !value.trim() || value.includes("\n")) return bad(where, "is one line of text, and missing");
    if (words(value) > most) bad(where, `has ${words(value)} words; ${most} are the most: ${value}`);
  };
  const list = (slot, least, most) => {
    if (Array.isArray(back[slot]) && back[slot].length >= least && back[slot].length <= most && back[slot].every((one) => one && typeof one === "object")) return back[slot];
    bad(slot, `is a list of ${least} to ${most}. ${GUIDE}`);
    return [];
  };

  // The files come first, because everything else names them.
  const files = list("files", 1, 14);
  const paths = files.map((one) => one.path ?? "");
  const used = new Set();
  files.forEach(({ path = "", for: purpose, does }, i) => {
    if (!path || path.endsWith("/") || /\s$|^\/|\\/.test(path)) bad(`files ${i + 1}`, `"path" is a file, seen from the folder of the skill, such as scripts/page.sh, or where it lies on their computer, such as ~/.config/page/settings: ${path}`);
    text(`files, ${path}, "for"`, purpose, 14);
    if (!/^scripts\//.test(path)) return;
    if (!Array.isArray(does) || !does.length || does.length > 5) return bad(`files, ${path}`, '"does" is a list of one to five things that this script does');
    does.forEach((one, k) => text(`files, ${path}, "does" ${k + 1}`, one, 12));
  });
  if (new Set(paths).size !== paths.length) bad("files", "names a file twice");
  if (!other && !paths.includes("SKILL.md")) bad("files", "has no SKILL.md, which every skill has");
  const inTree = (where, path) => {
    if (paths.includes(path)) used.add(path);
    else bad(where, `names ${path}, which is not in "files"`);
  };

  // Who does something: "you", "agent", a file of the tree, or the name of an app or a service.
  const outside = new Set();
  const clocks = new Set((Array.isArray(back.ways) ? back.ways : []).flatMap((way) => way?.steps ?? []).flatMap((step) => (Array.isArray(step?.on) ? step.on : [])).map((one) => one?.name));
  const who = (where, one, run = false) => {
    if (typeof one !== "string" || !one.trim()) return bad(where, 'says who: "you", "agent", a script from "files", or the name of an app or a service');
    if (["you", "agent"].includes(one) || clocks.has(one) || (one === "itself" && clocks.size)) return;
    if (/^(?:your |the )?agent$|^you$|^(?:the )?(?:user|person)$/i.test(one)) return bad(where, `the person is "you" and the agent is "agent", in lowercase, not "${one}"`);
    if (paths.includes(one) || one.includes("/") || new RegExp(`^${FILE.source}$`).test(one)) return inTree(where, one);
    if (run) return outside.add(one);
    if (!outside.has(one)) bad(where, `"${one}" is not among those in "ways". Who keeps or writes something is "you", "agent", a script from "files", or an app or a service that has its place in "ways"`);
  };
  const uses = (where, all = []) => {
    if (!Array.isArray(all)) return bad(where, '"uses" is a list of files');
    all.forEach((one) => inTree(where, one));
  };

  text("short", back.short, 40);
  const ways = list("ways", 1, 2);
  let decided = 0;
  let agents = 0;
  ways.forEach(({ when, steps }, i) => {
    const way = `ways ${i + 1}`;
    text(`${way}, "when"`, when, 10);
    if (!Array.isArray(steps) || steps.length < 2 || steps.length > 6) return bad(way, '"steps" is a list of two to six: what does nobody need to see here?');
    if (!["you", "agent", "itself"].includes(steps[0].who)) bad(`${way}, step 1`, `who or what starts ${steps[0].who}? A way begins with "you", with an "agent" that is open, or with "itself": the thing in the system that makes it happen when nobody is there`);
    steps.forEach((step, k) => {
      const at = `${way}, step ${k + 1}`;
      uses(at, step.uses);
      if (step.who === "itself") {
        if (!Array.isArray(step.on) || !step.on.length || step.on.length > 3) return bad(at, '"on" is a list of one to three, each with "on", the kind of computer or the service, and "name", what starts it there, such as launchd on a Mac, Task Scheduler on Windows, systemd on Linux');
        const systems = ["Mac", "Windows", "Linux"].filter((one) => step.on.some(({ on }) => new RegExp(one, "i").test(on)));
        if (systems.length && systems.length < 3) bad(at, `"on" names ${systems.join(" and ")}, but not all of Mac, Windows and Linux. If it can't start by itself on one of them, say so there: { "on": "on Windows", "name": "not possible yet" }`);
        for (const one of step.on) (text(`${at}, "on"`, one?.on, 4), text(`${at}, "name"`, one?.name, 4));
        text(`${at}, "does", when it starts what`, step.does, 12);
        text(`${at}, "set", who sets it up, and when`, step.set, 14);
        text(`${at}, "asleep", what happens if the computer sleeps at that time`, step.asleep, 12);
        text(`${at}, "off", what happens if the computer is off at that time`, step.off, 12);
        return;
      }
      who(at, step.who, true);
      if (step.on) bad(at, 'has "on", which only a step with "who": "itself" has');
      if (step.who === "agent") agents++;
      if (step.decides !== undefined) {
        decided++;
        if (step.who !== "agent") bad(at, 'only the agent "decides". A script does the same thing every time, and "stops" what it refuses');
        if (step.does) bad(at, 'has "decides" or "does", not both. What follows is the next step');
        text(`${at}, "decides"`, step.decides, 10);
        if (!/\?$/.test(step.decides)) bad(at, `"decides" is the question that the agent answers, with a question mark: ${step.decides}`);
        text(`${at}, "free", what the agent may choose there as it sees fit`, step.free, 10);
        if (step.no === undefined && /^(?:is|are|was|were|does|do|did|has|have|can|could|may|must|should|will|would)\b/i.test(step.decides) && !/\bor\b/i.test(step.decides)) bad(at, `can be answered with a no, and "no" is missing: what happens then? On a yes it goes on, so ask it that way round: "Can everybody read this?", not "Is anything in it private?"`);
        if (step.no !== undefined) text(`${at}, "no", what happens when the answer is no`, step.no, 8);
        if (step.no && k === steps.length - 1) bad(at, "is the last one, so nothing follows on a yes");
        if (step.held) {
          if (!/^scripts\//.test(step.held.by ?? "")) bad(at, '"held" names in "by" the script that holds the agent there. If none does, leave "held" out, and the page says so');
          else inTree(at, step.held.by);
          text(`${at}, "held", "stops", what the script doesn't let the agent do`, step.held.stops, 12);
        }
      } else {
        text(`${at}, "does"`, step.does, 12);
        if (step.held || step.free || step.no) bad(at, '"free", "no" and "held" belong to a step with "decides"');
      }
      if (step.stops !== undefined) {
        text(`${at}, "stops"`, step.stops, 12);
        if (["you", "agent"].includes(step.who)) bad(at, 'only a script or an app "stops" something. What a script doesn\'t let the agent do stands in "held", at the decision');
      }
      if (k && step.who === steps[k - 1].who && !steps[k - 1].decides && !step.decides) bad(at, 'has the same "who" as the step before it: make one step of the two');
    });
  });
  // What a script refuses is what holds the agent. It is seen at the decision, not after it.
  ways.forEach(({ steps }, i) => {
    if (!Array.isArray(steps)) return;
    const first = steps.findIndex((one) => one.decides);
    const later = first < 0 ? undefined : steps.slice(first).find((one) => one.stops && /^scripts\//.test(one.who));
    if (later && !steps.some((one) => one.held)) bad(`ways ${i + 1}`, `${later.who} "stops" something after the agent has decided, and no decision has "held". What of it limits the agent? Put that into "held" at the decision it limits`);
  });
  if (agents && !decided) bad("ways", 'shows nothing that the agent "decides". Where does the agent have to judge? If nowhere, a script could do all of it');
  list("result", 2, 6).forEach((one, i) => {
    const at = `result ${i + 1}`;
    text(`${at}, "text"`, one.text, 18);
    text(`${at}, "note"`, one.note, 12);
    who(at, one.by);
  });
  list("fails", 1, 3).forEach((one, i) => {
    text(`fails ${i + 1}, "if"`, one.if, 14);
    text(`fails ${i + 1}, "then"`, one.then, 25);
  });

  // Each line of the front, and what keeps it.
  const front = [...(Array.isArray(get) ? get : []), ...(Array.isArray(how) ? how : [])];
  const keeps = Array.isArray(back.keeps) ? back.keeps : [];
  if (!keeps.length) bad("keeps", `is a list with one entry for each point of "get" and of "how". ${GUIDE}`);
  for (const line of front) {
    const n = keeps.filter((one) => one?.line === line).length;
    if (!n) bad("keeps", `nothing keeps this line of the front. Say what does, reword the line, or give it a script: ${line}`);
    if (n > 1) bad("keeps", `has this line twice: ${line}`);
  }
  keeps.forEach((one, i) => {
    const at = `keeps ${i + 1}`;
    if (!front.includes(one?.line)) return bad(at, `"line" is a line of "get" or "how", letter for letter: ${one?.line ?? "it is missing"}`);
    if (!Array.isArray(one.by) || !one.by.length || one.by.length > 2) return bad(at, `"by" is a list of one or two, each with "who" and "how": ${headOf(one.line)}`);
    one.by.forEach((keeper, k) => {
      who(`${at}, "by" ${k + 1}`, keeper.who);
      text(`${at}, "by" ${k + 1}, "how"`, keeper.how, 15);
    });
  });

  list("setup", 0, 8).forEach((one, i) => {
    const at = `setup ${i + 1}`;
    who(at, one.who, true);
    uses(at, one.uses);
    text(`${at}, "does"`, one.does, 20);
  });
  // Whatever is not the skill's own is named as what it really is.
  const named = list("outside", 0, 6);
  named.forEach((one, i) => {
    const at = `outside ${i + 1}`;
    text(`${at}, "name"`, one.name, 6);
    text(`${at}, "is"`, one.is, 26);
    text(`${at}, "how"`, one.how, 20);
    if (one.name && !outside.has(one.name)) bad(at, `"${one.name}" has no step in "ways" or "setup"`);
  });
  for (const one of outside) if (!named.some(({ name }) => name === one)) bad("outside", `says nothing about "${one}". Name what it really is, on each kind of computer they may have, and how the skill reaches it`);
  const commanded = new Set();
  list("commands", 0, 7).forEach((one, i) => {
    const at = `commands ${i + 1}`;
    if (typeof one.run !== "string" || !one.run.trim() || one.run.length > 160) return bad(at, '"run" is the command as it is typed, in at most 160 characters');
    const script = paths.find((path) => /^scripts\//.test(path) && one.run.split(/\s+/).some((part) => part === path || part === baseName(path)));
    if (script) (used.add(script), commanded.add(script));
    else bad(at, `runs no script that is in "files": ${one.run}`);
    text(`${at}, "says"`, one.says, 22);
  });

  // A file nobody uses is not needed, or its use is missing.
  const helpers = new Set([...ways.flatMap((way) => way.steps ?? []), ...(Array.isArray(back.setup) ? back.setup : [])].flatMap((one) => (Array.isArray(one?.uses) ? one.uses : [])));
  for (const path of paths) {
    if (path === "SKILL.md") continue;
    if (!used.has(path)) bad("files", `nobody uses ${path}. Name it where it is used, as "who", or in the "uses" of a step, or leave it out`);
    else if (INSIDE.test(path) && path.startsWith("scripts/") && !commanded.has(path) && !helpers.has(path)) bad("commands", `none runs ${path}. Say how it is run and what it answers`);
  }
  // What a sentence names must be there too. What comes out, and a command, may name files of theirs.
  const known = new Set([...paths, ...paths.map(baseName), "Node.js", ...outside]);
  for (const name of new Set(sentencesOfBack({ ...back, keeps }).flatMap((one) => one.match(FILE) ?? []))) {
    if (!known.has(name)) bad("files", `a sentence names ${name}, which is not there. If it is no file, say it in other words`);
  }
  const all = sentencesOfBack({ ...back, keeps }).reduce((sum, one) => sum + words(one), 0);
  if (all > MOST) faults.push(`"back" has ${all} words; ${MOST} are the most, or nobody reads it. Say each thing once, where it fits best, and cut what nobody would miss`);
  return faults;
}

// Words that somebody who doesn't write software has not met. A script is explained on the page.
export const JARGON = /\b(repositor(?:y|ies)|repo|front ?matter|JSON|YAML|APIs?|stdout|stderr|stdin|exit codes?|parameters?|arguments?|flags?|regex|hash(?:es)?|cron(?:job|tab)?|daemon|payload|endpoint|webhook|parses?|validates?|schemas?|CLI|env(?:ironment)? variables?|HTTP|POST|curl|chmod|idempotent|templates?|config)\b/;
export const sentencesOfBack = (back) => {
  const out = [];
  const walk = (value, slot) => {
    if (typeof value === "string") { if (!["path", "run", "who", "by", "line", "uses", "text", "name"].includes(slot)) out.push(value); }
    else if (value && typeof value === "object") for (const [key, one] of Object.entries(value)) walk(one, Array.isArray(value) ? slot : key);
  };
  walk(back, "");
  return out;
};
