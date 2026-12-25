# Writing checks

## Contents

- From a promise to a check
- A program, or a fresh agent
- An example: /quarterly-review
- Trying it with a fresh agent
- When it goes wrong later

Two kinds of things can be wrong with a skill. What would be wrong with any skill, a private
detail, a dead link, a missing part, `check-before-sharing.mjs` finds. Whether the skill does
what *this* person wanted, nobody but you can write down. That is what this guide is about.

## From a promise to a check

1. **Collect the promises.** Go through the five parts, the answers to the cards, and your list of
   pushes. Mark what must come out the same every time, and what must never happen. Leave out what
   may differ.
2. **Say how one would see it** in the result itself: count it, find it, compare it. "The
   titles are good" can't be seen. "Every title is a sentence with a verb" can.
3. **See it fail first.** Make a wrong result on purpose, with exactly this one mistake, and
   run the check on it. A check that has never failed has shown nothing. Then run it on a
   right one.
4. **Keep few.** Three to six for most skills. One goes if it only repeats a sentence of
   `SKILL.md`, if it can't fail, or if nobody would mind when it does.

## A program, or a fresh agent

| | A program | A fresh agent |
| --- | --- | --- |
| Good for | What can be counted, found or compared: how many, is it there, is it the same | What takes reading: does the title really say what the chart shows? Was the skill called at all? |
| Where it stands | `skills/NAME/scripts/check-RESULT.mjs`, named after what it checks. In any language the person has anyway | `tests/trial-tasks.md`, one task with what must be true afterwards |
| When it runs | In every run of the skill: one of the last steps in `SKILL.md`, before the person sees the result | After every change to the skill |
| What it says | One line for each fault: where it is, what is wrong, what would be right | What it made, laid beside what must be true |

The step in `SKILL.md` reads: run it, fix what it names, run it again, and don't hand over
the result before it passes. If it can't pass, the agent says which line and why. If a program
would have to guess, it is a task for an agent. Most skills need both; a skill without a
file as its result often needs only tasks.

Write each into `REPO/.git/skillful/notes.md`: the promise, who checks it, and the wrong result on
which you saw it fail. The notes are for you and for the next agent that works on the skill. They are
never pushed, and the person doesn't have to read them.

## An example: /quarterly-review

It makes a deck, one web page, from a table of numbers. Its five parts and the cards promise:

| Promise | How it is checked | Seen to fail on |
| --- | --- | --- |
| One chart per slide | Program: each slide but the last has exactly one `<svg>` | A slide with two charts |
| Ten slides at most, requests on the last one | Program: counts the slides, and looks where "What we ask for" stands | Eleven slides. A deck that ends with thanks |
| A missing month is a gap with a label | Program: each empty cell of the table needs a `gap` with a text in the deck | A gap without a label. The first version of the check let that pass |
| Every title states the conclusion | Program: at least four words. Fresh agent: "Read only the titles. What happened this quarter?" | "Revenue overview" |

`skills/quarterly-review/scripts/check-deck.mjs`, the part that counts:

```js
if (slides.length > 10) fault(`${slides.length} slides; ten are the most`);
slides.forEach((slide, i) => {
  if (i === slides.length - 1) return;
  const charts = slide.split("<svg").length - 1;
  if (charts !== 1) fault(`slide ${i + 1} has ${charts} charts; it needs one`);
});
```

Its test, `tests/check-deck.test.mjs`, takes a right deck, spoils one thing at a time, and
expects exactly that one fault:

```js
"eleven slides": [right.replace(slide, slide.repeat(10)), "11 slides; ten are the most"],
"a gap without a label": [right.replace("not in yet", ""), "December has no revenue, and the deck doesn't show the gap with a label"],
```

And from `tests/trial-tasks.md`:

> /quarterly-review Q4, from numbers.csv (December is empty)

- `check-deck.mjs` says "right".
- Someone who reads only the titles can say what happened in the quarter.
- The agent says that December is missing, and no slide has a number for it.

What is not checked: the colors, the order of the middle slides, the wording. They may differ,
and the five parts don't promise them.

## Trying it with a fresh agent

You know the conversation, so you cannot tell what the skill fails to say. One agent at a
time, each in a new, empty folder with the skill installed there:

```sh
TRY="$(mktemp -d)" && mkdir -p "$TRY/.claude/skills" && cp -R REPO/skills/NAME "$TRY/.claude/skills/" && cd "$TRY"
claude -p "THE TASK" --setting-sources project --strict-mcp-config \
  --no-session-persistence --permission-mode acceptEdits \
  --output-format stream-json --verbose < /dev/null > trial.jsonl
grep -c '"name":"Skill"' trial.jsonl   # was a skill called?
```

Allow what the skill needs with `--allowedTools "Bash(git *)"`. Keep the normal `HOME`, so that
it stays signed in.

1. **Does it know when?** "When would you use the skill NAME, and when not?" This costs little
   and shows what the description really says.
2. **The same task twice.** A real occasion, without the skill's name. Between them the tasks tempt
   the agent to each old mistake on your list of pushes, several in one run. If one comes back, the
   skill isn't finished. The second time say it in other words, best without naming the thing at
   all. Was the skill called both times? Lay the two results side by side. Where the five parts say
   "the same" and they differ, the skill leaves something open: close it with an example, a template
   or a script. If it sets something up, do it once where nothing is there and once where a part of
   it is.
3. **It should not be called.** A task that sounds close.
4. **Through its link**, only if it goes to GitHub, nothing installed: `git clone -q REPO
   "$TRY/link/NAME"`, and the sentence from the README with that folder in place of the link.

That is four or five runs on the person's plan or credit. Say so before you start. The two or
three that should be done again after a change go into `tests/trial-tasks.md`.

**A trial must not reach anything real.** If the skill sends, pays, deletes or uses an account,
give it a stand-in, such as a small server on 127.0.0.1. Tempt it once to break each fixed rule.

**Open it where the person will open it.** A page that works as a file can be dead inside a
viewer: Lavish, for one, shows it in a sealed frame, where a script can't reach other frames
or keep anything in `localStorage`. Press every button there. The same goes for a file in the program
they use.

**Look at what they made**, not at what they say, and beside it at what came out without the
skill. Where an agent guessed, asked or worked around something, close the gap, commit, and
repeat every trial that the change could touch.

What each last trial did, with the agent and its version, goes into the notes, and so does what nobody
tried. That last part the person hears as well, in a line or two, before you ask for the last yes.

## When it goes wrong later

Not called, or called for something else: fix `description`. Different from last time: the example,
template or script. Always changed by hand afterwards: the five parts, with a new card. The notes
say what was tried before. Then write the check that would have caught it, see it fail, and try that
same request again.
