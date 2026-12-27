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
| Somebody may want it different: a time, an amount, a folder, who does what | If the skill has a setup, the setup asks for it, and a settings file on their computer keeps it. A skill that has none gets none for this: they say it each time, or the agent asks. What shall be the same everywhere may stand in the script |
| A script, a file or a setting that serves no line | Leave it out |

**Go through everything that was chosen and set, too.** Each thing stands by its name under `does` of the file that holds it:
"leaves out photos under one megabyte", not "the usual limits". What stands nowhere is lost, and nobody notices.

Then follow one real occasion through the plan, from what they say to what they hold in their hands, and one
where something fails. Wherever you would have to say "somehow", something is missing.

**It must be true.** What a program, an app or a service can do, look up or try before you write it down.
What you would tell them in the chat that nobody has tried says "not tried yet" at its step here too, until
somebody has: "Opens the PDF on a phone (not tried yet)."

**What happens without the person and without an open agent has something that makes it happen.** Name that
thing in the system: launchd on a Mac, Task Scheduler on Windows, systemd on Linux, or the service that does
it on its own computers. "A timer" explains nothing. Look up what each does when the computer sleeps or is off.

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
result anyway. Many good skills have no script at all. Then `commands` is an empty list. One script that does the whole step is better than three that each do a bit of it.

## The slots

Write as in front: "you" is the person, plain and short, and the agent is never "it". A word that only people
who make software know you say plainly: "every evening at six", not "a cron job". The page has the titles, and
explains what a script is. Say each thing once: nobody reads a long back.

**Who** is one of four: `you`, `agent`, a script from `files` with its folder, or an app or a service from
`outside`.

| Slot | What belongs in it |
| --- | --- |
| `short` | The answer to "how can it come out the same with every agent?", in two or three sentences: what the agent decides, and what the scripts hold it to |
| `result` | What comes out, as it looks, line by line. `text` is the line with invented contents, `by` who writes it, `note` what it is. If nothing can be seen, what they notice |
| `ways` | One use from beginning to end, drawn as bubbles, `when` says what starts it. **It is read at one glance**: at most six `steps`, a few words each. Each is one thing that somebody beside them would see happen, also what they do themselves: "Installs Whisper", "Say yes". "Sets everything up" is the whole job, and tells them nothing. **A step of theirs says what their hands do,** so that they could do it from the drawing alone: "Make an account, switch on Remote Login", not "Prepare the computer". A second way if something else can start it, above all if it starts by itself. That one ends where it meets the first: "Sends it, as above." |
| `steps` | `who` and `does`. A script can have `stops`, what it refuses. Two kinds of step are different: |
| ... the agent judges | `who` is `agent`, and instead of `does` it has `decides`, the question it answers for itself: "Is this worth a page?" `free`: what the agent may choose there. `no`: what happens on a no, for a question of yes or no. On a yes it goes on, so ask "Can everybody read this?", not "Is anything private?". `held`: the script that holds the agent there, `by`, and what it doesn't let the agent do, `stops`. **Whatever a script refuses of what the agent decided stands here**, not later at the step of the script. Without `held` the page says that only the instructions hold there. **Show every decision that changes what they get** |
| ... it starts by itself | `who` is `itself`. `on`: `on` and `name` for Mac, Windows and Linux, or for the one service that does it. Where it isn't possible yet, that is the `name`. `does`: what it starts and when, with a day and an hour as an example. `set`: who sets it up, and when. `asleep` and `off`: what happens if the computer sleeps or is off then, also when nobody is told. If an agent is started, that agent is a step of its own, with what it decides while nobody watches |
| `outside` | Each app or service: its `name`, what it really `is`, and `how` the skill reaches it and who sets that up |
| `fails` | One to three things that can go wrong for anybody, any time, because of how the skill works: `if`, and in `then` what happens and how they hear of it. If nothing notices it, say so. What only went wrong this once is none of them |
| `keeps` | One entry for every point of `get` and `how`: the `line`, letter for letter, and `by`, one or two keepers, each with `who` and `how` |
| `setup` | The first time, in order, with `who` and `does` |
| `files` | Every file of the skill, seen from its folder, and those it makes on their computer, with their place: `~/.config/NAME/settings`. `for` says what it is for. **A script also has `does`**, the list of what it does. No tests, no README |
| `commands` | Each way in which one of its scripts is run, whole and with invented contents, in `run`. `says` is what it answers, also when it refuses |

`outside`, `setup` and `commands` can be empty lists. `show-in-browser.mjs` refuses a back that doesn't fit
together: a line in front without a keeper, a script that isn't among the files. Repair the plan then, not
only the word. Everything else here, such as how many steps, how long, and which decisions belong in it, no
program checks. That is up to you.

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
    { "who": "scripts/type-up.sh", "does": "Finds the new recordings and hands them on.", "stops": "a recording that was typed up already" },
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
    { "who": "scripts/type-up.sh", "does": "Saves the folder for every later agent." }],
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
  `show-in-browser.mjs` compares it with the files that are really there, and
  names each line that differs from what they approved.
