# Asking hard questions

## Contents

- Four sides
- What makes a good card
- What is no question
- One answer or several
- An example
- After each round
- What the next round asks
- When the rounds end

A card is one question, a hypothetical. A skill documents a system that was built in the conversation,
so that it can be set up and used again. The cards settle **which parts of the work go into the
skill**, never how the finished skill behaves in a special case. An incident from the conversation is
never the question, nor whether the skill helps when it happens again.

## Four sides

| `side` | What the card asks |
| --- | --- |
| **`start`** | How far back does the skill begin? |
| **`carried`** | Which steps, programs and parts of what was done come along, and which were only the way there? |
| **`chosen`** | What stays exactly as it was built, and what does each new person choose, at setup or in use? |
| **`again`** | What happens the next time, with a fresh agent, on another computer or for somebody else, when a part is there already? |

**The first card of round 1 is always `start`**, also where it seems settled, and it is asked only once.
Its answers are real points of the conversation: nothing there yet, the program is there, all is set
up. If nothing was set up, they are stages of the work.
None of them is an obstacle that was in the way this time, such as a shop that was closed: what the skill does about it is a
plain line. Everything after that point goes into the skill.
After what is written now, they stand in the order in which they came.

**One card of round 1 asks how far the skill reaches**, unless they said so: on which computers, for which
projects, for whom. Its `side` is `chosen`. Only here may an answer go further than the conversation did,
and it says what hasn't been tried yet. What the skill can't do there, the five parts say.

Start with three, or fewer if less is open. Each one more needs a line of the five parts that would be
wrong without it. Six in a round are the most, and three rounds. A side where nothing is open has no
question.

## What makes a good card

- **A line** of the five parts, quoted. If none speaks of it, write the line first.
- **A scene**: somebody does it again, from the beginning or with a fresh agent.
- **The first answer is what that line says now**, a little fuller. Whoever agrees selects it and
  goes on.
- **The others take one part out of the skill, or one more in**, and that part was there: a program,
  a step, a choice. What nobody did or tried, or a rule nobody made, is new, and no answer.

**Ask of each card: does the answer change what is packed or set up?** If it only changes a
setting, or what the skill does once it runs, it is a plain line. In the slot `changes` each answer
says what it changes in the five parts, the first "nothing".

## What is no question

- **Whether what they decided was right**: the service, the program, the way it was done. Whether a
  part of it comes along may be one. What is settled does not come back, not even in a scene.
- **What they corrected**. It is a plain line, unless it is open whether they meant it once or for good.
- **A limit** they set for this job, or that follows from how the whole thing works, with all that falls under it. If
  they said "never", a wish beside it opens nothing, neither whether nor how much. It is a fixed line in
  the five parts: "No recording leaves your computer."
- **What you settle yourself**: the name of a file, the order of two steps.

Only where two wishes contradict each other, and no limit touches either, ask openly: "You said A, and
later B. Which one counts?"

## One answer or several

- **`"how": "one"`** when they exclude each other. Two or three answers.
- **`"how": "any"`** when the others only come on top of what is written now. Two to five answers.
  An answer that rules out the others makes the card `one`.

"It depends", "both" and "whoever uses it can choose" leave everything open, so they are no answers.
What fits none of yours, they write in their own words.

## An example

In the conversation a program was installed, then a folder made, then recordings typed up:

```json
{ "side": "start", "how": "one", "title": "How much does your agent set up?",
  "scene": "You have a new computer: no program on it, no folder. You ask your agent for typed notes.",
  "about": "**Typing set up on your computer** - your agent installs the program with you, once.",
  "choices": [
    { "say": "With an empty computer", "for": "The agent installs the program, makes the folder and types up your recordings.", "changes": "nothing" },
    { "say": "Once the program is there", "for": "A shorter skill. You install the program yourself.", "changes": "The first point and the first step: no installing." },
    { "say": "Once all of it is set up", "for": "Only the typing. A new computer needs you, and what you remember.", "changes": "The first point and both steps of the setup go." }],
  "open": "All of it was done in your chat, and nobody said what belongs to the skill." }
```

## After each round

Read all the answers first, then work in every one of them:

1. What they wrote counts more than what they selected. What they wrote about the skill as a whole,
   and a note they left on a line, are answers too.
2. Take each answer through all five parts: does the name still fit, the line, the description,
   each point, each step? The line on the card is only where it starts. Rewrite, don't append: the
   text must read as if it had always said so.
3. Where they left it to you, decide, and write it in like the rest.
4. If they wrote something nobody has tried, and it needs research or a try first, say so in the
   chat, leave it out, and offer to work it out first. The same for a wish from the conversation.
5. If two answers pull against each other, don't choose for them. That is a card for the next
   round, with both of their answers in its scene. After the third round you do choose, and say so.
6. Move each card from `cards` to `answered`, with their answer in their words, and add one to
   `round`.

Then read the five parts from the top.

After the first round, `is-it-still-a-skill.md` comes before the next one.

## What the next round asks

Only what is still open, or an answer opened: "With an empty computer" opens
"What if an older version is there?" Before you keep a card, look through `answered`. Throw it out:

- if it was asked before, in other words too, or one of their answers settles it
- if it is there only so that there is another round

One card is a round. If more than six are open, ask those that weigh most, and settle the rest
yourself. Where the skill goes, and whether it stays one, are not among the six, and alone they are no
round.

## When the rounds end

As soon as nothing is left to ask, and after the third round in any case. That can be after the
first. Go through the real occasions from step 1, and through the case that each answer was about.
If the five parts tell you what comes out, and nowhere can you picture this person wanting it
otherwise, nothing is left. Leave `cards` empty: the page is then the final review, and asks whether
to build.

What is still open after the third round, you decide, also where two of their answers pull against each
other. Write it into the five parts as a plain line, and name it in the chat, in a line or two, before
you ask for the yes: "You left X open. I went with Y."
