#!/usr/bin/env node
// create-skill-files.mjs - lay out a new skill, always in the same form.
//
// usage: node create-skill-files.mjs NAME --draft FOLDER
//        node create-skill-files.mjs NAME --build FOLDER [--in FOLDER]
//        node create-skill-files.mjs NAME --github REPOSITORY [--owner GITHUB_NAME]
//        node create-skill-files.mjs NAME --from REPOSITORY --owner GITHUB_NAME [--in FOLDER] [--word TEXT]...
//
// --draft  only what comes first: draft.json in a new FOLDER, with the five parts that the
//          person approves, how it is built (back), and the first cards
// --build  the repository FOLDER/NAME (--in, or else the current folder) from the draft they
//          said yes to, on branch main, with nothing committed yet. The description is already
//          in SKILL.md, letter for letter. Only if it goes to GitHub does it get a README.md and
//          its picture as well, with what they approved already in it
// --github the same README.md and picture for a REPOSITORY made without them, when the person
//          wants it on GitHub after all, and the account in its commits from now on
// --from   the same from the last commit of an old REPOSITORY, without its history.
//          The old one is only read. --word is a name found in that history: the check
//          before each push looks for it. It is never pushed itself
//
// What is only for you and the check stays in .git/skillful and is never pushed: the
// draft they said yes to, as approved.json and as draft.json, your notes.md and names.json. A hook in .git runs the check before each push.
//
// Text left to write stands in {{...}}. Commits never carry the computer's own name and
// address: with GitHub they carry the account's no-reply address, without it nobody's.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const USAGE = "usage: node create-skill-files.mjs NAME (--draft FOLDER | --build FOLDER | --github REPOSITORY | --from REPOSITORY --owner GITHUB_NAME [--word TEXT]...) [--in FOLDER]";
function stop(message) {
  console.error(`create-skill-files: ${message}`);
  process.exit(1);
}
let parsed;
try {
  const text = { type: "string" };
  parsed = parseArgs({ allowPositionals: true, options: { draft: text, build: text, github: text, from: text, owner: text, in: { type: "string", default: "." }, word: { type: "string", multiple: true, default: [] } } });
} catch (error) {
  stop(`${error.message}\n${USAGE}`);
}
const { values, positionals: [name, ...more] } = parsed;
if (!name || more.length || [values.draft, values.build, values.github, values.from].filter(Boolean).length !== 1) stop(USAGE);
if (values.from && !/^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(values.owner ?? "")) stop("--from needs --owner, the name of the account on GitHub");
if (values.word.length && !values.from) stop("--word goes with --from. In a new skill check-before-sharing.mjs lists every name by itself");
if (name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) stop(`"${name}" cannot be the name: lowercase letters, digits and single hyphens, 64 at most`);
if (/claude|anthropic/.test(name)) stop(`"${name}" cannot be the name: "claude" and "anthropic" are reserved`);

const here = dirname(fileURLToPath(import.meta.url));
const git = (cwd, args, options = {}) => spawnSync("git", ["-C", cwd, ...args], { encoding: "utf8", maxBuffer: 1 << 29, ...options });
const text = (path) => readFileSync(path, "utf8");
const template = (file) => text(join(here, "..", "assets", "new-skill-templates", file)).replaceAll("{{name}}", name);
const pretty = (data) => `${JSON.stringify(data, null, 2)}\n`;

if (values.draft) {
  const draft = resolve(values.draft);
  if (existsSync(draft) && readdirSync(draft).length) stop(`${draft} is not empty; nothing was changed`);
  mkdirSync(draft, { recursive: true });
  writeFileSync(join(draft, "draft.json"), pretty({
    round: 1,
    name,
    line: "{{The one main thing the skill does}}",
    description: "{{What it does. Use when ... Not for ...}}",
    get: ["**{{What they get}}** - {{what it means for them}}"],
    how: ["**{{An order or an event.}}** {{What happens then}}"],
    cards: [{ side: "start", how: "{{one or any}}", title: "{{How much does your agent set up?}}", scene: "{{Somebody does it again from the beginning, in two or three sentences}}", about: "{{The line of the five parts it asks about, letter for letter}}", choices: [{ say: "{{What that line says now, in two to six words}}", for: "{{What speaks for it, or what it costs}}", changes: "nothing" }], open: "{{What was done, and nobody said whether it belongs to the skill}}" }],
    answered: [],
    back: {
      short: "{{How it comes out right every time: who fills in what, and what puts it together}}",
      result: [{ text: "{{One line of what comes out, as it looks}}", by: "{{you, agent, or a script}}", note: "{{what that is}}" }],
      ways: [{ when: "{{What starts it}}", steps: [{ who: "agent", decides: "{{The question the agent has to answer?}}", free: "{{what the agent may choose there}}", no: "{{what happens on a no}}", held: { by: "{{the script that holds it}}", stops: "{{what it doesn't let the agent do}}" } }, { who: "{{you, agent, a script, an app or a service}}", does: "{{what happens}}", stops: "{{what a script refuses}}" }] }],
      outside: [{ name: "{{An app or a service from the steps}}", is: "{{what it really is, by its own name}}", how: "{{how the skill reaches it}}" }],
      fails: [{ if: "{{What can go wrong}}", then: "{{What happens then, and how they hear of it}}" }],
      keeps: [{ line: "{{A line of get or how, letter for letter}}", by: [{ who: "{{you, agent, or a script}}", how: "{{by what means}}" }] }],
      setup: [{ who: "{{you, agent, or a script}}", does: "{{what is done once}}" }],
      files: [{ path: "SKILL.md", for: "{{what it is for}}" }],
      commands: [{ run: "{{the command as it is typed}}", says: "{{what it answers}}" }],
    },
  }));
  console.log(`made ${draft}\nnext: write draft.json there`);
  process.exit(0);
}

