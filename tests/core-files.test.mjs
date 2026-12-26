import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Whoever takes one away on purpose takes it out here too.
const CORE = [
  ".gitignore",
  "AGENTS.md",
  "CLAUDE.md",
  "LICENSE",
  "README.md",
  "readme-picture.png",
  "skills/skillful/SKILL.md",
  "skills/skillful/assets/browser-page/page.html",
  "skills/skillful/assets/browser-page/page.js",
  "skills/skillful/assets/browser-page/style.css",
  "skills/skillful/assets/new-skill-templates/AGENTS.template.md",
  "skills/skillful/assets/new-skill-templates/README.template.md",
  "skills/skillful/assets/new-skill-templates/SKILL.template.md",
  "skills/skillful/assets/new-skill-templates/readme-picture.template.svg",
  "skills/skillful/assets/new-skill-templates/trial-tasks.template.md",
  "skills/skillful/references/asking-hard-questions.md",
  "skills/skillful/references/describing-the-skill.md",
  "skills/skillful/references/drawing-the-picture.md",
  "skills/skillful/references/filling-in-the-browser-page.md",
  "skills/skillful/references/installing-and-publishing.md",
  "skills/skillful/references/is-it-still-a-skill.md",
  "skills/skillful/references/making-a-private-skill-public.md",
  "skills/skillful/references/planning-how-it-is-built.md",
  "skills/skillful/references/writing-checks.md",
  "skills/skillful/references/writing-the-readme.md",
  "skills/skillful/references/writing-the-skill.md",
  "skills/skillful/scripts/check-before-sharing.mjs",
  "skills/skillful/scripts/check-the-back.mjs",
  "skills/skillful/scripts/create-skill-files.mjs",
  "skills/skillful/scripts/show-in-browser.mjs",
  "tests/trial-tasks.md",
];

test("no core file of the repository or of the skill is missing or empty", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  assert.deepEqual(CORE.filter((file) => !existsSync(join(root, file)) || !statSync(join(root, file)).size), [], "missing or empty");
});
