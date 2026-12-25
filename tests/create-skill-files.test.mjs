import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { PARTS, change, check, commit, drafted, env, fill, finished, folder, git, json, node, passes, privates, read, tryGit } from "./test-helpers.mjs";

const create = (...args) => node("create-skill-files.mjs", ...args);

test("a new skill gets the right files and what they said yes to, and nobody's address", (t) => {
  const always = [".gitignore", "AGENTS.md", "CLAUDE.md", "skills/teatime/SKILL.md", "tests/trial-tasks.md"];
  for (const [where, files, author] of [
    [["computer"], always, "author <author@example.com>"],
    [["github"], [...always, "README.md", "readme-picture.svg"], "octo-cat <12345+octo-cat@users.noreply.github.com>"],
  ]) {
    const repo = finished(t, { where });
    assert.deepEqual(git(repo, "ls-files").trim().split("\n").sort(), files.sort());
    assert.equal(git(repo, "log", "-1", "--format=%an <%ae>").trim(), author);
    assert.ok(read(repo, "skills/teatime/SKILL.md").includes(PARTS.description));
    if (files.includes("README.md")) for (const part of [PARTS.line, ...PARTS.get, ...PARTS.how]) assert.ok(read(repo, "README.md").includes(part), part);
    passes(repo);
  }
});

test("nothing of theirs is overwritten, and nothing is built before the yes", (t) => {
  const dir = folder(t);
  const draft = drafted(t);
  const build = (more) => {
    if (more) json(draft, "draft.json", more);
    return create("teatime", "--build", draft, "--in", dir).out;
  };
  assert.match(create("teatime", "--draft", draft).out, /not empty; nothing was changed/);
  mkdirSync(join(dir, "teatime"));
  writeFileSync(join(dir, "teatime", "mine"), "keep");
  build();
  assert.deepEqual(readdirSync(join(dir, "teatime")), ["mine"]);
  rmSync(join(dir, "teatime"), { recursive: true });
  git(dir, "init", "-q");
  assert.match(build(), /inside another git repository/);
  rmSync(join(dir, ".git"), { recursive: true });
  assert.match(build({ cards: [{ title: "Hot?" }] }), /open cards; nothing is built before the yes/);
  assert.match(build({ cards: [], where: undefined }), /does not say where the skill goes/);
  assert.deepEqual(readdirSync(dir), []);
});

test("a skill that goes to GitHub after all gets its README then", (t) => {
  const repo = finished(t, { where: ["claude"] });
  assert.match(create("other", "--github", repo).out, /no draft\.json for \/other/);
  const { code, out } = create("teatime", "--github", repo);
  assert.equal(code, 0, out);
  assert.match(out, /12345\+octo-cat@users/);
  assert.match(read(repo, "AGENTS.md"), /installed\.\n\n- Once it is on GitHub[^\n]*\n- Keep/);
  assert.match(create("teatime", "--github", repo).out, /README\.md already; nothing was changed/);
  assert.match(check(repo).out, /FAIL .*README\.md still has/);
  change(repo, "README.md", "{{What the picture shows, in words}}", "You type: /teatime green tea. You get: Tea is ready.");
  for (const file of ["README.md", "readme-picture.svg"]) fill(repo, file);
  commit(repo);
  passes(repo);
  rmSync(join(repo, "README.md"));
  commit(repo);
  assert.match(check(repo).out, /FAIL {2}README\.md is missing/);
});

test("the check runs before a push, and main then changes only through a pull request", (t) => {
  const repo = finished(t, { word: "quentin" });
  const remote = join(folder(t), "there.git");
  git(dirname(remote), "init", "-q", "--bare", remote);
  git(repo, "remote", "add", "origin", remote);
  const push = (branch) => tryGit(repo, "push", "origin", branch);
  assert.equal(push("main").status, 0);
  change(repo, "AGENTS.md", "# Working", "# Really working");
  commit(repo);
  assert.match(push("main").stderr, /through a pull request/);
  git(repo, "switch", "-q", "-c", "more");
  assert.equal(push("more").status, 0);
  change(repo, "AGENTS.md", "# Really working", "# Ask Quentin: working");
  commit(repo);
  assert.notEqual(push("more").status, 0);
  assert.doesNotMatch(git(remote, "log", "--all", "-p"), /Quentin/);
});

test("the guard holds although someone keeps the hooks of all repositories elsewhere", (t) => {
  const home = folder(t);
  writeFileSync(join(home, "gitconfig"), `[core]\n\thooksPath = ${join(home, "hooks")}\n`);
  env.GIT_CONFIG_GLOBAL = join(home, "gitconfig");
  t.after(() => { delete env.GIT_CONFIG_GLOBAL; });
  const repo = finished(t);
  const remote = join(home, "there.git");
  git(home, "init", "-q", "--bare", remote);
  change(repo, "AGENTS.md", "# Working", `# Ask ${privates["an email address"]}: working`);
  commit(repo);
  assert.match(tryGit(repo, "push", remote, "main").stdout, /FAIL .*an email address/);
});

test("going public: the old history is searched, and the new repository has none of it", (t) => {
  const old = finished(t);
  writeFileSync(join(old, "trip.md"), `Quentin called ${"+44 7700"} 900123.\n`);
  commit(old);
  rmSync(join(old, "trip.md"));
  commit(old);
  git(old, "tag", "-a", "then", "-m", privates["an email address"]);
  const work = folder(t);
  git(work, "clone", "-q", "--mirror", old, join(work, "old.git"));
  const { code, out } = check("--search", join(work, "old.git"), "--word", "Quentin");
  assert.equal(code, 1);
  for (const what of [/commit \w+: a name to keep out: Quentin/, /commit \w+: a phone number/, /a branch or tag: an email address/]) assert.match(out, what);
  mkdirSync(join(work, "github"));
  writeFileSync(join(work, "github", "issues.json"), '[{"title":"Quentin says it fails"}]');
  assert.match(check("--search", join(work, "github"), "--word", "Quentin").out, /FAIL {2}issues\.json:1: a name to keep out/);

  const head = git(old, "rev-parse", "HEAD");
  assert.match(create("teatime", "--from", old, "--in", work).out, /needs --owner/);
  assert.match(create("teatime", "--build", old, "--word", "Ana").out, /--word goes with --from/);
  assert.equal(create("teatime", "--from", old, "--owner", "octo-cat", "--in", work, "--word", "Quentin").code, 0);
  const fresh = join(work, "teatime");
  commit(fresh);
  passes(fresh);
  assert.equal(git(fresh, "rev-list", "--all", "--count").trim(), "1");
  assert.notEqual(tryGit(fresh, "cat-file", "-e", head.trim()).status, 0);
  assert.equal(git(old, "rev-parse", "HEAD"), head);
  // An old skill may never have had a page.
  git(old, "rm", "-q", "README.md");
  commit(old);
  const bare = create("teatime", "--from", old, "--owner", "octo-cat", "--in", folder(t));
  assert.equal(bare.code, 0, bare.out);
});
