# From private to public

The person has a private skill repository, OLD, and wants everyone to have it.

**Open a new repository, not the old one.** A cleaned history is not enough:
[GitHub
says](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
that old commits can still be read by their number, through pull requests, and in
every clone and fork. Opening OLD would also open its issues, pull requests, wiki
and [the logs of its
runs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility).
OLD stays as it is.

## 1. Search everything

Work in a new temporary folder, `WORK`.

```sh
git clone --mirror OLD "$WORK/old.git"                      # every branch, tag and pull request
git clone --mirror https://github.com/OWNER/NAME.wiki.git "$WORK/wiki.git"   # fails if there is no wiki
mkdir "$WORK/github"
for part in "issues?state=all" issues/comments "pulls?state=all" pulls/comments comments releases; do
  gh api --paginate "repos/OWNER/NAME/$part" > "$WORK/github/$(echo "$part" | tr '/?=' '---').json"
done
```

Then, for each of `old.git`, `wiki.git` and `github` that exists:

```sh
node "$HERE/scripts/check-before-sharing.mjs" --search "$WORK/old.git" --word "A NAME TO KEEP OUT"
```

`writing-the-skill.md` says what counts as personal. Here you do need a list, to find each name
again in old commits: search once more with a `--word` for each. A key that was
ever committed counts as known: they must replace it. Say so first.

## 2. Show what you found

One list, in plain words: what it is, where (a file, an old commit, an issue), and
what you suggest. Show a key only by its first characters. Ask where you are not
sure, such as about the person's own name, and wait.

## 3. Make the clean copy

```sh
node "$HERE/scripts/create-skill-files.mjs" NAME --from OLD --owner OWNER --in FOLDER --word "..."
```

It takes the files of OLD's last commit and none of its history. Take out what was
agreed, and whatever an outsider cannot use. Commit once, and run the check until
nothing fails.

## 4. Try it, show it, publish it

Try it as in `writing-checks.md`; what you took out may have been needed. Show it, and
ask the five questions, both as in `installing-and-publishing.md`. And one more: one
account can't have two repositories of the same name. Shall the new one get
another name, or the old one, for example `NAME-private`? Then clones of the old
one need its new address, or their next push goes to the public one.

Go on there with the license and the last look, then `gh repo create --public`. OLD
must still say `PRIVATE` afterwards.