const build = values.build && resolve(values.build);
const later = values.github && resolve(values.github);
if (later && !existsSync(join(later, ".git", "skillful", "draft.json"))) stop(`${later} was not made by this script; write its README.md by hand`);
if (later && existsSync(join(later, "README.md"))) stop(`${later} has a README.md already; nothing was changed`);
const approved = later ? JSON.parse(text(join(later, ".git", "skillful", "draft.json"))) : build && existsSync(join(build, "draft.json")) ? JSON.parse(text(join(build, "draft.json"))) : {};
if ((build || later) && approved.name !== name) stop(`${build ?? later} has no draft.json for /${name}. If the person chose another name, change it there first`);
if (build && approved.cards?.length) stop(`${build}/draft.json still has open cards; nothing is built before the yes`);
const where = later ? [...new Set([...(approved.where ?? []), "github"])] : approved.where ?? [];
if (build && !where.length) stop(`${build}/draft.json does not say where the skill goes: "where"`);
if (build) {
  const check = spawnSync(process.execPath, [join(here, "check-before-sharing.mjs"), "--draft", build], { encoding: "utf8" });
  if (check.status !== 0) stop(`the check of the draft fails; fix that first:\n${check.stdout}${check.stderr}`);
}
const online = where.some((one) => ["github", "public"].includes(one));
const gh = (...args) => spawnSync("gh", ["api", ...args], { encoding: "utf8", timeout: 10000 }).stdout?.trim() ?? "";
const owner = values.owner ?? (online ? gh("user", "--jq", ".login") : undefined);
if (online && !owner) stop("the skill goes to GitHub, and gh does not say to which account: gh auth login, or --owner GITHUB_NAME");

const ONLINE = "- Once it is on GitHub, change it on a branch and through a pull request, never on `main`.\n";
// Only for GitHub: the page people see there, with "Install" as it is from there.
function publicPage(repo) {
  const fence = (kind, body) => `\`\`\`${kind}\n${body}\n\`\`\`\n`;
  const request = "{{a real request}}";
  const points = {
    line: approved.line, get: approved.get.map((one) => `- ${one}`).join("\n"), how: approved.how.map((one, i) => `${i + 1}. ${one}`).join("\n"),
    install: `${fence("sh", `npx skills add ${owner}/${name} -g`)}\nThen ask your agent:\n\n${fence("text", `/${name} ${request}`)}\nOr install nothing and paste this:\n\n${fence("text", `Use https://github.com/${owner}/${name} to ${request}`)}`.trimEnd(),
  };
  writeFileSync(join(repo, "README.md"), template("README.template.md").replace(/\{\{(line|install|get|how)\}\}/g, (_, slot) => points[slot]));
  writeFileSync(join(repo, "readme-picture.svg"), template("readme-picture.template.svg"));
  const agents = text(join(repo, "AGENTS.md"));
  if (!agents.includes(ONLINE)) writeFileSync(join(repo, "AGENTS.md"), agents.replace("\n- ", () => `\n${ONLINE}- `));
}
function signs(repo) {
  // GitHub links commits of newer accounts only by the address with the account's number.
  const id = owner ? gh(`users/${owner}`, "--jq", ".id") : "";
  const [who, address] = owner ? [owner, `${/^\d+$/.test(id) ? `${id}+` : ""}${owner}@users.noreply.github.com`] : ["author", "author@example.com"];
  git(repo, ["config", "user.name", who]);
  git(repo, ["config", "user.email", address]);
  return `commits there carry: ${who} <${address}>`;
}
if (later) {
  publicPage(later);
  writeFileSync(join(later, ".git", "skillful", "draft.json"), pretty({ ...approved, where }));
  console.log(`made README.md and readme-picture.svg in ${later}\n${signs(later)}\nnext: write both, and show them`);
  process.exit(0);
}

