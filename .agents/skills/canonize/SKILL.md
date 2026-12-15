---
name: canonize
description: Find conventions this repo added since it last applied the canon, decide with the user which belong in the canon, and file them as an issue.
disable-model-invocation: true
---

# Canonize

The opposite direction of `/canon`: conventions written in this repo go back into the canon. The canon lives in `albert-schilling/skills`. This skill only proposes. It files one issue there and changes nothing in either repo.

Ask one question at a time, with your recommended answer, and wait for the answer.

## 1. Make sure the canon is current

Run `npx skills update canon -p -y`. If that changed `.agents/skills/canon/`, stop: tell the user to run `/canon` first, so you don't propose what the canon already has.

## 2. Collect the candidates

If `canonize.md` exists at the repo root, an earlier session left it: resume from it and go to step 3.

Find the commit that last applied the canon: `git log -1 --format=%H -- .agents/skills/canon`. The candidates are the convention changes since then, committed or not:

`git diff <commit> -- AGENTS.md docs/conventions .github lefthook.yml .oxlintrc.json pnpm-workspace.yaml tsconfig.base.json`

Add any other config file the diff of `git diff --stat <commit>` shows as changed. With no such commit (the canon was never applied here), every rule in those files is a candidate.

Drop what the canon already says, in `.agents/skills/canon/topics/`. Split the rest into items, one rule or finding each. Write them into `canonize.md` and add `canonize.md` to `.git/info/exclude`.

## 3. Decide each item

For each open item in `canonize.md`, ask: does this belong in the canon? Recommend an answer:

- **Yes** when it would help any repo with that stack: a rule with its reason, or a finding that cost time.
- **No** when it is about this project's domain or setup only.

On yes, agree on the topic file (one in `.agents/skills/canon/topics/`, or a new one) and the wording, written for any repo, not this one, following the canon's **Writing rules**. Update the item in `canonize.md` right after each answer, so the next session can pick it up.

Done when every item is marked yes or no.

## 4. File the issue

Show the yes items and ask whether the list is right. On yes:

```
gh issue create -R albert-schilling/skills --label canon --title "Canonize from <repo>: <short summary>" --body-file <file>
```

The body lists the items grouped by topic file, each with its proposed wording and its source (file and repo). Then delete `canonize.md` and give the user the issue link.

## canonize.md

```markdown
# Canonize from <repo>

Since <commit> (last canon update).

## <short name>

- Status: open | yes | no
- Source: <file>
- Topic: <topic file>
- Wording: <the rule as it would read in the canon>
```
