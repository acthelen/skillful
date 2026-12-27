<h1 align="center">/skillful</h1>

<h3 align="center">Turn what worked once into a skill that works every time.</h3>

<p align="center">
<img src="readme-picture.png" width="960" alt="Three columns of windows, their tops and bottoms level. Left, your chat with an agent: your messages on the right, the agent's on the left. You: Build the Q3 review deck from our sales sheet. Agent, draft 1: a slide full of text. You: Too much text. One chart per slide (marked 1). And put the conclusion in the title (marked 2). Agent, draft 2: a slide titled Revenue grew 18% in Q3, with one chart. You: Yes! Start from this one next quarter (marked 3). You: /skillful make this into a skill. Middle, in a browser, the page of /skillful for /quarterly-review asks what your chat left open, round 1, question 1 of 3: Where does your agent start? The answers are With numbers you paste, With the sales sheet, and With charts you made. With the sales sheet is selected (marked 4). Right, top window, the file SKILL.md of your new skill /quarterly-review: Builds your quarterly review deck. Its four rules carry the same numbers: 1 One chart per slide. 2 Every title states the conclusion. 3 Start from an empty copy of the Q3 deck. 4 Get the numbers from the sales sheet. Right, bottom window, a new chat: Next quarter, one line. You: /quarterly-review Q4. The agent answers with the Q4 review, a slide titled Revenue grew 9% in Q4, marked From the sales sheet, that looks like the one from Q3. Same look, new numbers.">
</p>

You and your agent finally got it right. Next week you try to do it again, but it comes out different.

**skillful** is an [agent skill](https://agentskills.io) that turns your recent results and conversation history into a repeatable skill.

## Install

```sh
npx skills add acthelen/skillful -g
```

Then ask your agent, at the end of a conversation:

```text
/skillful make this into a skill
```

Or install nothing and paste this:

```text
Use https://github.com/acthelen/skillful to make this into a skill
```

It uses [Node.js](https://nodejs.org) and shows you pages in your browser with [Lavish](https://www.npmjs.com/package/lavish-axi). If they're missing on your Mac or Linux computer, your agent asks, and then sets them up in a folder of their own.

## What you get

- **New skills from a chat** - what you worked out with your agent becomes a skill you can call again.
- **Better versions of existing skills** - the same hypotheticals update and refine an existing skill. It keeps its name.
- **You choose where it goes** - installed on your computer, or on GitHub, private or public.
- **Packaged to work every time** - it follows [official documentation](https://agentskills.io/specification) for skill packaging.

## How it works

skillful turns your conversation into a skill template, and walks you through hypothetical scenarios to settle what goes in and what happens next time.

1. **You ask for a skill.** Your agent reads your conversation and drafts what the skill should do.
2. **You answer hypotheticals.** What if a new agent builds the next deck, or the numbers are still in a sheet? Each answer settles where the skill starts, what goes into it, and what stays the same.
3. **Your agent builds the skill for you.** The agent writes the instructions, and any scripts they need, to match your answers.
4. **You get it where you want it.** It is saved to your computer for Claude Code, Codex or Gemini, or uploaded to GitHub.
