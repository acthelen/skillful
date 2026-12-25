# Installing and publishing

## Contents

- On this computer
- On GitHub: one clean commit, a private repository, telling them
- If they want it public
- Never without being asked for exactly that

Only after their yes to the finished skill (`filling-in-the-browser-page.md`). It holds for the
places in `where`, and never for making it public.

## On this computer

Copy `REPO/skills/NAME` as a whole into the folder of the agent you are, and of every other agent
they said they use. If something of that name is there already, stop: say what it is, and ask
whether the new one takes its place. Only then move the old one beside REPO, as `NAME-replaced`, and
never delete it.

| | Folder | They call it | To see that it is there |
| --- | --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/skills) | `~/.claude/skills/NAME` | `/NAME`, or just ask | Type `/`. If it is missing: `/reload-skills` |
| [Codex](https://learn.chatgpt.com/docs/build-skills) | `~/.agents/skills/NAME` | `$NAME`, or just ask | `/skills`. If it is missing, restart Codex |
| [Gemini CLI](https://geminicli.com/docs/cli/skills/) | `~/.agents/skills/NAME` | Just ask, and agree when it asks back | `/skills list`. If it is missing: `/skills reload` |
| [Antigravity](https://antigravity.google/docs/skills), in place of Gemini CLI for free and Google One accounts | `~/.agents/skills/NAME` | `/NAME`, or just ask | Type `/` |

Codex and Gemini look in the same folder, so what one has, the other has too. Tell them the row
for their agent, in a sentence. If you can't start that agent here, say that the files are in
place but that you haven't seen it run.

## On GitHub

Only if they selected it. The repository starts private, also when it is to become public. What
is quoted here is what you say; fill in the capitals.

**One clean commit.** What was tried, renamed or taken out on the way stays off GitHub:

```sh
git -C REPO update-ref -d HEAD && git -C REPO add -A && git -C REPO commit -qm "Add NAME: WHAT IT DOES"
git -C REPO reflog expire --expire=now --all && git -C REPO gc -q --prune=now
git -C REPO log --all --format='%h %an <%ae> %s'
```

The last command must show one line, with the no-reply address of the account. A skill that was
only on this computer first has no README: `writing-the-readme.md` says how it gets one, and with it
the right name and address in its commits. Show both before you go on. Run the check again. Any `FAIL`
stops you.

**A private repository.** `gh api user --jq .login` must be the owner in the README.

```sh
gh repo create OWNER/NAME --private --source REPO --remote origin --push \
  --description "THE LINE UNDER THE TITLE" --disable-wiki --disable-issues
gh repo edit OWNER/NAME --enable-projects=false --add-topic agent-skill
gh repo view OWNER/NAME --json visibility,url,description
```

It must say `PRIVATE`. Then let a fresh agent use the link. Before every push the check runs by
itself on this computer, and a later push to `main` is stopped: changes go through a pull
request.

**If the skill has a repository already**, the new version becomes one commit on top of the old
ones, never in their place. After the clean commit, instead of `gh repo create`:

```sh
git -C REPO remote add origin https://github.com/OWNER/NAME.git && git -C REPO fetch -q origin
git -C REPO switch -qc redo && git -C REPO reset -q --soft origin/main
git -C REPO commit -qm "Rebuild NAME: WHAT IS NEW" && git -C REPO branch -qf main origin/main
git -C REPO push -qu origin redo
gh pr create -R OWNER/NAME --head redo --title "Rebuild NAME" --body "WHAT IS NEW"
gh pr merge redo -R OWNER/NAME --merge
```

If it is public, everybody sees this at once: do the last look below first.

**Tell them:**

> **/NAME is on your GitHub account. Only you can open it:** LINK
>
> It's one commit, so nothing from our conversation or from the tries came along. A fresh agent
> just used the link, and it works.
>
> If someone should have it, tell me their GitHub name. They can then also change it. If you
> want to make it public one day, tell me, and I'll ask you five short questions first.

If they selected "Also my GitHub, for everybody", leave out the last paragraph and go on.

## If they want it public

> Five questions. "As you suggest" is a fine answer to all of them.
>
> 1. **What may others do with it?** That's the license.
>    - **MIT, which I'd take:** anyone may use it, change it and pass it on, as long as your name
>      and the license stay with it.
>    - **Apache 2.0:** the same, with a clause about patents.
>    - **No license:** people can read it, but nobody else may copy, change or pass it on.
> 2. **May others report problems?** They'd write to you under Issues. I'd say yes.
> 3. **May others propose changes?** Anyone could then send a pull request, and nothing changes
>    until you accept it. If not, only people you invite can. I'd say yes.
> 4. **Should someone work on it with you?** Tell me their GitHub names. They'll be able to change
>    it directly. I'd start without.
> 5. **How will people find it?** Description: "THE LINE". Topics: agent-skill, TWO, THREE. Change
>    what you like.

Still private: `gh api licenses/mit --jq .body > REPO/LICENSE` (or `apache-2.0`), put the year and
OWNER into it, and add `license: MIT` (or `Apache-2.0`) to the header of `SKILL.md`. Commit, run
the check, and let a fresh agent look for personal details once more.

> **This is what everybody will see:**
>
> - its README, and these files: LIST
> - the license: MIT, with the name OWNER
> - your GitHub name and picture. Not your email address
> - two commits: the skill, and the one that adds the license
>
> The main branch gets protected: nobody can delete it or overwrite its history by accident, not
> even you.
>
> A fresh agent and I have read all of it again for personal details. We found none.
>
> Once it's public, people can keep copies, even if you make it private again. **Shall I make it
> public?**

Only a yes to this message counts. Then bring the license commit to `main` through a pull request
as above, and do what they answered:

```sh
gh repo edit OWNER/NAME --visibility public --accept-visibility-change-consequences --enable-issues --add-topic TWO,THREE
gh api -X PATCH repos/OWNER/NAME -f pull_request_creation_policy=collaborators_only   # if 3 is no
gh api -X PUT repos/OWNER/NAME/collaborators/THEIR_NAME                               # for 4
echo '{"name":"main","enforcement":"active","conditions":{"ref_name":{"include":["~DEFAULT_BRANCH"],"exclude":[]}},"rules":[{"type":"deletion"},{"type":"non_fast_forward"}]}' |
  gh api -X POST repos/OWNER/NAME/rulesets --input -                                  # always
```

`gh repo view` must now say `PUBLIC`. Try the link once more, and tell them if GitHub refused a
setting.

## Never without being asked for exactly that

Change who can see it, invite someone, change the license, rename or delete it, push over old
commits, or post it anywhere.
