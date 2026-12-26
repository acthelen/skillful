// What the tests share. They run the scripts as an agent does, in throwaway folders and
// without the web. Private-looking samples are put together at run time, so that the check
// passes on this repository.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { wordsOf } from "../skills/skillful/assets/browser-page/page.js";

export const scripts = join(dirname(fileURLToPath(import.meta.url)), "..", "skills", "skillful", "scripts");
// The words of the page by name, so that changing them in page.html is enough.
export const word = wordsOf([...readFileSync(join(scripts, "..", "assets", "browser-page", "page.html"), "utf8").matchAll(/data-word="([^"]+)"[^>]*>([^<]*)</g)].map((one) => one.slice(1)));
// A stand-in for gh: it knows one account, so that no test asks GitHub.
const bin = mkdtempSync(join(tmpdir(), "skillful-gh-"));
process.on("exit", () => rmSync(bin, { recursive: true, force: true }));
writeFileSync(join(bin, "gh"), '#!/bin/sh\n[ "$2" = users/octo-cat ] && echo 12345\n[ "$2" = user ] && echo octo-cat\n', { mode: 0o755 });
// The settings of whoever runs the tests must not reach into the throwaway repositories.
export const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/.test(key)));
env.PATH = `${bin}:${env.PATH}`;
export function node(script, ...args) {
  const run = spawnSync(process.execPath, [join(scripts, script), ...args], { encoding: "utf8", env });
  return { code: run.status, out: run.stdout + run.stderr };
}
export const tryGit = (repo, ...args) => spawnSync("git", ["-C", repo, ...args], { encoding: "utf8", env });
export function git(repo, ...args) {
  const run = tryGit(repo, ...args);
  assert.equal(run.status, 0, run.stderr);
  return run.stdout;
}
export const commit = (repo, ...how) => (git(repo, "add", "-A"), git(repo, "commit", "-q", "-m", "Change", ...how));
export const read = (repo, file) => readFileSync(join(repo, file), "utf8");
export const json = (repo, file, more) => writeFileSync(join(repo, file), JSON.stringify({ ...JSON.parse(read(repo, file)), ...more }));
export const change = (repo, file, from, to) => {
  assert.ok(read(repo, file).includes(from), `${file} has no ${from}`);
  writeFileSync(join(repo, file), read(repo, file).replace(from, () => to));
};
export function folder(t) {
  const dir = mkdtempSync(join(tmpdir(), "skillful-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}
export const fill = (repo, file) => writeFileSync(join(repo, file), read(repo, file).replace(/\{\{[^{}]*\}\}/g, "text").replace(/\[([^\]]+)\]\(https:[^)]+\)/g, "$1"));

// A draft as it is when the person has said yes.
// backFor: how it is built, with a keeper for each line in front.
export const backFor = ({ get, how }, more = {}) => ({
  short: "The agent counts, and rings once.",
  result: [{ text: "Your tea is ready.", by: "agent", note: "the one ring" }, { text: "Green tea", by: "you", note: "what you said" }],
  ways: [{ when: "You brew tea", steps: [{ who: "you", does: "Say which tea." }, { who: "agent", decides: "Is the tea ready?", free: "how strong it is", no: "It counts on." }, { who: "agent", does: "Rings once." }] }],
  outside: [],
  fails: [{ if: "The computer sleeps", then: "Nothing rings. You look at the clock." }],
  keeps: [...get, ...how].map((line) => ({ line, by: [{ who: "agent", how: "is told so" }] })),
  setup: [], files: [{ path: "SKILL.md", for: "what every agent reads" }], commands: [], ...more,
});
export const PARTS = {
  name: "teatime", line: "Tea, on time.", description: "Times tea. Use when the user brews tea. Not for coffee.",
  get: ["**One ring** - it rings once, when the tea is ready.", "**Any tea** - green, black or your own.", "**Quiet nights** - it never rings after ten."],
  how: ["**Say which tea.** Your agent knows how long it takes.", "**Do something else.** It counts the minutes.", "**Pour.** It has rung once."],
};
PARTS.back = backFor(PARTS);
export const ANSWERED = ["start", "carried", "chosen", "again"].map((side) => ({ side, card: `Card about ${side}`, answer: side === "start" ? "Any tea, but <never> coffee." : `Yes to ${side}.`, by: "person" }));
export function drafted(t, where = ["github"]) {
  const draft = join(folder(t), "draft");
  const made = node("create-skill-files.mjs", "teatime", "--draft", draft);
  assert.equal(made.code, 0, made.out);
  json(draft, "draft.json", { ...PARTS, round: 2, cards: [], answered: ANSWERED, where });
  return draft;
}
export function finished(t, { where, word } = {}) {
  const draft = drafted(t, where);
  const repo = join(folder(t), "teatime");
  const made = node("create-skill-files.mjs", "teatime", "--build", draft, "--in", dirname(repo));
  assert.equal(made.code, 0, made.out);
  const skill = "skills/teatime/SKILL.md";
  const github = existsSync(join(repo, "README.md"));
  if (github) change(repo, "README.md", "{{What the picture shows, in words}}", "You type: /teatime green tea. You get: Tea is ready.");
  change(repo, skill, "{{What holds even when", "- **Never boil it dry.** {{What holds even when");
  for (const file of ["tests/trial-tasks.md", skill, ...(github ? ["README.md", "readme-picture.svg"] : [])]) fill(repo, file);
  if (word) git(repo, "config", "--add", "check.word", word);
  commit(repo);
  return repo;
}
export const check = (repo, ...args) => node("check-before-sharing.mjs", repo, ...args);
export const passes = (repo, ...args) => {
  const { code, out } = check(repo, ...args);
  assert.equal(code, 0, out);
  assert.doesNotMatch(out, /^(FAIL|look)/m);
};

export const privates = {
  "a home folder": ["/Users", "marlene", "notes"].join("/"),
  "an email address": ["marlene", "corp-mail.test"].join("@"),
  "a key": `ghp_${"a1B2".repeat(9)}`,
  "a name to keep out": "Ask Quentin about it",
};
