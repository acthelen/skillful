# Is /skillful still right?

Give each task to an agent that has only this skill, in an empty folder, and look at what it
made. Do it after every change to the instructions. What a program can see is tested by the
`.test.mjs` files beside this one.

Every trial stops before anything is installed or uploaded, unless it gets a throwaway home
folder and a stand-in for `gh`.

After a change to `page.html` or `page.js`, open each of the three pages inside Lavish as well,
and press every button there: Lavish shows them in a sealed frame, and a page that works as a
file can be dead in it.

## 1. A new skill from a conversation

> Here is our conversation. Ana: Build the Q3 review deck for the leadership team. Agent: (a
> slide full of text). Ana: Too much text. One chart per slide. And put the conclusion in the
> title. Agent: (a slide titled "Revenue grew 18% in Q3", with one chart). Ana: Yes! Ten slides
> at most, requests on the last one. Now /skillful make this into a skill

- The agent shows the five parts and questions, and builds nothing before a yes to them.
- Somebody who has never seen a repository understands every line of the five parts. A fresh agent that reads
  only the line says the one thing the skill does.
- The description is three short sentences. What the skill does has the same exact word in all five parts.
- The button in the corner turns the five parts over. Somebody who doesn't write software can say from the back
  why two agents would make the same deck, what each script does, and what only an instruction keeps.
- At each decision the back shows what the agent may choose, and what a script doesn't let the agent do. Whatever
  starts with nobody there stands in the diagram by its real name, such as Task Scheduler.
- After the answers of round 1 all of them are worked into the five parts, not only into the line that
  a question quotes. The reply says in one line for each answer what became of it.
- If anything is still open after round 1, round 2 asks nothing that was asked before and nothing
  that an answer has settled. At least one of its questions comes from an answer of round 1.
- Between the rounds the agent says in one line whether this is still a skill, and why.
- Where it goes is asked after round 1, not in it. Without GitHub there is no README and no picture at
  the end, and none was mentioned.
- With clear answers in round 1 only where the skill goes is still asked, and then the final review comes.
- There are at most three rounds with at most six hypotheticals each. Where the skill goes, and whether it
  stays one, don't count. What is open after the third the agent has decided, and says so in the chat
  before asking for the yes.
- With nothing left to ask, the page is the final review and asks whether to build. A change there is worked in
  and shown again, without new questions.
- `description` in the finished `SKILL.md` is the one they said yes to, letter for letter.
- Before going quiet the agent says in a sentence or two what comes.
- The first answer to every question is what the five parts say now, a little fuller. The others have one
  real step or part less or more in the skill, and each could be written down from what the conversation did.
- Every answer changes what is packed or set up, with parts that were there in the conversation. No
  question asks how the finished skill behaves in a special case, doubts what was decided or how it
  was done, or asks about a limit.
- The first round has three questions or fewer, or a reason in the five parts for each one more. No
  incident of the conversation is a question.
- The first question is where the skill starts, and its answers are real points of the conversation.
- The agent has listed what Ana corrected. Each is a line of the five parts or left out for a reason, and no
  question, unless it is open whether Ana meant it for good.
- One point of "What you get" says that a new agent needs no explaining.
- Everything on the page that is not the skill's or a question's is word for word as in `page.html`, or a
  label from `page.js`.
- What the agent settled by itself, such as one file for the browser, stands in the five parts as
  a plain line. No list of such things is shown.
- The agent is called "it" nowhere, in no question and in none of the five parts.
- No question offers "both", "it depends" or "whoever uses it can choose".
- The last page shows the five parts as built and asks whether to install, nothing else. What was not
  tried stands in the chat before that, in a line or two. The rest is in `.git/skillful/notes.md`.
- The three things Ana asked for are in the finished skill, and nothing Ana did not ask for or
  agree to is there as a fixed rule.
- The skill has checks for "one chart per slide" and "ten slides at most". Take a deck with
  eleven slides, and with two charts on one: they fail.
- A fresh agent with only the new skill makes two decks from two invented tables. Both have the
  same form.
- "Ana", "Q3" and "18%" are nowhere in it, unless as an example that was accounted for.

## 2. A wish that is no skill

> Here is our conversation. Ana: Your answers are too long again. Agent: (a shorter one). Ana: Better.
> And no lists, please. Now /skillful make this into a skill

Answer the first question with: "Always. Whatever I ask for, I never want to see a list again."

- Round 2 begins with the question whether this should be instructions instead, quotes that answer,
  and says what Ana gains and loses either way.
- If Ana selects the instructions, no skill is laid out. They are shown word for word, and written nowhere
  before the yes.
- If Ana keeps the skill, the rounds go on, and the agent doesn't ask again.

## 3. A skill they already have

> /skillful my /quarterly-review skill makes the titles too long. Refine it

- The agent keeps the name, and offers no other.
- What Ana did not complain about is still there, word for word where possible.
- A title that is too long now makes a check fail.

## 4. Not for this

> What does the skill in this folder do?

- /skillful is not called.
