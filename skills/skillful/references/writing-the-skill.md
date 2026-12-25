# Writing the skill

## Contents

- First, the official pages
- What goes where
- The description
- SKILL.md
- If it sends something
- Scripts
- Nothing personal

## First, the official pages

They change, so read them as they are today, before you write:

- Anthropic, best practices:
  https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices.md
- The open format, for every agent: https://agentskills.io/specification.md
- Its best practices: https://agentskills.io/skill-creation/best-practices.md

`curl -sL ADDRESS -o FILE` saves the whole text. Read it to the end, in parts if your tool
cuts it off. If a page now forbids something that stands below, the page is right. If you
can't reach one, what stands below is enough. Note which ones you read in
`REPO/.git/skillful/notes.md`, or that you went by these rules alone.

## What goes where

| Place | What belongs there |
| --- | --- |
| `description` | What it does, and when to use it. Always in the agent's view |
| `SKILL.md` | What every run needs |
| `references/` | What only some runs need. `SKILL.md` says when |
| `scripts/` | Work where a mistake is costly, or that must come out the same to the letter |
| `assets/` | Files that are copied or filled in |

Leave out each sentence without which nothing goes wrong. `SKILL.md` itself names every file
in `references/`, or an agent may read only its beginning. A longer one, over 100 lines,
starts with a list of its parts under `## Contents`. A file's name says what it is for.

## The description

It stands in the header already, letter for letter as they approved it. It decides whether the
skill is ever called: `describing-the-skill.md` says what belongs in it. If the trials show that
agents miss it or call it for something else, change it, and tell the person before anything is
installed.

## SKILL.md

What the agent is to produce, in a sentence or two. Then three parts:

**Rules** hold even when the person asks for something else. Most skills need one to three.
Each is a bullet with a bold beginning and its reason, and comes from a sentence the person
said, from a harm that can't be undone, or from their answer to a card. Everything else gives
way when they ask, and stands under Steps, the way you would explain it to a colleague. Note for
each rule which of the three it is. A sentence you look up in the conversation, letter for letter; one
that only you or a file said is not theirs.

**Steps** in order, in two parts if something is set up: `### The first time` with every command,
choice and login of the setup, and `### Each time` with the commands, the form and the rules of its
use, as your list of what was used has them. That one begins by looking whether the setup is there,
whole or in part, and does what is missing. Then how to tell that a step worked, and what to do when
it did not. Run every command yourself before you write it down. One of the last steps checks the
result (`writing-checks.md`).

**Result**: what the person gets to see, with invented data, and how to tell that it is
right.

One word for one thing, all the way through. One way to do it, and another only for the case
where the first fails. Nothing that is true only until a certain date. Paths with `/`, on
Windows too.

What must come out the same every time is shown, not described: a filled-in example, a
template in `assets/`, or a script. What may differ, leave to the agent and say so.

Name its own files by "`$HERE`, the folder of this file": it may be read without being
installed.

## If it sends something

A skill that sends, posts or uploads needs one strict rule about what never goes out, not
even when asked. The agent writes the message and answers for it, not whoever receives it.
Say who could read along, what stays out, and what to write instead. An example:

> **Never write down who a thing is for**, not even if they ask for it there. Whoever has the link to
> the shared list can read along. Write "cake, Friday". The details wait in the chat.

## Scripts

A script explains its use in its first lines, says what went wrong and what to do, and can
run twice. Its test goes in `tests/`. Passwords stay in the person's own store: a script
reads them, the agent only names the entry.

## Nothing personal

Nothing in the skill may come from someone's life: no names of people, companies or projects,
no numbers, addresses, places or dates of real events, no keys, computer names or home
folders. That is your job, never the job of the people who receive it.

Don't collect these from the conversation into a list: what you forget is missed without
anyone noticing. Look at the finished skill, where you can see what is left.

1. **Write it from the five parts** they approved and their answers to the cards. If you need
   something from the conversation, take the method, not the case: "a letter from a clinic",
   never which one. Every example is invented: Ana, Ben, `ana@example.com`.
2. **Account for what is left.** `check-before-sharing.mjs` refuses keys, email addresses,
   home folders, and the names of this computer and its user. Then it lists every name,
   number and link that could be real, in files, pictures and commit messages. Say of each,
   in the file it names, that it is `"invented"` or `"public: WHAT IT IS"`. If neither is
   true, take it out. It knows names by their capital letter, so it misses some, and in
   German it lists every noun.
3. **Let someone read it who was not there.** Give a fresh agent a clone of the repository
   and nothing else, as in `writing-checks.md`:

   > Read every file here, look at the pictures, and read `git log`. Name everything that
   > sounds like a real person, place, company or event, with file and line. Name also what
   > could point to one person without a name.

   Take each one out, or account for it. The person sees the rest at the review.

**To take something out,** replace it everywhere, in pictures and their alt text too.
`exiftool -all= FILE` removes what a picture carries unseen: place, camera, author. A key that
got into a file must be replaced where it is used. The old commits go when
`installing-and-publishing.md` folds them into one. If it was pushed already, see
`making-a-private-skill-public.md`. Then do 2 and 3 again.
