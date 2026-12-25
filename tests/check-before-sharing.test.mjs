import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { spawn } from "node:child_process";
import { change, check, commit, drafted, finished, folder, git, json, passes, privates, read, scripts } from "./test-helpers.mjs";

test("a home folder, an address, a key and a name are found in a file, in the draft, and in the history after they are deleted", (t) => {
  for (const [what, sample] of Object.entries(privates)) {
    const repo = finished(t, { word: "quentin" });
    const before = read(repo, "README.md");
    writeFileSync(join(repo, "README.md"), `${before}${sample}\n`);
    commit(repo);
    assert.match(check(repo).out, /FAIL {2}README\.md:\d+/, what);
    writeFileSync(join(repo, "README.md"), before);
    commit(repo);
    const later = check(repo);
    assert.equal(later.code, 1, what);
    assert.match(later.out, /FAIL {2}commit /, what);
    const draft = drafted(t);
    json(draft, "draft.json", { line: `Tea. ${sample}` });
    assert.equal(check("--draft", draft, "--word", "Quentin").code, 1, what);
  }
});

test("a private detail is found on a commit, on a tag, in a branch name and inside a photo", (t) => {
  const repo = finished(t, { word: "quentin" });
  git(repo, "-c", `user.email=${privates["an email address"]}`, "commit", "-q", "--allow-empty", "-m", "Empty");
  git(repo, "tag", "-a", "x", "-m", "For Quentin");
  git(repo, "branch", "fix/quentin");
  writeFileSync(join(repo, "photo.jpg"), Buffer.concat([Buffer.from([255, 216, 255, 225, 0, 40]), Buffer.from("Exif\0\0MM")]));
  commit(repo);
  const { out } = check(repo);
  assert.match(out, /FAIL {2}commit \w+: an email address/);
  assert.match(out, /FAIL {2}a branch or tag: a name to keep out/);
  assert.match(out, /look {2}photo\.jpg carries metadata/);
});

test("a key is never printed whole, and an agreed address and a no-reply address pass", (t) => {
  const repo = finished(t);
  appendFileSync(join(repo, "README.md"), `${privates["a key"]}\n`);
  assert.ok(!check(repo).out.includes(privates["a key"]));
  const second = finished(t);
  appendFileSync(join(second, "README.md"), `${privates["an email address"]}\n`);
  commit(second, "-m", "Co-Authored-By: Bot <noreply@bots.test>");
  passes(second, "--allow", privates["an email address"]);
});

const letter = "A letter for Ms Orlova from Lakeside Clinic, 4 Mill Lane. Dr. Brandt asks for 4,310.55 on account 77-20418. See https://clinic-lakeside.test/bills for more.\n\nPhilippa forgot it.\n";
const inside = ["Ms Orlova", "Lakeside Clinic", "Mill Lane", "Brandt", "4,310.55", "77-20418", "clinic-lakeside.test"];

test("whatever could be real must be accounted for, in files, pictures and commits", (t) => {
  const repo = finished(t);
  passes(repo);
  appendFileSync(join(repo, "AGENTS.md"), letter);
  commit(repo, "-m", "Written for Hedwig");
  const { code, out } = check(repo);
  assert.equal(code, 1);
  for (const one of inside) assert.ok(out.includes(`FAIL  AGENTS.md: "${one}" could be real`), `${one}\n${out}`);
  assert.match(out, /a commit message: "Hedwig" could be real/);
  assert.match(out, /only ever begin a sentence.*Philippa/);
  const known = Object.fromEntries([...inside, "Hedwig", "Philippa"].map((one) => [one, "invented"]));
  writeFileSync(join(repo, ".git/skillful/names.json"), JSON.stringify({ ...known, Brandt: "I think it is fine" }));
  assert.match(check(repo).out, /"Brandt" could be real/);
  writeFileSync(join(repo, ".git/skillful/names.json"), JSON.stringify({ ...known, Brandt: "public: a street in the example" }));
  const later = check(repo).out;
  assert.doesNotMatch(later, /" could be real/);
  // Whoever clones it can't account for anything, and is not asked to.
  rmSync(join(repo, ".git/skillful/names.json"));
  assert.doesNotMatch(check(repo).out, /could be real/);
});

test("a skill that would not work for whoever gets it does not pass", (t) => {
  const skill = "skills/teatime/SKILL.md";
  const step = (text) => (r) => change(r, skill, "## Steps\n", `## Steps\n\n${text}\n`);
  for (const [spoil, why] of [
    [(r) => rmSync(join(r, "AGENTS.md")), /AGENTS\.md is missing/],
    [(r) => change(r, skill, "name: teatime", "name: tea"), /name is "tea", the folder is "teatime"/],
    [step("Read `references/green.md`."), /names references\/green\.md, which is not there/],
    [step("Run scripts\\brew.mjs."), /works only on Windows/],
    [step("{{What comes next}}"), /place\(s\) to fill in/],
    [(r) => change(r, "README.md", "skills add octo-cat/teatime -g", "skills add octo-cat/tea -g"), /needs the command/],
    [(r) => change(r, "README.md", "Use https://github.com/octo-cat/teatime to", "Use https://github.com/octo-cat/tea to"), /they must match/],
    [(r) => rmSync(join(r, "readme-picture.svg")), /links to readme-picture\.svg, which is not there/],
    [(r) => writeFileSync(join(r, "LICENSE"), "MIT License\n"), /says license "", LICENSE says "MIT"/],
  ]) {
    const repo = finished(t);
    spoil(repo);
    commit(repo);
    const { code, out } = check(repo);
    assert.equal(code, 1);
    assert.match(out, why);
  }
  assert.equal(check(folder(t)).code, 2, "a folder that is no repository");
});

test("a dead web address stops it, and no internet does not", async (t) => {
  const repo = finished(t);
  const server = createServer((_, answer) => answer.writeHead(404).end()).listen(0, "127.0.0.1");
  await new Promise((done) => server.once("listening", done));
  t.after(() => server.close());
  // The check skips addresses of this computer, so the test sends another one here.
  const hook = join(dirname(repo), "hook.mjs");
  writeFileSync(hook, `const real = fetch; globalThis.fetch = (url, o) => real(url.includes("dead") ? "http://127.0.0.1:${server.address().port}/" : "http://127.0.0.1:1/", o);`);
  const run = () => new Promise((done) => {
    const it = spawn(process.execPath, ["--import", hook, join(scripts, "check-before-sharing.mjs"), repo]);
    let out = "";
    it.stdout.on("data", (data) => (out += data));
    it.on("close", (code) => done({ code, out }));
  });
  writeFileSync(join(repo, ".git/skillful/names.json"), JSON.stringify({ "offline.test": "invented", "dead.test": "invented" }));
  appendFileSync(join(repo, "README.md"), "[a](https://offline.test/x)\n");
  commit(repo);
  const offline = await run();
  assert.equal(offline.code, 0, offline.out);
  assert.match(offline.out, /look {2}no answer from 1 of 1/);
  appendFileSync(join(repo, "README.md"), "[b](https://dead.test/x)\n");
  commit(repo);
  const dead = await run();
  assert.equal(dead.code, 1);
  assert.match(dead.out, /FAIL {2}README\.md links to https:\/\/dead\.test\/x/);
});
