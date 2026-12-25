# Is it still a skill?

Look when the answers of the first round are in, before you do anything else with them. Decide from
what they answered, not from the wish to build something.

**It is a skill** when something was set up that a fresh agent, another computer or somebody else
will need again, or when the same kind of task comes back, and each time an agent has to judge
something on the way, and would get it wrong without being told: "Every quarter the same deck, but
the numbers tell something else each time."

Otherwise it is one of these:

| `kind` | What it would rather be | How you can tell | An answer that points to it |
| --- | --- | --- | --- |
| `rule` | **Instructions** that always hold, in the agent's own file, such as `CLAUDE.md` or `AGENTS.md` | It holds for nearly everything they do, so nobody would ever call it | "Always. Whatever I ask for, I never want to see that again." |
| `automation` | **An automation**, which runs by itself: a schedule, or a hook that the agent's program starts | A time or an event starts it, and forgetting it once would be the mistake | "Every evening at six, without my having to think of it." |
| `script` | **A script**, a small program | The same thing in gives the same thing out, and nothing in between needs judgment | "It just puts the date in front of the name. There is nothing to decide." |
| `prompt` | **A prompt to keep** | It is done once, or once in years | "Only for the move in May." |
| `part` | **A new part of a skill they have** | That one covers most of it already | "Like my weekly report, only for the other team." |
| `nothing` | **Nothing** | An agent does it well when asked plainly | "Really just what you did the first time I asked." |

Two of them can go together. A schedule can call a skill: if the evening task needs judgment, it stays
a skill, and what starts it is one step of "How it works".

"Nothing" you test before the first round, in step 3: give a fresh agent one of the real occasions,
asked plainly, in an empty folder (`writing-checks.md` shows how). If what comes out is what the five
parts promise, there is no skill to make. If not, keep it to compare.

If nobody can say when an agent should use it, that is not a kind but an open question. The next
round asks when, not how.

## Still a skill

Go on with the second round. The reply in the chat says it in one line, with the reason: "It stays a
skill: it comes back every week, and each time somebody has to weigh what the children eat."

## Something else

Then the second round begins with one card about that, before all others. You never change it alone.

```json
"instead": {
  "kind": "rule",
  "why": "A skill is only used when somebody calls it or your agent thinks of it. A rule in your agent's own instructions is there every time.",
  "answer": "Always. Whatever I ask for, I never want to see that again.",
  "gain": "The rule holds every time, without anybody asking for it.",
  "lose": "The rule takes a little room in every conversation, and can't be called by name." }
```

It goes into `draft.json` beside `cards`, and the page makes the card, with words of its own for each
`kind`. `answer` is the answer of theirs that made you think so, letter for letter. No other card in that
round depends on what they select.

Move it to `answered` like any card, with `"side": "instead"` and what they selected, letter for letter.

**They keep it a skill:** then it is one, and you don't bring it up again.

**They select the other:** the five parts become the text of that thing, as far as they fit. For
instructions the description is the instructions themselves, letter for letter. For an automation it
says when it runs and what it does. For a script or a prompt, what goes in and what comes out. The
rounds go on as before, and end with the same yes.

**A part of a skill they have:** go on as with every skill they already have, from its description and
its files, and under its name.

**Nothing:** give them the sentence to ask with, in the chat, and end the page.

After that yes there is nothing to lay out with `create-skill-files.mjs`. Make the one thing:

| | What you make | Where it goes |
| --- | --- | --- |
| Instructions | The sentences they approved | Into the instructions of that project, or their own for all projects. Show the place, and change nothing else in the file |
| An automation | The schedule or hook, as the official pages of their agent say today | Into its settings. Let it run once while they watch |
| A script | One file, and a wrong input on which you saw it stop | Where they keep such things |
| A prompt | The text | Into the chat, ready to copy |

Nothing personal goes into any of them either, and what you didn't try you say.
