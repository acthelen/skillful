#!/usr/bin/env node
// check-before-sharing.mjs - the check that is the same for every skill:
// its form, private details, links. What is right for one skill only, that skill
// checks itself (references/writing-checks.md).
//
// usage: node check-before-sharing.mjs REPOSITORY [--word TEXT]... [--allow TEXT]...
//        node check-before-sharing.mjs --draft FOLDER [--word TEXT]...
//        node check-before-sharing.mjs --search FOLDER [--word TEXT]... [--allow TEXT]...
//
// --draft   only the draft.json in FOLDER: the five parts the person approves, and private details
// --search  look for private details only, in any folder or git repository,
//           a bare one too
// --word    a name that must not appear (a person, a company, a computer)
// --allow   a finding the person agreed to, such as a contact address
//
// More words can stand in the repository's local git settings, which are never
// pushed: git config --add check.word TEXT (and check.allow TEXT).
//
// In a repository that create-skill-files.mjs made it also lists every name, number and link that
// could be real. Each must be accounted for in .git/skillful/names.json, which is never
// pushed: { "Ana": "invented", "SERVICE.com": "public: the service it uses" }. It knows
// names by their capital letter, so it misses some, and a word that only ever begins a
// sentence is shown for you to look at.
//
// Prints one line per finding. FAIL: fix it. look: judge it. note: read it. Exit 1 on any FAIL.
// Changes nothing. It opens the web addresses named in the .md files, to see
// whether they work. Private details are searched in every commit too, because
// a line deleted later is still published with the history.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, normalize, resolve } from "node:path";
import { hostname, userInfo } from "node:os";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const USAGE = "usage: node check-before-sharing.mjs [--search | --draft] REPOSITORY [--word TEXT]... [--allow TEXT]...";
function stop(message) {
  console.error(`check-before-sharing: ${message}`);
  process.exit(2);
}
let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      search: { type: "boolean", default: false },
      draft: { type: "boolean", default: false },
      word: { type: "string", multiple: true, default: [] },
      allow: { type: "string", multiple: true, default: [] },
    },
  });
} catch (error) {
  stop(`${error.message}\n${USAGE}`);
}
const { values, positionals } = parsed;
if (positionals.length !== 1) stop(USAGE);
const root = resolve(positionals[0]);
if (!existsSync(root) || !statSync(root).isDirectory()) stop(`${root} is not a folder`);

let fails = 0;
let looks = 0;
const fail = (text) => (fails++, console.log(`FAIL  ${text}`));
const look = (text) => (looks++, console.log(`look  ${text}`));
const git = (...args) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 1 << 29 });
async function section(title, run) {
  const before = fails + looks;
  await run();
  if (fails + looks === before) console.log(`ok    ${title}`);
}

// --- read everything -----------------------------------------------------
const bare = git("rev-parse", "--is-bare-repository").stdout.trim() === "true";
const isRepo = bare || existsSync(join(root, ".git"));
if (!isRepo && !values.search && !values.draft) stop(`${root} is not the top folder of a git repository`);
let files = [];
if (isRepo && !bare) files = git("ls-files", "-z", "--cached", "--others", "--exclude-standard").stdout.split("\0");
else if (!isRepo) files = readdirSync(root, { recursive: true });
files = files.map((f) => f.replaceAll("\\", "/")).filter((f) => f && existsSync(join(root, f)) && statSync(join(root, f)).isFile());
const text = new Map();
const binary = [];
for (const file of files) {
  const bytes = readFileSync(join(root, file));
  if (bytes.includes(0)) binary.push(file);
  else text.set(file, bytes.toString("utf8").replaceAll("\r\n", "\n"));
}
const saved = (key) => (isRepo ? git("config", "--get-all", key).stdout.split("\n").filter(Boolean) : []);
const words = [...values.word, ...saved("check.word")];
const allow = [...values.allow, ...saved("check.allow")];

