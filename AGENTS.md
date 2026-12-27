# Working on skillful

The skill is `skills/skillful/`; only that folder gets installed. `README.md` is for people.

- Keep `SKILL.md` to what every run needs.
- `assets/new-skill-templates/` goes into every skill it makes; none of it is about this one.
- How the pages look is only in `assets/browser-page/style.css`, and a theme is its first block. What they
  say is only in `page.html` beside it, each sentence once: a script fetches it by name. The four
  labels above the questions are in `page.js`.
- After changing a script or a page: `node --test tests/*.test.mjs`. Before a commit:
  `node skills/skillful/scripts/check-before-sharing.mjs .`
- After changing the instructions, do the tasks in `tests/trial-tasks.md` with an agent that has
  only the installed skill.
- No real names, paths, addresses or data in files, examples or commits.

The tests try three things: the pages as people use them, what the scripts do, and that no core file
is missing. None checks wording, comments, or how a file is written. What each file in `tests/` proves:

- `page.test.mjs`: in a real Chrome, what somebody selects and types is sent right, is there again after
  a reload, and is gone once sent. The sheet turns over and back, and no answer is lost. Nothing an
  agent writes becomes HTML. Without Chrome it is skipped.
- `show-in-browser.test.mjs`: the start is asked first, there are at most three rounds of six, no
  answer is put in the person's name that isn't theirs, and nobody waits on a page that was refused.
  No line in front is without what keeps it on the back, and the back names the files that are really
  there.
- `create-skill-files.test.mjs`: a new skill gets the right files and nobody's address, nothing is
  overwritten, and private details can't be pushed.
- `check-before-sharing.test.mjs`: the check finds private details, in the files and in every old
  commit, and a skill that would not work for whoever gets it.
- `core-files.test.mjs`: every file of the repository and the skill is there.
- `trial-tasks.md`: skillful still makes good skills. Only an agent can show that, not a program.
- `test-helpers.mjs` proves nothing. It makes the small example skills that the tests work on.
