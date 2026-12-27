# Filling in the browser page

## Contents

- What is fixed
- Making a page and showing it
- The five parts
- The cards
- After each round
- The final review
- The finished skill
- Without a browser, or without Lavish

They see the same page again and again: in each round of questions, in the final review before
building, and with the finished skill before installing.

## What is fixed

The bar at the top, the title, the paragraph under it, every label, count, button and message, the two
questions that are the same for every skill, the colors, the type, the light background, that one
question shows at a time beside the five parts, and that nothing reaches you before they send the whole
round. All of it stands in `assets/browser-page/`.
Don't change it, don't add to it, and don't write a page of your own: whoever uses this skill sees
the same.

You fill in the slots of `draft.json`. The tables below have them all. Each has its label on the page
already, so don't write one into it. Write what goes in the slots the way the
page speaks: "you" is the person, "your agent" or "the agent" is you, "the skill" is what gets built.
Plain, short, American English, or the language they write in. They get questions, never cards, and
select an answer, never pick one.

**Never call the agent "it".** Beside a list or a page nobody can tell which one is meant:
"The agent picks what matters", not "It picks what matters". That holds for every card, for the five
parts and for what you say in the chat. For anything else, too, the noun is better than "it", unless
nobody can mistake what is meant.

There is no slot for what you decided alone. It stands in the five parts, as a line like any other,
where they can read it and object.

## Making a page and showing it

[Lavish](https://www.npmjs.com/package/lavish-axi) shows it and brings the answer back. The line from
step 0 of `SKILL.md` goes before this, as before every call:

```sh
node "$HERE/scripts/show-in-browser.mjs" DRAFT DRAFT/draft.html
npx -y lavish-axi@latest DRAFT/draft.html
npx -y --prefer-offline lavish-axi@latest poll DRAFT/draft.html
```

The first call fetches the newest Lavish. `--prefer-offline` in all the others stays with that one until
the skill is finished, even if the network goes away.

Tell them the address before you wait. If your tool ends `poll`, run it
again. `browser_disconnected` means a closed window, not an answer: run it again as well, and say in
the chat in one line that the agent waits again. An answer in the
chat counts as much.

If the script refuses something, it says which slot and why. Fix the slot, never the page.

Never use Lavish's `share` command: it puts the page on another company's website.

## The five parts

`name`, `line`, `description`, `get` and `how`. They stand on the left in this order, as long as they are,
and no click changes them. What belongs in each is in `describing-the-skill.md`,
and so is the slot `verb`, which only a name without a verb needs and the page never shows.

## The cards

They go into `cards` in `DRAFT/draft.json`. `asking-hard-questions.md` says what to ask.

| Slot | What belongs in it |
| --- | --- |
| `round` | 1, and one more each time you have worked in the answers of a round. The script takes at most six cards in a round, and none after the third |
| `side` | One of `start`, `carried`, `chosen`, `again`. The first card of round 1 is `start`, and no later one. The page says in words, above the question, what the question is about |
| `title` | The question, in at most 60 characters: "How much does your agent set up?" |
| `scene` | Somebody does it again, in one to three sentences: "You have a new computer: no program on it, no folder. You ask your agent for typed notes." |
| `about` | The line of the five parts it is about, letter for letter. The page quotes it |
| `how` | `one` if the answers exclude each other, `any` if several can be true |
| `say` | An answer: what the skill then does, in two to six words without a period: "Install the program too" |
| `changes` | What the answer would change in the five parts. "nothing" for the first, and only for it, because it is what the line says now. The page never shows it |
| `for` | Under the answer: what speaks for it, or what it costs, in a sentence or two of at most 100 characters: "You install the program yourself." |
| `open` | Why this isn't obvious: what was done in the conversation without anybody saying whether it belongs to the skill. "In your chat the program was there already." |

Two cards are the same for every skill. They come from the second round on, beside your six or alone, and
the page has their words. A page with only one of them is no round, so its answer leaves `round` as it is:

| Slot | What belongs in it |
| --- | --- |
| `instead` | Only when it would rather be something else than a skill. It becomes the first card. `kind`, `why`, `answer`, `gain` and `lose`: `is-it-still-a-skill.md` has an example |
| `where` | Where it goes. As long as it is missing the page asks, on the last card. Their answer ends in `[where: computer]`, `[where: github]` or `[where: public]`. Put it into `draft.json` as a list: `["computer"]`. Beside `instead` the card waits for the next round, and it never comes for something that is no skill |

If they told you to go ahead alone, it is `computer`. `github` and `public` are on this computer as well. For
these two, `gh repo view OWNER/NAME` must find nothing, unless it is the skill you redo. If `gh` is
missing or not signed in, say what that takes, and ask. Don't speak of GitHub before that card, and not
afterwards if they didn't select it.

## After each round

`asking-hard-questions.md` says how to work the answers in, and what the next round asks. In
`draft.json` you then rewrite the five parts, add one to `round`, and move each card from `cards` to
`answered`: its title as `card`, its `side`, the `answer`, and `by`. `person` is for what they
selected or wrote, in their words. `agent` is for what they left to you, and for every card you
answered yourself. Never put your own answer in their name: a rule of the skill may rest on it.

Last of all make the page again and wait, in one command. It is the same page at the same address, and
it reloads by itself:

```sh
node "$HERE/scripts/show-in-browser.mjs" DRAFT DRAFT/draft.html --wait --reply REPLY
```

**If it refuses something, it ends at once, and they still see the old page.** Mend that and run it again.
Tell them that the next questions are there only once it waits.

REPLY is a file outside DRAFT. It has one short line for each answer: what they said, and what the
skill does now because of it. Reply only when all of it is in the text, because the reply ticks
everything they sent as done. Then it waits for the next answers.

## The final review

With `cards` empty the same command makes the page that asks whether to build it, with a field for
changes. If you decided something that three rounds left open, the chat says so before that. A change
they want is no new round: work it in, leave `round` as it is, and make the page again. After the yes
leave the page open: the finished skill comes up at the same address.

## The finished skill

It is the same page once more, with the five parts as they stand in the finished files, and with
GitHub also the README and its picture. It asks whether to install it.

First tell them in the chat what could change their yes, as step 8 of `SKILL.md` says, then make the
page, then wait:

```sh
npx -y --prefer-offline lavish-axi@latest reply DRAFT/draft.html --agent-reply-file REPLY
node "$HERE/scripts/show-in-browser.mjs" REPO DRAFT/draft.html --wait
```

If the skill turned out otherwise, the five parts say so: the description in `SKILL.md`, the others
in `REPO/.git/skillful/draft.json`, or in the README if there is one. The script names every line
that differs from what they approved. If it names one, it doesn't wait yet: tell them first, then wait
with the command it prints.
A change they ask for here is worked into the skill, tried and checked like the rest, and shown
again. After the yes: `npx -y --prefer-offline lavish-axi@latest end DRAFT/draft.html`.

## Without a browser, or without Lavish

Leave out the name of the page: `show-in-browser.mjs DRAFT` prints the same as text. Show that and
stop.
