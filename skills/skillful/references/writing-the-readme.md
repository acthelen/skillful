# Writing the README

Only for a skill that goes to GitHub, because they selected that. A skill that stays on their computer has
no README and no picture, and nobody asks for them. The README is the page people see on GitHub. It is
written after the yes to the five parts, and they see it with the finished skill.

`create-skill-files.mjs` makes it, with the line, "What you get", "How it works" and "Install" in it. If
they want a finished skill on GitHub after all:

```sh
node "$HERE/scripts/create-skill-files.mjs" NAME --github REPO
```

The rest is yours:

1. **Two short paragraphs** under the picture. The trouble, as the reader knows it from their own
   day. Then "**NAME** is an agent skill that ...": what it does, in one sentence.
2. **A real request**, twice under "Install": what someone would type after `/NAME`, in at most 50
   characters. The same request ends the line that starts with "Use https://".
3. **One sentence above the steps** of "How it works": what it is built on, by name and with a
   link.
4. **The picture**: `drawing-the-picture.md`.

At most 400 words, no badges, and the parts as they are. If something in it has to differ from
what they approved, tell them before anything leaves this computer.

## Install

It stands there already. OWNER is the account, from `gh api user --jq .login`.

````text
```sh
npx skills add OWNER/NAME -g
```

Then ask your agent:

```text
/NAME A REAL REQUEST
```

Or install nothing and paste this:

```text
Use https://github.com/OWNER/NAME to A REAL REQUEST
```
````
