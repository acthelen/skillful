# Drawing the picture

Only for the README of a skill that goes to GitHub.

It stands right under the title, and many people look at nothing else. It has to answer one
question without the text: what do I put in, and what do I get back?

## What makes it good

1. **One real moment of use**, from what the person types to what they get. Not the parts of
   the skill, not a flow of boxes.
2. **Things as they look.** A chat is a window with messages on two sides, a page is a
   window without an address, a deck is a slide with a chart. Someone should see what each
   thing is before they read a word.
3. **One example all the way through**, invented and ordinary. The result on the right comes
   from the words on the left, and a stranger can check that it does.
4. **Show the call that starts it all**: `/NAME` and a real request, exactly as someone types
   it, as the last message of the person in the chat. Set it like the other messages. It is no rule, so it has
   no color and no number.
5. **Show the skill file**, in a window named `SKILL.md`, with two to four of its rules.
6. **Say where it came from.** What a rule does in the result carries the number of that rule,
   and so do words in the chat that became one. A shared color alone is a riddle. In the chat,
   mark only the words that were taken, as if someone had selected them with the cursor: a flat
   color, close around the words. No underline, and never the whole message.
   Text has one style for each role, written once as a class, and a highlight never changes its weight.
7. **Little, and large.** Two or three columns, up to eight short lines in each. GitHub
   shows it about 850 wide and a small screen 350: at 960 wide nothing that matters is smaller than
   16, and the title of a window is 20 or more.
8. **Level.** Columns begin and end at the same height, arrows sit at one height, headings
   are centered over their column.
9. **One color means one thing**: a rule, and where it came from or shows. Everything else is
   ink, gray and paper. Dark on light or light on dark, never gray on gray.
10. **Its own background**, so that it reads on GitHub's white page and on its dark one.
11. **A page looks as it does today**: its font, its colors and its words, copied from the page
    itself. The agent is "the agent", never "it".
12. **Nothing real**: no logo, no person, no address, no number from someone's life.

## How

`readme-picture.svg` in the new repository has the windows already: the chat with the call on the
left, `SKILL.md` and the result on the right. Replace the text, and redraw the result until
it looks like the thing itself. For a file, draw the file; for a letter, the paper. If an example has
three stages, add a column. Use only shapes and text, with the fonts that are named there: no script,
no picture and no font from elsewhere.

Then look at it, as a picture and not as code, once 850 and once 350 wide, on white and on
black. Open it in a browser, or on a Mac: `qlmanage -t -s 850 -o FOLDER readme-picture.svg`. Text
runs out of its box more often than you think.

The alt text tells the same story in words, in the same order: what is typed, which
rules the skill has, what comes back, and which rule shows where.

Show it to someone who doesn't know the skill, or to a fresh agent: "What does this do, and
what would I have to type?" If they describe the drawing and not the use, draw again.

If the result has nothing to look at, leave the picture out and take its lines out of the
README. A picture that shows nothing is worse than none.