const withoutCode = (body) => body.replace(/^( *)(```+|~~~+)[^\n]*\n[\s\S]*?^ *\2[^\n]*$/gm, "").replace(/`[^`\n]*`/g, "code");
const headings = (body, level) => [...body.replace(/^( *)(```+|~~~+)[^\n]*\n[\s\S]*?^ *\2[^\n]*$/gm, "").matchAll(new RegExp(`^#{${level}} +(.+?) *#*$`, "gm"))].map((m) => m[1]);
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const skillFiles = [...text.keys()].filter((f) => /^skills\/[^/]+\/SKILL\.md$/.test(f));
const readme = text.get("README.md") ?? "";
const sentence = readme.match(/^Use https:\/\/github\.com\/([\w-]+)\/([\w.-]+?) (to|for|and|when) \S.*$/m);
const owner = sentence?.[1];
// A README is for GitHub: a skill that stays on one computer has none, and needs none.
const chosen = isRepo && !bare ? resolve(root, git("rev-parse", "--git-path", "skillful/draft.json").stdout.trim()) : "";
const planned = existsSync(chosen) ? JSON.parse(readFileSync(chosen, "utf8")) : {};
const goes = planned.where ?? [];
const shared = goes.some((one) => ["github", "public"].includes(one)) || Boolean(isRepo && git("remote").stdout.trim());

// --- what the person approves: references/describing-the-skill.md says why ---
function describes(file, description) {
  if (!description) fail(`${file}: description is missing`);
  if (description.length > 1024) fail(`${file}: description has ${description.length} characters; 1024 is the limit`);
  if (description && !/\buse (it )?(when|on|before|after|for|whenever|only)\b/i.test(description)) look(`${file}: the description does not say when to use it ("Use when ...")`);
  if (/\b(I|I'm|I'll|you can use|lets you|helps you)\b/i.test(description)) look(`${file}: the description speaks as "I" or to "you"; it is read by agents, so say what the skill does`);
}
// Words of people who make software. Whoever approves the skill may never have met them.
const TRADE = /\b(README|SKILL\.md|repositor(?:y|ies)|repo|commits?|GitHub|front ?matter|JSON|YAML|Markdown|CLI|npm|npx|APIs?|Node(?:\.js)?|scripts?|terminal|command line|parameters?|output|prompts?)\b/i;
// The agent called "it": beside a message or a page nobody can tell which one is meant.
const AGENT_IT = /\bit (?:also |then |only |never |always |can(?:'t)? |could(?:n't)? |will |won't |doesn't |didn't )?(?:left|writes?|reads?|asks?|tells?|picks?|chooses?|decides?|guess(?:es)?|looks?|checks?|knows?|remembers?|waits?|thinks?|sends?|makes?)\b[^.?!]{0,30}/i;
async function draft() {
  await section("the five parts and how it is built have the default form", async () => {
    let given;
    try {
      given = JSON.parse(text.get("draft.json") ?? "");
    } catch (error) {
      return fail(`draft.json cannot be read: ${error.message}`);
    }
    const left = JSON.stringify(given).match(/\{\{[^{}]*\}\}/)?.[0];
    if (left) return fail(`draft.json: something is still to be written: ${left}`);
    const { name = "", line = "", description = "", get, how } = given;
    if (name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail(`draft.json: "name" has lowercase letters, digits and single hyphens, 64 at most: ${name}`);
    if (!line.trim() || line.length > 120 || line.includes("\n")) fail(`draft.json: "line" is one sentence of at most 120 characters: ${line}`);
    describes("draft.json", description);
    if (/["\\<>\n]/.test(description)) fail('draft.json: "description" goes into the header of the skill as it is, so it has no double quote, no backslash, no < or > and no new line');
    for (const [slot, list, least, most] of [["get", get, 3, 5], ["how", how, 3, 5]]) {
      if (!Array.isArray(list) || list.length < least || list.length > most || list.some((one) => !/^\*\*[^*\n]+\*\* [^\n]+$/.test(one))) fail(`draft.json: "${slot}" has ${least} to ${most} points, each on one line with a **bold** beginning, and without a bullet or number`);
    }
    const said = [["line", line], ["description", description], ...[["get", get], ["how", how]].flatMap(([slot, list]) => (Array.isArray(list) ? list.map((one) => [slot, one]) : []))];
    for (const [slot, body] of said) if (TRADE.test(body)) look(`draft.json, "${slot}": "${body.match(TRADE)[0]}" is a word of people who make software. Can it be said plainly?`);
    // How it is built, on the back of the page. This copy may stand alone in .git/hooks, without the other file.
    const { faultsOfBack, JARGON, noSkill, sentencesOfBack } = await import("./check-the-back.mjs");
    for (const fault of faultsOfBack(given, noSkill(given.answered))) fail(`draft.json: ${fault}`);
    for (const body of sentencesOfBack(given.back)) if (JARGON.test(body)) look(`draft.json, "back": "${body.match(JARGON)[0]}" is jargon. Say it plainly, or explain it in the same line: ${body}`);
    const onCards = (Array.isArray(given.cards) ? given.cards : []).flatMap((card, i) => [card.title, card.scene, card.open, ...(card.choices ?? []).flatMap((one) => [one.say, one.for])].map((one) => [`card ${i + 1}`, one ?? ""]));
    for (const [slot, body] of [...said, ...onCards]) if (AGENT_IT.test(body)) look(`draft.json, "${slot}": "${body.match(AGENT_IT)[0]}": if "it" is the agent, say "the agent"`);
  });
}

// --- the default form ----------------------------------------------------
const README_PARTS = ["Install", "What you get", "How it works"];
const SKILL_PARTS = ["Rules", "Steps", "Result"];
const FIELDS = ["name", "description", "license", "compatibility", "metadata", "allowed-tools"];
const TOP = /^(README\.md|AGENTS\.md|CLAUDE\.md|LICENSE|\.gitignore|\.gitattributes|skills|tests|[\w-]+\.(png|svg|jpg))$/;

// Reads the small part of YAML a skill header needs, and reports the rest.
function header(body) {
  const end = body.indexOf("\n---\n", 3);
  if (!body.startsWith("---\n") || end < 0) return { fields: {}, errors: ["the header must start and end with a line ---"] };
  const fields = {};
  const errors = [];
  let block = null;
  for (const line of body.slice(4, end).split("\n")) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    if (/^\s/.test(line)) {
      if (block === null) errors.push(`unexpected indented line: ${line.trim()}`);
      else fields[block] = `${fields[block]} ${line.trim()}`.trim();
      continue;
    }
    const match = line.match(/^([A-Za-z-]+):(?:\s+(.*))?$/);
    if (!match) {
      errors.push(`cannot read this line: ${line}`);
      continue;
    }
    const [, key, raw = ""] = match;
    const value = raw.trim();
    block = value === "" || /^[>|][+-]?$/.test(value) ? key : null;
    if (block) fields[key] = "";
    else if (/^"([^"\\]|\\.)*"$/.test(value) || /^'([^']|'')*'$/.test(value)) fields[key] = value.slice(1, -1);
    else {
      if (/: |:$| #/.test(value) || /^[[{&*!%@`"'|>-]/.test(value)) errors.push(`${key}: put this text in double quotes, or some agents cannot read the header`);
      fields[key] = value;
    }
  }
  return { fields, errors };
}

async function form() {
  const names = skillFiles.map((f) => f.split("/")[1]);
  const { fields, errors } = skillFiles.length ? header(text.get(skillFiles[0])) : { fields: {}, errors: [] };

  await section("the files are the usual ones", () => {
    for (const file of ["AGENTS.md", "CLAUDE.md", ".gitignore", ...(shared ? ["README.md"] : [])]) if (!text.has(file)) fail(`${file} is missing`);
    if (names.length !== 1) fail(`${names.length} skills at skills/NAME/SKILL.md; a repository has exactly one`);
    for (const top of new Set(files.map((f) => f.split("/")[0]))) if (!TOP.test(top)) look(`${top} is not one of the usual files; does it belong in skills/ or tests/, or can it go?`);
    for (const [file, body] of text) {
      if (!/\.(md|svg)$/.test(file) || /(^|\/)assets\//.test(file)) continue;
      const left = body.match(/\{\{[^{}]*\}\}/g);
      if (left) fail(`${file} still has ${left.length} place(s) to fill in, such as ${left[0].slice(0, 60)}`);
    }
    const license = /^MIT License$/m.test(text.get("LICENSE") ?? "") ? "MIT" : /^\s*Apache License$/m.test(text.get("LICENSE") ?? "") ? "Apache-2.0" : "";
    if ((fields.license ?? "") !== license) fail(`the header of the skill says license "${fields.license ?? ""}", LICENSE says "${license}"`);
    if (![...text.keys()].some((f) => f.startsWith("tests/"))) look("tests/ is missing: nothing says how to see that this skill still does what it promises");
  });

  for (const file of skillFiles) {
    const folder = dirname(file);
    const name = basename(folder);
    const body = text.get(file);
    await section(`/${name}: one name, and a header every agent can read`, () => {
      errors.forEach((error) => fail(`${file}: ${error}`));
      if (name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) fail(`${name}: a name has lowercase letters, digits and single hyphens, 64 at most`);
      if (fields.name !== name) fail(`${file}: name is "${fields.name ?? ""}", the folder is "${name}"; they must match`);
      if (sentence && sentence[2] !== name) fail(`README.md: the link ends in "${sentence[2]}", the skill is "${name}"; they must match`);
      const remote = git("remote", "get-url", "origin").stdout?.match(/github\.com[:/][\w-]+\/([\w.-]+?)(?:\.git)?\s*$/)?.[1];
      if (remote && remote !== name) fail(`the repository on GitHub is "${remote}", the skill is "${name}"; they must match`);
      if (/claude|anthropic/.test(name)) fail(`${name}: "claude" and "anthropic" are reserved, and the Claude apps refuse such a skill`);
      for (const [key, value] of Object.entries(fields)) if (/<[^>]*>/.test(value)) fail(`${file}: ${key} has something in < >, which some agents refuse in the header`);
      describes(file, fields.description ?? "");
      if ((fields.compatibility ?? "").length > 500) fail(`${file}: compatibility has ${fields.compatibility.length} characters; 500 is the limit`);
      for (const key of Object.keys(fields)) if (!FIELDS.includes(key)) look(`${file}: "${key}" is not in the open format; strict readers may skip the skill`);
    });
    await section(`/${name}: Rules, Steps and Result, and every file it names is there`, () => {
      const parts = headings(body, 2);
      if (!same(parts, SKILL_PARTS)) fail(`${file}: the "## " headings must be ${SKILL_PARTS.join(", ")}, in this order; they are ${parts.join(", ") || "missing"}. Use "### " for more`);
      const rules = body.split("\n## Rules\n")[1]?.split("\n## ")[0].match(/^- /gm)?.length ?? 0;
      if (rules > 5) look(`${file} has ${rules} fixed rules; more than five need a very good reason. What may change when the person asks is a step`);
      const lines = body.trimEnd().split("\n").length;
      if (lines > 500) fail(`${file} has ${lines} lines; 500 is the most`);
      else if (Buffer.byteLength(body) > 20000) look(`${file} has ${Buffer.byteLength(body)} bytes, all read on every call; can a part move to references/?`);
      const inside = files.filter((f) => f.startsWith(`${folder}/`)).map((f) => f.slice(folder.length + 1));
      for (const part of inside) if (part !== "SKILL.md" && !/^(references|scripts|assets)\//.test(part)) fail(`${folder}/${part}: beside SKILL.md there are only references/, scripts/ and assets/`);
      for (const from of inside.filter((f) => f.endsWith(".md") && !f.startsWith("assets/"))) {
        // Not in an example of data: that one names the files of an invented skill.
        for (const [, named] of text.get(`${folder}/${from}`).replace(/^```json\n[^]*?^```$/gm, "").matchAll(/(?<![\w/.-])((?:references|scripts|assets)\/[\w./-]*\w)/g)) {
          if (!existsSync(join(root, folder, named))) fail(`${folder}/${from} names ${named}, which is not there`);
        }
      }
      for (const part of inside.filter((f) => /^references\/.*\.md$/.test(f))) {
        const long = text.get(`${folder}/${part}`);
        if (!body.includes(basename(part))) look(`${folder}/${part} is not named in SKILL.md; an agent may read only its beginning`);
        if (long.trimEnd().split("\n").length > 100 && !/^## Contents$/m.test(long)) look(`${folder}/${part} is longer than 100 lines; start it with "## Contents", a list of its parts`);
      }
      for (const part of inside.filter((f) => f.endsWith(".md"))) {
        const path = text.get(`${folder}/${part}`).match(/\b(?:references|scripts|assets)\\[\w.-]*\w/)?.[0];
        if (path) fail(`${folder}/${part}: ${path} works only on Windows; write it with /`);
      }
      const readable = inside.filter((f) => text.has(`${folder}/${f}`)).map((f) => [f, text.get(`${folder}/${f}`)]);
      for (const part of inside) {
        if (part === "SKILL.md") continue;
        const parents = part.split("/").slice(0, -1).map((_, i, all) => all.slice(0, i + 1).join("/")).filter((p) => p.includes("/"));
        if (!readable.some(([from, body]) => from !== part && (body.includes(basename(part)) || parents.some((p) => body.includes(p) || body.includes(`"${basename(p)}"`))))) {
          look(`${folder}/${part} is named nowhere; an agent will not find it`);
        }
      }
    });
  }

  if (planned.back && names.length === 1) await section("the back of the page says what is really there", () => built(names[0], planned.back));
  if (text.has("README.md")) await page(names[0]);
}
// What the person can read on the back, beside the files: each one named there is there, and none is missing.
function built(name, { files: told = [] }) {
  const folder = `skills/${name}/`;
  const inside = files.filter((f) => f.startsWith(folder)).map((f) => f.slice(folder.length));
  const said = told.map((one) => one.path).filter((path) => /^(?:SKILL\.md$|(?:scripts|references|assets)\/)/.test(path));
  const WHERE = 'Correct "back" in .git/skillful/draft.json, or the skill';
  for (const path of said) if (!inside.includes(path)) fail(`the back of the page names ${path}, which is not in the skill. ${WHERE}`);
  for (const path of inside) if (!said.includes(path)) fail(`${path} is in the skill, and the back of the page doesn't name it. ${WHERE}`);
}


// --- the README: references/writing-the-readme.md says why it looks like this
async function page(name) {
  await section("the README has the default form", () => {
    const title = `<h1 align="center">/${name}</h1>\n`;
    if (!readme.startsWith(title)) fail(`README.md must start with the centered title ${title.trim()}`);
    if (!/^<h1 .+\n+<h3 align="center">[^<\n]+<\/h3>\n/.test(readme)) fail('README.md: one centered line, <h3 align="center">, belongs right under the title');
    const top = readme.split("\n## ")[0];
    if (/shields\.io|badge/i.test(top)) fail("README.md: no badges");
    if (!/<img [^>]*src="/.test(top)) look("README.md has no picture; one real moment of use says more than a paragraph");
    else if (!/<img [^>]*alt="[^"]{20,}"/.test(top)) fail("README.md: say in the picture's alt text what it shows");
    const install = readme.split("\n## Install\n")[1]?.split("\n## ")[0] ?? "";
    if (!install.includes(`\n/${name} `)) fail(`README.md: "Install" needs a request to copy that starts with /${name}`);
    if (!sentence) fail('README.md: "Install" needs a line to paste, "Use https://github.com/OWNER/NAME to ...", as in references/writing-the-readme.md');
    if (sentence && !install.includes(sentence[0])) fail('README.md: the sentence to copy belongs under "Install"');
    if (sentence && !install.includes(`npx skills add ${owner}/${name} -g\n`)) fail(`README.md: "Install" needs the command "npx skills add ${owner}/${name} -g"`);
    if (sentence?.[0].length > 100) look(`README.md: the sentence to copy has ${sentence[0].length} characters; GitHub cuts it off at about 100`);
    const parts = headings(readme, 2);
    if (!same(parts, README_PARTS)) fail(`README.md: the "## " headings must be ${README_PARTS.join(", ")}, in this order; they are ${parts.join(", ") || "missing"}`);
    const length = readme.replace(/<[^>]*>/g, "").split(/\s+/).filter(Boolean).length;
    if (length > 400) fail(`README.md has ${length} words; 400 are the most. What nobody decides by can go`);
  });
}

// --- links ---------------------------------------------------------------
const anchor = (title) => title.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
async function links() {
  const web = new Map();
  await section("every link inside the repository works", () => {
    const anchors = (file) => {
      const seen = new Map();
      return [1, 2, 3, 4, 5, 6].flatMap((level) => headings(text.get(file) ?? "", level)).map((title) => {
        const id = anchor(title.replace(/`/g, "").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
        const n = seen.get(id) ?? 0;
        seen.set(id, n + 1);
        return n ? `${id}-${n}` : id;
      });
    };
    for (const [file, body] of text) {
      if (!file.endsWith(".md") || /(^|\/)assets\//.test(file)) continue;
      const prose = withoutCode(body);
      const found = [...prose.matchAll(/\]\(<?([^)\s>]+)>?(?:\s+"[^"]*")?\)|\b(?:src|srcset|href)="([^"\s]+)"|(https?:\/\/[^\s<>"')\]]+)|^\[[^\]]+\]:\s*(\S+)/gm)];
      for (const match of found) {
        const link = (match[1] ?? match[2] ?? match[3] ?? match[4]).replace(/[.,;:!?]+$/, "");
        const mine = owner && link.match(new RegExp(`^https://github\\.com/${owner}/${sentence[2]}(?:/(?:blob|tree|raw)/main/(.+))?/?$`, "i"));
        if (mine && !mine[1]) continue;
        if (/^https?:/.test(link) && !mine) {
          web.set(link.split("#")[0], file);
          continue;
        }
        if (/^[a-z]+:/i.test(link) && !mine) continue;
        const [path, hash] = (mine ? mine[1] : link).split("#");
        const goal = path ? normalize(mine || path.startsWith("/") ? path : join(dirname(file), path)).replaceAll("\\", "/").replace(/^\/|\/$/g, "") : file;
        if (goal.startsWith("..") || !(files.includes(goal) || files.some((f) => f.startsWith(`${goal}/`)))) fail(`${file} links to ${link}, which is not there`);
        else if (hash && goal.endsWith(".md") && !anchors(goal).includes(decodeURIComponent(hash).toLowerCase())) fail(`${file} links to ${link}; no heading there has that name`);
      }
    }
  });
  const addresses = [...web].filter(([url]) => /^https?:\/\/[^/]*\.[a-z]/i.test(url) && !/\/(OWNER|NAME|OLD)\b/.test(url) && !/^https?:\/\/(localhost|127\.|\[::1\]|([\w-]+\.)*example(\.\w+)?([:/]|$))/.test(url));
  await section(`${addresses.length} web address(es) answer`, async () => {
    const unreached = [];
    const visit = async ([url, file]) => {
      try {
        const answer = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "user-agent": "Mozilla/5.0 (link check)" } });
        await answer.body?.cancel();
        if (answer.status === 404 || answer.status === 410) fail(`${file} links to ${url}, which does not exist, or not for everyone`);
        else if (!answer.ok) look(`${file}: ${url} answers ${answer.status} to a program; open it yourself`);
      } catch {
        unreached.push(url);
      }
    };
    const queue = [...addresses];
    await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await visit(queue.shift()); }));
    if (unreached.length) look(`no answer from ${unreached.length} of ${addresses.length} web addresses, such as ${unreached[0]}; is the network off?`);
  });
}

// --- private details -----------------------------------------------------
const GENERIC = new Set(["you", "your", "user", "username", "name", "me", "someone", "shared", "runner", "example", "admin", "root", "home", "ci", "localhost"]);
const plain = (value) => value.trim().toLowerCase();
const escaped = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const own = [
  ["this computer's user name", userInfo().username],
  ["this computer's name", hostname().split(".")[0]],
  ["the name in this computer's git settings", spawnSync("git", ["config", "--global", "user.name"], { encoding: "utf8" }).stdout ?? ""],
  ...words.map((word) => ["a name to keep out", word]),
].filter(([, w]) => plain(w).length > 1 && !GENERIC.has(plain(w)) && plain(w) !== plain(owner ?? ""));
const KEYS = /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|xox[abprs]-[\w-]{10,}|AIza[\w-]{30,}|npm_[A-Za-z0-9]{30,}|glpat-[\w-]{18,}|tskey-[\w-]{10,}|tk_[a-z0-9]{29}|eyJ[\w-]{10,}\.eyJ[\w-]{10,})/g;
const allowed = (value) => allow.some((a) => plain(value).includes(plain(a)));

function privateIn(line) {
  const found = [];
  const add = (level, what, value, shown = value) => allowed(value) || found.push({ level, what, shown });
  for (const [value] of line.matchAll(KEYS)) add("FAIL", "a key or token", value, `${value.slice(0, 8)}...`);
  for (const [value, who] of line.matchAll(/(?:\/Users\/|\/home\/|[A-Za-z]:\\+Users\\+)([\w.-]+)/g)) if (!GENERIC.has(plain(who))) add("FAIL", "a path in someone's home folder", value);
  for (const [value] of line.matchAll(/\w[\w.%+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}\b/g)) {
    if (!/@(?:.*\.)?example(?:\.[a-z]+)?$|@users\.noreply\.github\.com$|^(?:no-?reply@.*|git@github\.com)$/i.test(value)) add("FAIL", "an email address", value);
  }
  for (const [what, word] of own) if (new RegExp(`(?<![\\p{L}\\p{N}])${escaped(word.trim())}(?![\\p{L}\\p{N}])`, "iu").test(line)) add("FAIL", what, word.trim());
  for (const [value] of line.matchAll(/(?<![\d.])(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d{1,3}\.\d{1,3}(?![\d.])/g)) add("look", "an address in a private network", value);
  for (const [value] of line.matchAll(/(?<![\w.-])[a-z0-9][\w-]*(?:\.[\w-]+)*\.(?:local|lan|internal|ts\.net)(?![\w.-])/gi)) add("look", "the address of a computer", value);
  for (const [value] of line.matchAll(/(?<![\w+])\+\d{1,3}[ .-]?\(?\d{2,4}\)?(?:[ .-]?\d{2,4}){2,4}\b/g)) add("look", "a phone number", value);
  for (const [value] of line.matchAll(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g)) add("look", "an account number", value);
  return found;
}

const seen = new Set();
function report(where, line) {
  for (const { level, what, shown } of privateIn(line)) {
    const key = `${what}|${shown}`;
    if (seen.has(key) && where.startsWith("commit ")) continue;
    if (seen.has(`${where}|${key}`)) continue;
    seen.add(key).add(`${where}|${key}`);
    (level === "FAIL" ? fail : look)(`${where}: ${what}: ${shown}`);
  }
}

// --- what could be real --------------------------------------------------
const KNOWN = new Set(`January February March April May June July August September October November December
Monday Tuesday Wednesday Thursday Friday Saturday Sunday English German French Spanish Italian Linux Mac Windows Android Debian Ubuntu Alpine Homebrew Docker
Git GitHub Node JavaScript TypeScript Python Markdown Lavish Agent Skill Agents Skills Claude Code Codex Gemini Anthropic OpenAI ChatGPT Opus Sonnet Haiku Fable
App Store Google Play Safari Chrome Firefox Terminal Finder Darwin Segoe Menlo Consolas Helvetica Arial Boolean Object`.split(/\s+/));
// The words people read: of a program only its comments and sentences, of a picture its text.
function prose(file, whole) {
  const body = whole.replace(/viewBox=(["'])[^"']*\1/g, "");
  if (/\.svg$/.test(file)) return [...body.matchAll(/<(?:text|tspan|title|desc)\b[^>]*>([^<]*)/g)].map((m) => m[1]).join("\n");
  if (/\.html$/.test(file)) {
    const code = [];
    const words = body.replace(/<style\b[^]*?<\/style>/g, " ").replace(/<script\b[^>]*>([^]*?)<\/script>/g, (_, inside) => (code.push(inside), " "));
    return `${prose("a.md", words)}\n${prose("a.js", code.join("\n"))}`;
  }
  if (/\.(md|txt)$/.test(file)) return body.replace(/<!--|-->/g, " ").replace(/<[^>]*?(?:alt="([^"]*)")?[^>]*>/g, " $1 ");
  return [...body.matchAll(/(?:\/\/|#) .*|(["'])(?:(?!\1)[^\\\n]|\\.)* (?:(?!\1)[^\\\n]|\\.)*\1/g)].map((m) => m[0]).join("\n");
}
function couldBeReal(pieces) {
  const real = new Map();
  const starts = new Set();
  const small = new Set(pieces.flatMap(([, body]) => [...body.matchAll(/(?<![\p{L}\p{N}_@.-])\p{Ll}[\p{L}]+(?!\w*[@.]\w)/gu)].map((m) => m[0])));
  const add = (what, where) => allowed(what) || real.has(what) || real.set(what, where);
  for (const [where, body] of pieces) {
    const program = /\.(?!md$|txt$|svg$)\w+$/.test(where);
    for (const line of body.replace(/`[^`\n]*`/g, " ` ").split("\n")) {
      for (const match of line.replace(/https?:\S+/g, " ").matchAll(/(?<![\p{L}\p{N}_$./{-])\p{Lu}\p{Ll}+(?:\p{Lu}\p{L}*)?(?:[ -]\p{Lu}\p{Ll}+(?:\p{Lu}\p{L}*)?)*(?![\p{L}\p{N}_({]|\.\w)/gu)) {
        const parts = match[0].split(/[ -]/);
        if (program && /-/.test(match[0])) continue;
        const before = line.slice(0, match.index).trimEnd();
        if (parts.length > 1 && /(^|[.!?:>|"“#*[(-])$/.test(before) && small.has(parts[0].toLowerCase())) parts.shift();
        if (parts.every((part) => KNOWN.has(part) || small.has(part.toLowerCase()) || plain(part) === plain(owner ?? ""))) continue;
        if (parts.length === 1 && !/\b(Dr|Mr|Mrs|Ms|St|Prof)\.$/.test(before) && /(^|\/\/|[.!?:>|"“#*[(-]|\d\.)$/.test(before)) /^#/.test(line) || starts.add(parts[0]);
        else add(match[0].slice(match[0].indexOf(parts[0])), where);
      }
    }
    for (const [number] of body.replace(/https?:\S+|\b\d+(?:\.\d+){2,}\b/g, " ").matchAll(/(?<![\w.#-])(?:[€$£] ?)?\d(?:[\d., /-]*\d)?(?: ?[€$£])?(?![\w-])/g)) {
      const digits = number.replace(/\D/g, "").length;
      if (program && digits < 7) continue;
      if ((digits >= 4 || /[€$£]/.test(number)) && !/^(19|20)\d\d$/.test(number)) add(number, where);
    }
    for (const [, host, path] of body.matchAll(/https?:\/\/([a-z0-9][\w.-]*\.[a-z]{2,})(\/[\w.@-]+)?/gi)) {
      if (/(^|\.)example(\.\w+)?$/i.test(host) || /^(agentskills\.io|docs\.github\.com)$/.test(host) || /^\/(OWNER|OLD|NAME)$/.test(path ?? "") || plain((path ?? "").slice(1)) === plain(owner ?? "")) continue;
      add(host + (host === "github.com" && path ? path : ""), where);
    }
  }
  return { real, starts: [...starts].filter((word) => ![...real.keys()].some((one) => one.split(" ").includes(word))) };
}
async function names() {
  const at = isRepo && !bare && resolve(root, git("rev-parse", "--git-path", "skillful/names.json").stdout.trim());
  if (!at || !existsSync(at)) return;
  let known;
  try {
    known = JSON.parse(readFileSync(at, "utf8"));
  } catch (error) {
    return fail(`cannot read ${at}: ${error.message}`);
  }
  await section("every name, number and link that could be real is accounted for", () => {
    const mine = [...text].filter(([file]) => !/(^|\/)LICENSE$/.test(file)).map(([file, body]) => [file, prose(file, body)]);
    const messages = git("log", "--all", "--exclude=refs/stash", "--format=%s%n%b").stdout.replace(/^[A-Z][\w-]+-By:.*$/gim, "");
    const { real, starts } = couldBeReal([...mine, ["a commit message", messages]]);
    const open = [...real].filter(([what]) => !/^(invented|public: ?\S.*)$/.test(known[what] ?? ""));
    for (const [what, where] of open) fail(`${where}: "${what}" could be real`);
    if (open.length) console.log(`      Take each of them out, or say what it is in ${at}:\n      { "NAME": "invented", "OTHER": "public: WHAT IT IS" }`);
    const rest = starts.filter((word) => !known[word]);
    if (rest.length) console.log(`note  these only ever begin a sentence, so they were not counted. Is one of them a name? ${rest.join(", ")}`);
  });
}

async function privateDetails() {
  if (!bare) {
    await section(`no private details in ${text.size} files`, () => {
      for (const [file, body] of text) {
        report(`the file name ${file}`, file);
        body.split("\n").forEach((line, i) => report(`${file}:${i + 1}`, line));
      }
    });
  }
  if (binary.length) look(`not searched, open them yourself: ${binary.join(", ")}`);
  for (const file of binary) {
    const bytes = readFileSync(join(root, file)).toString("latin1");
    if (/Exif\0\0|eXIf|[tiz](?:EXt|TXt)|ns\.adobe\.com\/xap|\/Author ?\(/.test(bytes)) look(`${file} carries metadata, perhaps a place, a camera or an author: exiftool -all= takes it out`);
  }
  if (!isRepo) return;
  const all = ["--exclude=refs/stash", "--all"];
  const commits = Number(git("rev-list", "--count", ...all).stdout) || 0;
  await section(`no private details in ${commits} commit(s)`, () => {
    if (!commits) return look("nothing is committed yet; run this again after the commit");
    let at = "";
    const pictures = new Set();
    const log = git("log", ...all, "-m", "-p", "--no-color", "--no-ext-diff", "--no-textconv", "--format=%x00%h%n%an <%ae>%n%cn <%ce>%n%B");
    if (log.status !== 0) fail("the history could not be read, so it was not searched");
    for (const line of log.stdout.split("\n")) {
      if (line.startsWith("\0")) at = `commit ${line.slice(1)}`;
      else if (!/^(?: |-(?!--)|@@|index )/.test(line)) report(at, line.replace(/^\+/, ""));
      const picture = line.match(/^Binary files .* and b\/(.+) differ$/)?.[1];
      if (picture && !binary.includes(picture)) pictures.add(picture);
    }
    if (pictures.size) look(`only in old commits, and not searched: ${[...pictures].join(", ")}`);
    for (const line of git("for-each-ref", "--format=%(refname:short) %(taggername) %(taggeremail) %(contents:subject) %(contents:body)", "refs/heads", "refs/tags").stdout.split("\n")) report("a branch or tag", line);
    const people = new Set(git("log", ...all, "--format=%an%n%cn").stdout.split("\n").filter((n) => n && n !== "author" && plain(n) !== plain(owner ?? "") && n !== "GitHub"));
    for (const person of people) if (!allowed(person)) look(`commits carry the name "${person}"`);
  });
}

if (values.draft) await draft();
else if (!values.search) await form();
await privateDetails();
if (!values.search && !values.draft) await names();
if (!values.search && !values.draft) {
  await links();
  await section("everything is committed", () => {
    if (git("status", "--porcelain").stdout.trim()) fail("some files are not committed, so what was checked is not what a push sends");
  });
}
console.log(fails ? `\n${fails} to fix, ${looks} to look at` : `\npassed, ${looks} to look at`);
process.exit(fails ? 1 : 0);
