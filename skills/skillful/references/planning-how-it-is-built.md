# Planning how it is built

## Contents

- Together with the front
- What can keep a line
- Script or instruction
- The slots
- An example
- When it changes

The five parts say what the person gets. The other side of the same sheet says how: they press a button in
its corner, and it turns over. It is for somebody who doesn't write software and wants to know why it will
really come out like that. You fill in the slot `back` of `draft.json`, and the page draws the diagram, the
tree and the lists from it.

## Together with the front

Work out the back while you write the first draft of the five parts, before the first question. It is the
plan that you build from, and it shows which lines in front are only wishes. Go through the front line by
line, and ask: **what makes this happen when the agent is a new one, in a hurry, and has read only the
skill?** What you find changes the front, now:

| What you find | What you do |
| --- | --- |
| Nothing can keep the line as it stands: "You never miss a page" | Say what is true: "The agent tells you in the chat what didn't get through" |
| It must be the same every time, and only an instruction says so | Give it a script, an example to copy, or a softer line |
| Nobody does a step, or nothing starts it: "every evening", and no agent is open | Find what does. If there are two ways and they set up different things, it is a question for them. If not, a plain line |
| Something can go wrong that costs them something | It belongs in front, in the step where it happens |
| A script, a file or a setting that serves no line | Leave it out |

Then follow one real occasion through the plan, from what they say to what they hold in their hands, and one
where something fails. Wherever you would have to say "somehow", something is missing.

**It must be true.** What a program, an app or a service can do, look up or try before you write it down.
What you would tell them in the chat that nobody has tried says "not tried yet" at its step here too, until
somebody has: "Opens the PDF on a phone (not tried yet)."

**What happens without the person and without an open agent has something that makes it happen.** Name that
thing in the system, as it is called on each kind of computer: launchd on a Mac, Task Scheduler on Windows,
systemd on Linux. Or the service that does it on its own computers. "A timer" explains nothing. Then say who
sets it up, what it starts, and what happens if the computer sleeps or is off at that time. All of that stands
in the diagram, as a step with `itself`. Look it up: they differ in just that.
The names of your own scripts, and what they answer, you decide here, and build them like that.

## What can keep a line

- **A script** (`scripts/...`): it does it, or refuses to go on. Say which: "adds the computer's name",
  "sends nothing without both parts".
- **The agent** (`agent`): it is told so in the instructions. Say what it is told: "is told never to write
  names or health into a page". Never make more of it than that: no "ensures", no "always".
- **The person** (`you`): they do it, choose it or look at it.
- An app or a service that has its place in the diagram, by its name.

A line has one keeper, or two if each does another part of it: the script refuses what it can see, and the
agent is told the rest. Name those that decide it, not everybody who takes part.
**That only an instruction keeps a line is no fault, and you say it openly.** "No script can know whether a
name is private" is worth more to them than a promise.

## Script or instruction

A script is worth it when at least one of these holds, and somebody would mind:

- The form must be the same to the letter, whichever agent does it.
- It counts, calculates or compares, or looks for what a rule can name.
- A slip can't be undone: something is sent, deleted, paid or given away.
- It keeps something for the next time: a choice, a record, what was done already.
- It has to run while no agent is there.

A good instruction, best with an example, is the better means when it takes judgment or taste, when a
script would have to guess, when it is done once with the person beside it, or when they look at the
result anyway. Many good skills have no script at all. Then `commands` is an empty list, and the page
says so. One script that does the whole step is better than three that each do a bit of it.

## The slots

Write as in front: "you" is the person, plain and short, and the agent is never "it". The word "script" is
explained on the page. All sentences together have at most 650 words: say each thing once, where it fits
best, and leave out what follows by itself. Any other word that only people who make software know, you explain in the same
line, or say it plainly: "every evening at six", not "a cron job". The page has all the titles.

**Who** is one of four: `you`, `agent`, a script from `files` with its folder, or the name of an app
or a service.

