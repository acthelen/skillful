# Describing the skill

The person approves five parts, always in this order, and the skill is then built to do what they say.
A line that you could only guess is a hard question that you still have to ask.

## For whom

For somebody who has never seen a repository and doesn't want to. So in all five parts:

- Say what happens to them: what they say, what they get, what they decide. Not how it is made.
- **Find the one verb for what the skill does, before you write a line.** If the name holds a verb, that is
  the one, also when the skill does more, or milder things, than the word first makes one think of. A
  shade of meaning is no reason to leave it. If it says something plainly untrue of the skill, the name is
  wrong, not the line: propose another on the first page, with a line that fits.
- **If the name holds none**, as in "harbor", look at what they say themselves, then for another that everybody
  knows, and put it into the slot `verb`, in one word. "Manages", "keeps track of" and "helps with" fit any
  skill. Try to prove it wrong: who does it to whom, and could the other do the same back in the same way?
  If not, a word that people also use for a talk is wrong.
- **If all the skill does is give every new one the same standards, the verb is that work:** "sets up",
  "prepares", "fits out". What the standards are good for is not the verb and not the name. It may stand behind
  them: a skill that puts the same lights, saddle and bell on every new bike "fits out your bikes for the city",
  it doesn't "brighten" them, only because one of the things is a lamp. If the skill goes on being used after its
  setup, this doesn't apply: the verb is then what happens each time.
- **People often say a loose word for what they mean**, so don't just copy theirs. Somebody says
  "translate my recordings" and means typing them up, in the same language. The name goes before their words.
- The verb, or its noun, is then the only word for it in the line, the description, the points and the steps.
- No words of people who make software: README, repository, script, command, output, JSON. An exact
  everyday word is none of them. An exception is a skill that is about such a thing.
- Name a service or an app that they need or that sees their data, and what for.
- The agent is "the agent" or "your agent", never "it": "The agent picks what matters."
- Say each thing once, without judging the reader. A line that says nothing they do, get or risk goes.
- Invented examples only.

## The five parts

They stand in `DRAFT/draft.json`.

| Part | Slot | What belongs in it |
| --- | --- | --- |
| Its name | `name` | What they type to call it |
| The line | `line` | The one main thing that the skill does, and nothing else: no second thought, no "and", no "whatever". At most 120 characters |
| The description | `description` | Letter for letter what the finished skill carries in its header |
| What you get | `get` | The essence of what the skill provides, at a high level. Three to five points, those that matter most to them, each in bold, and after " - " one sentence of at most 20 words on what that means for them |
| How it works | `how` | Three to five steps, in order, of at most two sentences and 25 words: an order to them or an event, in bold, and then what happens |

**The description** has two readers. The agent decides by it whether to use the skill, and the
person sees when that will be. Three short sentences, about 300 characters at most: what it does,
then that it is set up the first time; "Use when ..." with one or two things they would really type,
in single quotes, in which they hand over the new thing and ask for the whole job, "fit out my new bike", so that a stranger
who hears only that knows what is wanted. Never one part of it, "put a lamp on my bike", and never "like last time"; "Not for ..." with what really sounds close. No colon, no list of examples, no
double quotes, never "I" or "you", and a possessive only where it is unclear without. If it costs
money, deletes or sends: "Use only when ...".

**What you get** begins with the system that was built, and how they get it. If nothing has to be set up, it begins with what they get,
and no step speaks of a setup. The first point says who does the
work, so that nobody has to guess it from the rest. What the next person would choose otherwise, such as a time,
an amount or who looks it over, stands there as their choice: "every evening, at the time you choose", not "at six".
One point says, in their words, that every new agent gets these instructions and needs no explaining.

**How it works** keeps apart what is done once and what is done each time: first the setup, then the
use. It has their part in it as well: what they choose, what they look at before it goes on. A real risk,
something they can lose or give away by using the skill, is never cut: it takes one of the two sentences
of its step. One sentence says one thing. A semicolon, or an "and" or "but" with a second thought behind
it, is one too many: leave that out, or keep it for the instructions of the finished skill. A limit
that comes from how the whole thing works, or that they set, is a line of its own and never a question.

**The five parts agree with each other.** An app, a service or a message that one of them names has its place in the
description too, or in none of them. A wish from the conversation that they may have forgotten is a card, never slipped
into a step. **And they ask for no more than the job needs:** a certain program, account or service is a condition only if nothing
else would do.

What you settled yourself is a plain line like the others: "The deck is one page for your browser."
Then they can object to it.

## An example

The name holds the verb, "type up". The agent does it to a recording, and nothing comes back, so
"works with your recordings" would be wrong.

```json
{ "name": "type-up",
  "line": "Types up your recordings.",
  "description": "Types up recordings with a free program, and sets it up the first time. Use when the user says 'type up my recordings' or 'what did we say in the meeting'. Not for live subtitles or translating.",
  "get": [
    "**Typing set up on your computer** - your agent installs the program with you, once.",
    "**Recordings typed up** - each one becomes a note with a heading.",
    "**No explaining** - every new agent gets these instructions.",
    "**Nothing leaves your computer** - the program works without the internet."],
  "how": [
    "**Say yes to the program.** The agent installs it once.",
    "**Choose a folder for your recordings.** This is done once, too.",
    "**Ask for your notes.** The agent types up what is new in the folder.",
    "**Compare names and numbers with the recording.** The program can mishear them."] }
```

Take the kind of line from it, never its words. "It also helps with the setup" would be wrong: a setup is
half of the skill, never an "also". So would "Leaves out every um", if that is only the agent's idea.

## Have it read

First give a fresh agent the line alone, and ask what the skill does. If the answer is something else, or
two things, the line is wrong.

Then, once before the first round, and again before you ask whether to build, give one the five
parts alone, in an empty folder: "Say step by step what my agent will do, what I do myself, what it
uses, and what could go wrong. Name every line that tells you nothing, every word that somebody who
doesn't write software would not know, and every 'it' that could mean two things." What it gets
wrong is a fault of the text. `writing-checks.md` shows how to start a fresh agent.