const parent = resolve(values.in);
if (!existsSync(parent)) stop(`${parent} does not exist`);
const target = join(parent, name);
if (git(parent, ["rev-parse", "--is-inside-work-tree"]).stdout?.trim() === "true" && git(parent, ["check-ignore", "-q", target]).status !== 0) {
  stop(`${parent} is inside another git repository, which would take the new one in; choose a folder outside it with --in, or one it ignores`);
}
if (existsSync(target)) stop(`${target} already exists; nothing was changed`);
const old = values.from && git(resolve(values.from), ["archive", "--format=tar", "HEAD"], { encoding: "buffer" });
if (old && old.status !== 0) stop(`cannot read ${values.from}: ${old.stderr || old.error?.message}`);

mkdirSync(target);
if (old) {
  const unpacked = spawnSync("tar", ["-xf", "-", "-C", target], { input: old.stdout });
  if (unpacked.status !== 0) stop(`cannot unpack the old files into ${target}: ${unpacked.stderr}`);
} else {
  mkdirSync(join(target, "skills", name), { recursive: true });
  writeFileSync(join(target, "skills", name, "SKILL.md"), template("SKILL.template.md").replace("{{description}}", () => approved.description));
  writeFileSync(join(target, "AGENTS.md"), template("AGENTS.template.md"));
  mkdirSync(join(target, "tests"));
  writeFileSync(join(target, "tests", "trial-tasks.md"), template("trial-tasks.template.md"));
  writeFileSync(join(target, "CLAUDE.md"), "@AGENTS.md\n");
  writeFileSync(join(target, ".gitignore"), ".DS_Store\n.env\nnode_modules/\n");
  if (online) publicPage(target);
}
const made = git(target, ["init", "-q", "-b", "main"]);
if (made.status !== 0) stop(`the files are in ${target}, but git init failed: ${made.stderr || made.error?.message}`);

const kept = join(target, ".git", "skillful");
mkdirSync(kept);
writeFileSync(join(kept, "names.json"), "{}\n");
writeFileSync(join(kept, "notes.md"), `# Notes on /${name}

For whoever works on it next. Never pushed, and nobody has to read them.

## Where each fixed rule comes from: a sentence of theirs, a harm, or an answer to a card
## What must come out right, who checks it, and the wrong result on which it was seen to fail
## Tried: the agent and its version, the task, what came out
## Not tried
## Official pages read, and when
`);
// Once as they approved it, and once for you to change when the skill turns out otherwise.
if (build) for (const file of ["approved.json", "draft.json"]) cpSync(join(build, "draft.json"), join(kept, file));
else {
  // What the old one said, to show what is different in the new one.
  for (const [file, from] of [["README.md", "README.md"], ["SKILL.md", join("skills", name, "SKILL.md")]]) writeFileSync(join(kept, file), existsSync(join(target, from)) ? text(join(target, from)) : "");
  writeFileSync(join(kept, "draft.json"), pretty({ name, answered: [], where: ["public"] }));
}

// The guard before a push stays in .git too: a copy of the check, and a hook that runs it.
const hooks = join(target, ".git", "hooks");
mkdirSync(hooks, { recursive: true });
// Someone may keep the hooks of all their repositories elsewhere; this one needs its own.
if (git(target, ["config", "core.hooksPath"]).stdout?.trim()) git(target, ["config", "core.hooksPath", hooks]);
cpSync(join(here, "check-before-sharing.mjs"), join(hooks, "check-before-sharing.mjs"));
writeFileSync(join(hooks, "pre-push"), `#!/bin/sh
# main changes through a pull request, so that there is always a way back.
while read -r _ _ target there; do
  case "$target $there" in
    "refs/heads/main "*[!0]*)
      echo "not pushed: main changes through a pull request. Push a branch instead:" >&2
      echo "  git switch -c NAME && git push -u origin NAME" >&2
      exit 1 ;;
  esac
done
top="$(git rev-parse --show-toplevel)"
hooks="$(cd "$(dirname "$0")" && pwd)"
unset $(git rev-parse --local-env-vars)
exec node "$hooks/check-before-sharing.mjs" "$top"
`, { mode: 0o755 });
for (const word of ["skillful", ...values.word]) if (word !== name) git(target, ["config", "--add", "check.word", word]);

console.log(`made ${target}\n${signs(target)}\nnext: ${old ? "clean the files, commit once, run the check" : `write skills/${name}/SKILL.md${online ? ", README.md and its picture" : ""}`}`);