| Slot | What belongs in it |
| --- | --- |
| `short` | The answer to "how can it come out the same with every agent?", in at most 40 words: what the agent decides, and what the scripts hold it to |
| `result` | What comes out, as it looks, in two to six lines. `text` is the line with invented contents, `by` is who writes it, `note` what it is, in at most 12 words. If nothing can be seen, what they notice |
| `ways` | One use from beginning to end, drawn as bubbles. **It is read at one glance**, so only the steps without which nobody would understand it. A second way if something else can start it, above all if it starts by itself. That one ends where it meets the first: "Sends it, as above." `when` says what starts it |
| `steps` | In each way two to six, each with `who` and `does` (12 words). A script can have `stops`, what it refuses. `uses` lists files read or written there; the page doesn't show it. Two kinds of step are different: |
| ... the agent judges | `who` is `agent`, and instead of `does` it has `decides`: the question the agent answers for itself (10 words, "Is this worth a page?"). `free`: what the agent may choose there as it sees fit (10 words). `no`: what happens on a no (8 words); leave it out only if the question isn't one of yes or no. On a yes it goes on, so ask "Can everybody read this?", not "Is anything private?". `held`: the script that holds the agent there, `by`, and what it doesn't let the agent do, `stops` (12 words). **Whatever a script refuses of what the agent decided stands here**, not later at the step of the script: how often, what must be there, what length. If no script does, leave `held` out: the page says openly that only the instructions hold there. **Show every decision that changes what they get** |
| ... it starts by itself | `who` is `itself`. `on`: `on` and `name` for Mac, Windows and Linux, all three, or only the service that does it. Where it isn't possible yet, that is the `name`. `does`: what it starts and when, with a day and an hour as an example: "Every Friday at nine it starts page.sh." If an agent is started then, that agent is a step of its own, with what it decides while nobody watches. `set`: who sets it up, and when. `asleep` and `off`: what happens if the computer sleeps or is off then, also when nobody is told |
| `outside` | Each app or service from the steps, under the same `name`; not what stands under `itself`. `is`: what it really is, by its own name (26 words). `how`: how the skill reaches it, and who sets that up (20 words). An empty list if there is none |
| `fails` | One to three things that really can go wrong: `if`, and in `then` what happens and how they hear of it. If nothing notices it, say so |
| `keeps` | One entry for every point of `get` and `how`: the `line`, letter for letter, and `by`, one or two keepers, each with `who` and `how` (15 words) |
| `setup` | The first time, in order, with `who` and `does`, and `uses` for files that are read or made. An empty list if there is nothing to set up |
| `files` | Every file of the skill, seen from its folder: `SKILL.md`, `scripts/...`, `references/...`, `assets/...`. And those it makes on their computer, with their place: `~/.config/NAME/settings`. `for` says what it is for, in at most 14 words. **A script also has `does`**, one to five things it does, each in at most 12 words. No tests, no README |
| `commands` | Each way in which one of its scripts is run, whole and with invented contents, in `run`. `says` is what it answers, also when it refuses |

`check-before-sharing.mjs --draft` names what doesn't fit together: a line in front without a keeper, a
script that isn't among the files, a file that nobody uses. Repair the plan then, not only the word.

## An example

The back of `type-up`, whose front is in `describing-the-skill.md`. Three of its eight lines are shown under
`keeps`; yours has all of them.

```json
"back": {
  "short": "The agent types nothing. A script puts each new recording through the typing program and saves every note in the same form. The agent only adds the heading.",
  "result": [
    { "text": "Plans for the garden", "by": "agent", "note": "the heading, from what was said" },
    { "text": "12 March, 24 minutes", "by": "scripts/type-up.sh", "note": "the day and the length of the recording" },
    { "text": "Let's begin with the roses ...", "by": "Whisper", "note": "every word the program heard" }],
  "ways": [{ "when": "You ask for your notes", "steps": [
    { "who": "you", "does": "Ask the agent to type up what is new." },
    { "who": "scripts/type-up.sh", "does": "Finds the new recordings and hands them on.", "uses": ["~/.config/type-up/folder"], "stops": "a recording that was typed up already" },
    { "who": "Whisper", "does": "Writes down every word, on your computer." },
    { "who": "agent", "decides": "Does every name make sense?", "free": "which words look misheard", "no": "The agent marks the word.",
      "held": { "by": "scripts/type-up.sh", "stops": "changing or leaving out any word that was said" } },
    { "who": "agent", "decides": "Which heading fits?", "free": "the words of the heading",
      "held": { "by": "scripts/type-up.sh", "stops": "a note without its heading, day and length" } },
    { "who": "you", "does": "Compare names and numbers with the recording." }] }],
  "outside": [
    { "name": "Whisper", "is": "A free program that types up speech. The same on macOS, Windows and Linux, and it works without the internet.", "how": "The agent installs it with you, once. The script starts it for each recording." }],
  "fails": [
    { "if": "A recording can't be read", "then": "The script goes on with the others and names this one. The agent tells you in the chat." },
    { "if": "Whisper mishears a name", "then": "No script notices. You see it when you compare." }],
  "keeps": [
    { "line": "**Recordings typed up** - each one becomes a note with a heading.", "by": [
      { "who": "scripts/type-up.sh", "how": "makes one note for each recording, and leaves out none" },
      { "who": "agent", "how": "is told to write the heading, with three examples" }] },
    { "line": "**No explaining** - every new agent gets these instructions.", "by": [
      { "who": "agent", "how": "reads the instructions in SKILL.md each time, before anything else" },
      { "who": "scripts/type-up.sh", "how": "remembers your folder, so nobody asks again" }] },
    { "line": "**Compare names and numbers with the recording.** The program can mishear them.", "by": [
      { "who": "you", "how": "only you know the names" }] }],
  "setup": [
    { "who": "agent", "does": "Asks whether it may install Whisper, a free typing program." },
    { "who": "you", "does": "Say yes, and name the folder with your recordings." },
    { "who": "scripts/type-up.sh", "does": "Saves the folder for every later agent.", "uses": ["~/.config/type-up/folder"] }],
  "files": [
    { "path": "SKILL.md", "for": "what every agent reads first" },
    { "path": "scripts/type-up.sh", "for": "types up what is new, and saves the notes",
      "does": ["finds recordings without a note", "sends each one through Whisper", "refuses a note whose words were changed", "saves every note in the same form", "remembers your folder"] },
    { "path": "~/.config/type-up/folder", "for": "where your recordings are" }],
  "commands": [
    { "run": "type-up.sh --folder ~/Recordings", "says": "\"Saved\", or that there is no such folder" },
    { "run": "type-up.sh", "says": "The list of new notes, and each recording that couldn't be read" }] }
```

If the notes were to be typed up every evening, with no agent open, a second way would begin like this:

```json
{ "who": "itself", "does": "This timer starts type-up.sh every evening at six.",
  "on": [{ "on": "built into macOS", "name": "launchd" }, { "on": "built into Windows", "name": "Task Scheduler" }, { "on": "built into Linux", "name": "systemd" }],
  "set": "type-up.sh, once, when you ask for it",
  "asleep": "It starts when the computer wakes up.", "off": "That evening is left out, and nobody is told." }
```

Take the kind of plan from it, never its parts: yours may need no script, or no setup.

## When it changes

- **After each round** every answer goes through the back as well. A new line in front needs its keeper, and
  what an answer took out of the skill leaves the steps, the files and the commands.
- **When you build**, the back is the plan: these files, these commands, these answers.
- **When something turned out otherwise**, correct `back` in `REPO/.git/skillful/draft.json`.
  `check-before-sharing.mjs REPO` compares it with the files that are really there, and
  `show-in-browser.mjs` names each line that differs from what they approved.
